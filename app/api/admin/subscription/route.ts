import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { OFFER_DAYS, SUB_PLANS, isPlanId, windowFor } from "@/lib/subscription";
import { subscriptionUntil } from "@/lib/subscriptionAccess";
import { brevoConfigured, brevoSend } from "@/lib/brevo";
import { OFFER_LANGS, SUB_OFFER_KIND, subOfferEmail } from "@/lib/subOfferEmail";
import { normalizeNationality } from "@/lib/nationality";
import { merchantStatement, monoConfigured } from "@/lib/monobank";
import { refreshEurUah } from "@/lib/fxRate";

export const runtime = "nodejs";
export const maxDuration = 60;

// The one lever a person has over subscriptions, for the payments the webhook
// refuses to guess at (another mailbox and no checkout in the window, two
// buyers at once) and for refunds.
//
//   { action: "open",  id }            — mark an open checkout paid; its window
//                                        stacks on whatever the seafarer has.
//   { action: "close", id }            — take a paid one back (a refund).
//   { action: "grant", email, plan }   — a window for a seafarer who paid
//                                        without ever opening a checkout here.
//   { action: "statement", days }      — monobank's acquiring statement for
//                                        the last `days` (1–31, default 31):
//                                        each payment, what the bank credits
//                                        after its fee, and who paid.
//   { action: "fx" }                   — fetch monobank's EUR/UAH now
//                                        (otherwise weekly, api/cron/fx-rate).
//   { action: "offer", send }          — the old-price week: every seafarer
//                                        with a Buy Me a Coffee checkout left
//                                        unpaid and nothing ever paid (by
//                                        account or by e-mail) gets a
//                                        subscription_offers row (OFFER_DAYS
//                                        from now) and the letter
//                                        (lib/subOfferEmail.ts) from news@ via
//                                        Brevo. Without `send` it only counts.
//                                        Refuses to send before MONO_TOKEN is
//                                        set — the letter's button must work.
//
// Rows written here keep `paid_ref = manual:<admin id>`, so a year from now
// the ledger still says whether money arrived or a decision did. The table has
// a select policy and nothing else, so this route — which checks the admin from
// the bearer token — is the only way a person can write to it.

export async function POST(req: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return NextResponse.json({ ok: false, error: "Server not configured" }, { status: 503 });
  const db = createClient(url, key, { auth: { persistSession: false } });

  const token = (req.headers.get("authorization") ?? "").replace("Bearer ", "");
  if (!token) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  const { data: { user } } = await db.auth.getUser(token);
  if (!user) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  const { data: profile } = await db.from("profiles").select("is_admin").eq("id", user.id).single();
  if (!profile?.is_admin) return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });

  const body = (await req.json().catch(() => null)) as
    | { action?: string; id?: string; email?: string; plan?: string }
    | null;
  const manual = `manual:${user.id}`;

  if (body?.action === "open" || body?.action === "close") {
    const id = body.id ?? "";
    if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ ok: false, error: "bad_id" }, { status: 400 });
    const { data: row } = await db
      .from("seafarer_subscriptions").select("id, seafarer_id, months").eq("id", id).maybeSingle();
    if (!row) return NextResponse.json({ ok: false, error: "not_found" }, { status: 404 });

    if (body.action === "close") {
      const { error } = await db.from("seafarer_subscriptions")
        .update({ status: "refunded", paid_at: null, starts_at: null, paid_until: null, paid_ref: manual })
        .eq("id", id);
      if (error) return NextResponse.json({ ok: false, error: "update_failed" }, { status: 500 });
      return NextResponse.json({ ok: true });
    }

    const w = windowFor(new Date(), await subscriptionUntil(db, row.seafarer_id), row.months);
    const { error } = await db.from("seafarer_subscriptions").update({
      status: "paid", paid_at: new Date().toISOString(),
      starts_at: w.starts.toISOString(), paid_until: w.until.toISOString(), paid_ref: manual,
    }).eq("id", id);
    if (error) return NextResponse.json({ ok: false, error: "update_failed" }, { status: 500 });
    return NextResponse.json({ ok: true, until: w.until.toISOString() });
  }

  if (body?.action === "grant") {
    const email = (body.email ?? "").trim().toLowerCase();
    if (!email.includes("@")) return NextResponse.json({ ok: false, error: "bad_email" }, { status: 400 });
    if (!isPlanId(body.plan)) return NextResponse.json({ ok: false, error: "bad_plan" }, { status: 400 });

    // auth.users is the only place an address maps to an account; page it,
    // as /api/admin/user-emails does. A few thousand users is a few pages.
    let seafarerId: string | null = null;
    for (let page = 1; page <= 50 && !seafarerId; page++) {
      const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
      if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
      seafarerId = data.users.find((u) => u.email?.toLowerCase() === email)?.id ?? null;
      if (data.users.length < 1000) break;
    }
    if (!seafarerId) return NextResponse.json({ ok: false, error: "no_account" }, { status: 404 });
    const { data: sf } = await db.from("seafarers").select("id").eq("id", seafarerId).maybeSingle();
    if (!sf) return NextResponse.json({ ok: false, error: "not_seafarer" }, { status: 400 });

    const { months } = SUB_PLANS[body.plan];
    const w = windowFor(new Date(), await subscriptionUntil(db, seafarerId), months);
    const { error } = await db.from("seafarer_subscriptions").insert({
      seafarer_id: seafarerId, plan: body.plan, months, price_usd: null, provider: "manual", email,
      status: "paid", paid_at: new Date().toISOString(),
      starts_at: w.starts.toISOString(), paid_until: w.until.toISOString(), paid_ref: manual,
    });
    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true, until: w.until.toISOString() });
  }

  if (body?.action === "statement") {
    if (!monoConfigured()) return NextResponse.json({ ok: false, error: "MONO_TOKEN is not set" }, { status: 503 });
    const days = Math.min(31, Math.max(1, Number((body as { days?: number }).days) || 31));
    const to = new Date();
    const from = new Date(to.getTime() - days * 86_400_000);
    const r = await merchantStatement(from, to);
    if (!r.ok) return NextResponse.json({ ok: false, error: r.status === 429 ? "monobank: too many requests, try in a minute" : r.error }, { status: 502 });
    const list = r.data?.list ?? [];
    // Who paid: the invoice's reference is our row id.
    const refs = list.map((i) => i.reference).filter((x): x is string => !!x && /^[0-9a-f-]{36}$/i.test(x));
    const { data: rows } = refs.length
      ? await db.from("seafarer_subscriptions").select("id, email, months, currency, price, offer").in("id", refs)
      : { data: [] };
    const byId = new Map((rows ?? []).map((x) => [x.id as string, x]));
    const items = list.map((i) => {
      const row = i.reference ? byId.get(i.reference) : undefined;
      const refunded = (i.cancelList ?? []).reduce((s2, c) => s2 + (c.amount ?? 0), 0);
      return {
        invoiceId: i.invoiceId, status: i.status, date: i.date ?? null, card: i.maskedPan ?? null,
        amount: i.amount / 100, ccy: i.ccy,
        profit: typeof i.profitAmount === "number" ? i.profitAmount / 100 : null,
        refunded: refunded / 100,
        email: (row?.email as string | undefined) ?? null,
        months: (row?.months as number | undefined) ?? null,
        asked: row?.price != null ? `${row.price} ${row.currency ?? ""}`.trim() : null,
        offer: !!row?.offer,
      };
    });
    const ok = items.filter((i) => i.status === "success");
    const sum = (f: (i: (typeof items)[number]) => number) => Math.round(ok.reduce((s2, i) => s2 + f(i), 0) * 100) / 100;
    return NextResponse.json({
      ok: true, days, items,
      totals: {
        payments: ok.length,
        amount: sum((i) => i.amount),
        profit: sum((i) => i.profit ?? i.amount),
        fee: sum((i) => (i.profit === null ? 0 : i.amount - i.profit)),
        refunded: sum((i) => i.refunded),
      },
    });
  }

  // Fetch monobank's EUR/UAH now rather than waiting for Monday's cron.
  if (body?.action === "fx") {
    const r = await refreshEurUah(db);
    return NextResponse.json({ ok: r.refreshed, rate: r.stored?.rate ?? null, previous: r.previous, error: r.refreshed ? undefined : "monobank did not answer" });
  }

  if (body?.action === "offer") {
    const send = (body as { send?: boolean }).send === true;
    const { data: pend, error: pErr } = await db.from("seafarer_subscriptions")
      .select("seafarer_id, email").eq("provider", "buymeacoffee").eq("status", "pending");
    if (pErr) return NextResponse.json({ ok: false, error: pErr.message }, { status: 500 });
    const { data: paidRows } = await db.from("seafarer_subscriptions").select("seafarer_id").not("paid_at", "is", null);
    const { data: offered, error: oErr } = await db.from("subscription_offers").select("seafarer_id");
    if (oErr) return NextResponse.json({ ok: false, error: oErr.message }, { status: 500 });
    const skip = new Set([...(paidRows ?? []), ...(offered ?? [])].map((r) => r.seafarer_id as string));
    // Anyone who paid us anything from that address is a customer, not someone
    // who gave up: a paid subscription row under another account, any payment
    // event, or the old Word export.
    const [{ data: paidMail }, { data: evMail }, { data: wordMail }] = await Promise.all([
      db.from("seafarer_subscriptions").select("email").not("paid_at", "is", null),
      db.from("payment_events").select("email").not("email", "is", null),
      db.from("cv_word_purchases").select("email").not("paid_at", "is", null),
    ]);
    const paidEmails = new Set(
      [...(paidMail ?? []), ...(evMail ?? []), ...(wordMail ?? [])].map((r) => String(r.email ?? "").trim().toLowerCase()).filter(Boolean),
    );
    const targets = new Map<string, string>();
    for (const r of pend ?? []) {
      const id = r.seafarer_id as string;
      const email = String(r.email).trim().toLowerCase();
      if (!skip.has(id) && !paidEmails.has(email) && !targets.has(id)) targets.set(id, email);
    }
    if (!send) return NextResponse.json({ ok: true, targets: targets.size, alreadyOffered: offered?.length ?? 0, ready: monoConfigured() && brevoConfigured() });
    if (!monoConfigured()) return NextResponse.json({ ok: false, error: "MONO_TOKEN is not set" }, { status: 503 });
    if (!brevoConfigured()) return NextResponse.json({ ok: false, error: "BREVO_API_KEY is not set" }, { status: 503 });

    // The letter's language: the last one the seafarer confirmed consents in,
    // else the digest's, else a guess from nationality, else English.
    const ids = [...targets.keys()];
    const [{ data: cons }, { data: digest }, { data: people }] = await Promise.all([
      db.from("user_consents").select("user_id, locale, created_at").in("user_id", ids).order("created_at", { ascending: false }),
      db.from("marketing_digest").select("user_id, lang").in("user_id", ids),
      db.from("seafarers").select("id, nationality").in("id", ids),
    ]);
    const lang = new Map<string, string>();
    const take = (id: string, l: unknown) => { if (typeof l === "string" && OFFER_LANGS.includes(l) && !lang.has(id)) lang.set(id, l); };
    for (const c of cons ?? []) take(c.user_id as string, c.locale);
    for (const d of digest ?? []) take(d.user_id as string, d.lang);
    const BY_COUNTRY: Record<string, string> = { UA: "ua", RU: "ru", BY: "ru", KZ: "ru", PL: "pl", RO: "ro", MD: "ro" };
    for (const p of people ?? []) {
      const iso = normalizeNationality(p.nationality as string | null);
      take(p.id as string, iso ? BY_COUNTRY[iso] : undefined);
    }

    const expires = new Date(Date.now() + OFFER_DAYS * 86_400_000);
    let mailed = 0, failed = 0, stopped: string | null = null;
    for (const [id, email] of targets) {
      const l = lang.get(id) ?? "en";
      // The offer first: a letter whose button shows the regular prices would
      // be worse than no letter.
      const { error: insErr } = await db.from("subscription_offers").insert({ seafarer_id: id, email, lang: l, expires_at: expires.toISOString() });
      if (insErr) { failed++; continue; }
      const m = subOfferEmail(l, expires);
      const r = await brevoSend({
        to: { email }, subject: m.subject, html: m.html, tags: ["sub-offer"],
        headers: { "List-Unsubscribe": "<mailto:partners@seajobs.pro?subject=unsubscribe>" },
      });
      await db.from("email_log").insert({
        to_email: email, kind: SUB_OFFER_KIND, ok: r.ok,
        error: r.ok ? null : `HTTP ${r.status} ${typeof r.body === "string" ? r.body : JSON.stringify(r.body)}`.slice(0, 500),
      });
      if (r.ok) { mailed++; continue; }
      failed++;
      // Not mailed: take the offer back so a later press tries again.
      await db.from("subscription_offers").delete().eq("seafarer_id", id);
      if ([401, 402, 403, 429].includes(r.status)) { stopped = `Brevo HTTP ${r.status}`; break; }
    }
    return NextResponse.json({ ok: true, mailed, failed, stopped, expiresAt: expires.toISOString() });
  }

  return NextResponse.json({ ok: false, error: "bad_action" }, { status: 400 });
}
