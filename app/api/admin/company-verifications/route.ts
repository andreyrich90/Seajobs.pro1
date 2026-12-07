import { NextResponse } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { sendEmail } from "@/lib/email";
import {
  NOTIF_PARTNER_APPROVED, NOTIF_PARTNER_INVITE, NOTIF_PARTNER_REJECTED,
  companyLang, partnerDecisionEmail, partnerInviteEmail,
} from "@/lib/partners";
import { brevoConfigured, brevoSend } from "@/lib/brevo";
import { BREVO_KIND_PREFIX, PARTNER_CAMPAIGN_KIND, partnerCampaignEmail } from "@/lib/partnerCampaign";
import { purgeCompanyPages } from "@/lib/purgeCompany";
import { PARTNER_RULES_KIND, partnerRulesEmail } from "@/lib/partnerRules";
import { PARTNER_OUTREACH_KIND, partnerOutreachEmail } from "@/lib/partnerOutreach";
import { outreachFigures, outreachRecipients } from "@/lib/partnerOutreachTargets";

export const runtime = "nodejs";
export const maxDuration = 300;

// The admin side of SeaJobs Partners (/admin/verifications).
//
//   GET                          — submissions (newest first) with the company,
//                                  and the invitation counts.
//   POST {action:"file", id, i}  — a ten-minute signed URL for one document;
//                                  the path comes from the row, never the query.
//   POST {action:"decide", id, decision:"approve"|"reject", note}
//                                — settles a submission, sets
//                                  companies.is_verified, and tells the company
//                                  in the bell and by e-mail.
//                                  Also drops the cached home page, company page
//                                  and vacancy pages (lib/purgeCompany.ts).
//   POST {action:"rules", id, send} — the "how the Partners block works"
//                                  letter (lib/partnerRules.ts) to one approved
//                                  partner from news@ via Brevo; without `send`
//                                  it only reports who and what.
//   POST {action:"purge", companyId} — the same cache drop alone, for the
//                                  Verified switch on /admin/users.
//   POST {action:"invite", limit}— the invitation: a bell notification for
//                                  every company account not yet a partner or
//                                  waiting, and an e-mail to at most `limit` of
//                                  them, never past 80 e-mails sent today in
//                                  all (Resend's 100 a day are shared with the
//                                  CVs seafarers send). Run it again on another
//                                  day for the rest; nobody is mailed twice.
//   POST {action:"campaign", send} — the SeaJobs Partner letter
//                                  (lib/partnerCampaign.ts) through Brevo from
//                                  the news@ sender, to every company account,
//                                  with or without a filled-in profile, that is
//                                  neither a partner nor waiting. Without
//                                  `send: true` it only counts. Logged in
//                                  email_log as PARTNER_CAMPAIGN_KIND, so a
//                                  second press mails only those not reached;
//                                  at most CAMPAIGN_MAX a press (Brevo's free
//                                  300 a day are shared with the seafarer
//                                  digest).
//   POST {action:"outreach", send} — the SeaJobs Partner invitation
//                                  (lib/partnerOutreach.ts) through Brevo from
//                                  news@ to crewing e-mails printed in imported
//                                  vacancies that have no account
//                                  (lib/partnerOutreachTargets.ts). Without
//                                  `send` it only counts. At most OUTREACH_MAX
//                                  a press — one press a day spreads the list
//                                  over about four days. Logged as
//                                  PARTNER_OUTREACH_KIND.

const DAILY_TOTAL_CEILING = 80;
const SIGNED_URL_TTL_SECONDS = 600;
const CAMPAIGN_MAX = 150;
const OUTREACH_MAX = 110;

/* eslint-disable @typescript-eslint/no-explicit-any */
type Db = SupabaseClient<any, any, any>;

async function adminCaller(req: Request): Promise<{ db: Db; userId: string } | NextResponse> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return NextResponse.json({ ok: false, error: "Server not configured" }, { status: 503 });
  const db = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
  const token = req.headers.get("authorization")?.replace(/^Bearer /, "");
  if (!token) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  const { data: { user } } = await db.auth.getUser(token);
  if (!user) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  const { data: profile } = await db.from("profiles").select("is_admin").eq("id", user.id).maybeSingle();
  if (!profile?.is_admin) return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
  return { db, userId: user.id };
}

async function emailOf(db: Db, id: string): Promise<string | null> {
  const { data } = await db.auth.admin.getUserById(id);
  return data?.user?.email ?? null;
}

/** Every company with an account: profiles with role "company". */
async function companyAccounts(db: Db) {
  const { data: profiles } = await db.from("profiles").select("id").eq("role", "company").eq("is_blocked", false);
  const ids = (profiles ?? []).map((p) => p.id as string);
  if (!ids.length) return [];
  const { data: cos } = await db.from("companies").select("id, name, location, is_verified").in("id", ids);
  return (cos ?? []) as { id: string; name: string | null; location: string | null; is_verified: boolean | null }[];
}

export async function GET(req: Request) {
  const who = await adminCaller(req);
  if (who instanceof NextResponse) return who;
  const { db } = who;

  const { data: rows, error } = await db
    .from("company_verifications")
    .select("id, company_id, status, country, registry_number, note, files, admin_note, submitted_at, reviewed_at")
    .order("submitted_at", { ascending: false })
    .limit(300);
  if (error) return NextResponse.json({ ok: false, error: error.message, unavailable: true });

  const companyIds = [...new Set((rows ?? []).map((r) => r.company_id as string))];
  const { data: cos } = companyIds.length
    ? await db.from("companies").select("id, name, logo_url, website, location, is_verified").in("id", companyIds)
    : { data: [] };
  const byId = new Map((cos ?? []).map((c) => [c.id as string, c]));
  const emails = new Map<string, string | null>();
  for (const id of companyIds) emails.set(id, await emailOf(db, id));

  const accounts = await companyAccounts(db);
  const { data: invited } = await db.from("notifications").select("user_id").eq("type", NOTIF_PARTNER_INVITE);
  const { count: mailed } = await db.from("email_log").select("id", { count: "exact", head: true }).eq("kind", "partner_invite").eq("ok", true);

  return NextResponse.json({
    ok: true,
    items: (rows ?? []).map((r) => ({
      ...r,
      files: ((r.files ?? []) as { name: string; type: string; size: number }[]).map((f) => ({ name: f.name, type: f.type, size: f.size })),
      company: byId.get(r.company_id) ?? null,
      email: emails.get(r.company_id) ?? null,
    })),
    stats: {
      accounts: accounts.length,
      verified: accounts.filter((a) => a.is_verified).length,
      pending: new Set((rows ?? []).filter((r) => r.status === "pending").map((r) => r.company_id)).size,
      invited: new Set((invited ?? []).map((n) => n.user_id)).size,
      mailed: mailed ?? 0,
    },
  });
}

export async function POST(req: Request) {
  const who = await adminCaller(req);
  if (who instanceof NextResponse) return who;
  const { db, userId } = who;
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const action = body?.action;

  if (action === "file") {
    const id = String(body?.id ?? "");
    const i = Number(body?.i ?? 0);
    const { data: row } = await db.from("company_verifications").select("files").eq("id", id).maybeSingle();
    const file = ((row?.files ?? []) as { path: string; name: string }[])[i];
    if (!file) return NextResponse.json({ ok: false, error: "no_file" }, { status: 404 });
    const { data, error } = await db.storage.from("company-docs").createSignedUrl(file.path, SIGNED_URL_TTL_SECONDS);
    if (error || !data?.signedUrl) return NextResponse.json({ ok: false, error: error?.message ?? "sign_failed" }, { status: 500 });
    return NextResponse.json({ ok: true, url: data.signedUrl });
  }

  if (action === "decide") {
    const id = String(body?.id ?? "");
    const approve = body?.decision === "approve";
    const note = typeof body?.note === "string" ? body.note.trim().slice(0, 1000) : "";
    if (!approve && !note) return NextResponse.json({ ok: false, error: "REASON_REQUIRED" }, { status: 400 });
    const { data: row } = await db.from("company_verifications").select("id, company_id").eq("id", id).maybeSingle();
    if (!row) return NextResponse.json({ ok: false, error: "not_found" }, { status: 404 });

    const { error } = await db
      .from("company_verifications")
      .update({ status: approve ? "approved" : "rejected", admin_note: note || null, reviewed_at: new Date().toISOString(), reviewed_by: userId })
      .eq("id", id);
    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    const { error: coError } = await db.from("companies").update({ is_verified: approve }).eq("id", row.company_id);
    if (coError) return NextResponse.json({ ok: false, error: coError.message }, { status: 500 });
    // The Partners block on the home page and the badge on the company's page
    // and vacancies show the change at once instead of in 15 minutes / a day.
    await purgeCompanyPages(db, row.company_id);

    // Tell the company. Best-effort: the decision above is what counts.
    const { data: co } = await db.from("companies").select("location").eq("id", row.company_id).maybeSingle();
    const email = await emailOf(db, row.company_id);
    const lang = companyLang(email, co?.location);
    await db.from("notifications").delete().eq("user_id", row.company_id).eq("type", NOTIF_PARTNER_INVITE);
    await db.from("notifications").insert({
      user_id: row.company_id,
      type: approve ? NOTIF_PARTNER_APPROVED : NOTIF_PARTNER_REJECTED,
      title: approve ? "Your company is a SeaJobs Partner" : "Partner documents not accepted",
      body: approve
        ? "Your vacancies are now shown in the SeaJobs Partners block with the badge."
        : `Reason: ${note}`,
      link: "/company/verification",
    });
    let mailed = false;
    if (email) {
      const m = partnerDecisionEmail(lang, approve, note);
      const r = await sendEmail({ to: email, subject: m.subject, html: m.html, kind: "partner_decision", replyTo: "partners@seajobs.pro" });
      mailed = r.ok;
    }
    return NextResponse.json({ ok: true, mailed });
  }

  // The Verified switch on /admin/users writes companies.is_verified from the
  // browser; it calls this afterwards so the cached pages follow at once.
  if (action === "purge") {
    const companyId = String(body?.companyId ?? "");
    if (!/^[0-9a-f-]{36}$/i.test(companyId)) return NextResponse.json({ ok: false, error: "bad_input" }, { status: 400 });
    const purged = await purgeCompanyPages(db, companyId);
    return NextResponse.json({ ok: true, purged });
  }

  // "How your vacancies get into the Partners block" (lib/partnerRules.ts) to
  // one approved partner, through Brevo from news@. Without `send` it only
  // answers who would get it and whether it already went; the admin page
  // confirms with that before sending.
  if (action === "rules") {
    const id = String(body?.id ?? "");
    const { data: row } = await db.from("company_verifications").select("company_id, status").eq("id", id).maybeSingle();
    if (!row) return NextResponse.json({ ok: false, error: "not_found" }, { status: 404 });
    if (row.status !== "approved") return NextResponse.json({ ok: false, error: "NOT_PARTNER" }, { status: 400 });
    const email = await emailOf(db, row.company_id);
    if (!email) return NextResponse.json({ ok: false, error: "NO_EMAIL" }, { status: 400 });
    const [{ data: co }, { data: vacs, error: vErr }, { data: prev }] = await Promise.all([
      db.from("companies").select("name").eq("id", row.company_id).maybeSingle(),
      db.from("vacancies").select("title, created_at, joining_date").eq("company_id", row.company_id).eq("is_active", true).order("created_at", { ascending: false }).limit(50),
      db.from("email_log").select("created_at").eq("kind", PARTNER_RULES_KIND).eq("to_email", email).eq("ok", true).order("created_at", { ascending: false }).limit(1),
    ]);
    if (vErr) return NextResponse.json({ ok: false, error: vErr.message }, { status: 500 });
    const m = partnerRulesEmail({ companyName: co?.name ?? null, vacancies: (vacs ?? []) as { title: string; created_at: string; joining_date: string | null }[] });
    const info = { email, company: co?.name ?? null, live: (vacs ?? []).length, fresh: m.fresh, stale: m.stale, lastSent: prev?.[0]?.created_at ?? null };
    if (body?.send !== true) return NextResponse.json({ ok: true, ...info });
    if (!brevoConfigured()) return NextResponse.json({ ok: false, error: "BREVO_API_KEY is not set" }, { status: 503 });
    const r = await brevoSend({ to: { email, name: co?.name ?? undefined }, subject: m.subject, html: m.html, tags: ["partner-rules"] });
    await db.from("email_log").insert({
      to_email: email, kind: PARTNER_RULES_KIND, ok: r.ok,
      error: r.ok ? null : `HTTP ${r.status} ${typeof r.body === "string" ? r.body : JSON.stringify(r.body)}`.slice(0, 500),
    });
    if (!r.ok) return NextResponse.json({ ok: false, error: `Brevo HTTP ${r.status}` }, { status: 502 });
    return NextResponse.json({ ok: true, sent: true, ...info });
  }

  if (action === "invite") {
    const limit = Math.max(0, Math.min(Number(body?.limit ?? 25) || 0, 60));
    const accounts = await companyAccounts(db);
    const { data: subs } = await db.from("company_verifications").select("company_id, status");
    const busy = new Set((subs ?? []).filter((s) => s.status !== "rejected").map((s) => s.company_id as string));
    const targets = accounts.filter((a) => !a.is_verified && !busy.has(a.id));

    // The bell, for everyone not yet asked.
    const { data: asked } = await db.from("notifications").select("user_id").eq("type", NOTIF_PARTNER_INVITE);
    const askedSet = new Set((asked ?? []).map((n) => n.user_id as string));
    const toNotify = targets.filter((t) => !askedSet.has(t.id));
    if (toNotify.length) {
      const { error } = await db.from("notifications").insert(toNotify.map((t) => ({
        user_id: t.id,
        type: NOTIF_PARTNER_INVITE,
        title: "Become a SeaJobs Partner",
        body: "Confirm that you are a licensed crewing agency, and your vacancies will open the board with the badge.",
        link: "/company/verification",
      })));
      if (error) console.error("[partner-invite] notifications", error.message);
    }

    // The e-mail, within today's room and to nobody twice.
    const since = new Date(); since.setUTCHours(0, 0, 0, 0);
    const { count: sentToday } = await db.from("email_log").select("id", { count: "exact", head: true }).eq("ok", true).not("kind", "like", `${BREVO_KIND_PREFIX}%`).gte("created_at", since.toISOString());
    const room = Math.max(0, Math.min(limit, DAILY_TOTAL_CEILING - (sentToday ?? 0)));
    const { data: already } = await db.from("email_log").select("to_email").eq("kind", "partner_invite").eq("ok", true);
    const mailedSet = new Set((already ?? []).map((r) => String(r.to_email).toLowerCase()));

    let mailed = 0, failed = 0, left = 0;
    for (const t of targets) {
      const email = await emailOf(db, t.id);
      if (!email || mailedSet.has(email.toLowerCase())) continue;
      if (mailed >= room) { left++; continue; }
      const m = partnerInviteEmail(companyLang(email, t.location));
      const r = await sendEmail({ to: email, subject: m.subject, html: m.html, kind: "partner_invite", replyTo: "partners@seajobs.pro" });
      if (r.ok) { mailed++; mailedSet.add(email.toLowerCase()); }
      else { failed++; if (r.quota) break; }
    }
    return NextResponse.json({ ok: true, targets: targets.length, notified: toNotify.length, mailed, failed, left, room });
  }

  if (action === "campaign") {
    const send = body?.send === true;
    if (send && !brevoConfigured()) return NextResponse.json({ ok: false, error: "BREVO_API_KEY is not set" }, { status: 503 });

    // Every company account, with a `companies` row or not.
    const { data: profiles, error: pErr } = await db.from("profiles").select("id").eq("role", "company").eq("is_blocked", false);
    if (pErr) return NextResponse.json({ ok: false, error: pErr.message }, { status: 500 });
    const ids = new Set((profiles ?? []).map((p) => p.id as string));
    const { data: verifiedRows } = await db.from("companies").select("id").eq("is_verified", true);
    for (const v of verifiedRows ?? []) ids.delete(v.id as string);
    const { data: subs } = await db.from("company_verifications").select("company_id, status");
    for (const sub of subs ?? []) if (sub.status !== "rejected") ids.delete(sub.company_id as string);

    // Their e-mails, a page of auth users at a time.
    const emails: string[] = [];
    const seen = new Set<string>();
    for (let page = 1; page <= 50; page++) {
      const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
      if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
      for (const u of data.users) {
        const e = u.email?.trim().toLowerCase();
        if (e && ids.has(u.id) && !seen.has(e)) { seen.add(e); emails.push(e); }
      }
      if (data.users.length < 1000) break;
    }

    const { data: already } = await db.from("email_log").select("to_email").eq("kind", PARTNER_CAMPAIGN_KIND).eq("ok", true);
    const done = new Set((already ?? []).map((r) => String(r.to_email).toLowerCase()));
    const queue = emails.filter((e) => !done.has(e));
    if (!send) return NextResponse.json({ ok: true, targets: emails.length, alreadySent: emails.length - queue.length, toSend: Math.min(queue.length, CAMPAIGN_MAX) });

    // The figures in the letter, read once for the whole run.
    const since30 = new Date(Date.now() - 30 * 86_400_000).toISOString();
    const [{ count: joined, error: jErr }, { count: live, error: lErr }] = await Promise.all([
      db.from("profiles").select("id", { count: "exact", head: true }).eq("role", "seafarer").gte("created_at", since30),
      db.from("vacancies").select("id", { count: "exact", head: true }).eq("is_active", true),
    ]);
    const m = partnerCampaignEmail({ newSeafarers30d: jErr ? null : joined, liveVacancies: lErr ? null : live });

    let mailed = 0, failed = 0, stopped: string | null = null;
    for (const email of queue.slice(0, CAMPAIGN_MAX)) {
      const r = await brevoSend({
        to: { email },
        subject: m.subject,
        html: m.html,
        tags: ["partner-campaign"],
        headers: { "List-Unsubscribe": "<mailto:partners@seajobs.pro?subject=unsubscribe>" },
      });
      await db.from("email_log").insert({
        to_email: email, kind: PARTNER_CAMPAIGN_KIND, ok: r.ok,
        error: r.ok ? null : `HTTP ${r.status} ${typeof r.body === "string" ? r.body : JSON.stringify(r.body)}`.slice(0, 500),
      });
      if (r.ok) { mailed++; continue; }
      failed++;
      // Key, plan or rate refused: every next call would fail the same way.
      if ([401, 402, 403, 429].includes(r.status)) { stopped = `Brevo HTTP ${r.status}`; break; }
    }
    return NextResponse.json({ ok: true, targets: emails.length, mailed, failed, left: queue.length - mailed - failed, stopped });
  }

  if (action === "outreach") {
    const send = body?.send === true;
    if (send && !brevoConfigured()) return NextResponse.json({ ok: false, error: "BREVO_API_KEY is not set" }, { status: 503 });

    let queue: string[];
    try { queue = await outreachRecipients(db); }
    catch (e) { return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : "read failed" }, { status: 500 }); }
    const since = new Date(Date.now() - 864e5).toISOString();
    const { count: sentToday } = await db.from("email_log").select("id", { count: "exact", head: true })
      .eq("kind", PARTNER_OUTREACH_KIND).eq("ok", true).gte("created_at", since);
    const { count: sentAll } = await db.from("email_log").select("id", { count: "exact", head: true })
      .eq("kind", PARTNER_OUTREACH_KIND).eq("ok", true);
    if (!send) return NextResponse.json({ ok: true, left: queue.length, toSend: Math.min(queue.length, OUTREACH_MAX), sentToday: sentToday ?? 0, sentAll: sentAll ?? 0 });

    const m = partnerOutreachEmail(await outreachFigures(db));
    let mailed = 0, failed = 0, stopped: string | null = null;
    for (const email of queue.slice(0, OUTREACH_MAX)) {
      const r = await brevoSend({
        to: { email },
        subject: m.subject,
        html: m.html,
        tags: ["partner-outreach"],
        headers: { "List-Unsubscribe": "<mailto:partners@seajobs.pro?subject=unsubscribe>" },
      });
      await db.from("email_log").insert({
        to_email: email, kind: PARTNER_OUTREACH_KIND, ok: r.ok,
        error: r.ok ? null : `HTTP ${r.status} ${typeof r.body === "string" ? r.body : JSON.stringify(r.body)}`.slice(0, 500),
      });
      if (r.ok) { mailed++; continue; }
      failed++;
      if ([401, 402, 403, 429].includes(r.status)) { stopped = `Brevo HTTP ${r.status}`; break; }
    }
    return NextResponse.json({ ok: true, mailed, failed, left: queue.length - mailed, stopped });
  }

  return NextResponse.json({ ok: false, error: "bad_action" }, { status: 400 });
}
