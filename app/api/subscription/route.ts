import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  CCY_CODE, DEFAULT_CURRENCY, OFFER_PLANS, SUB_PLANS, isCurrency, isOfferPlanId, isPlanId, planPrice, type Currency,
} from "@/lib/subscription";
import { currentEurUah } from "@/lib/fxRate";
import { hasCvAccess, subscriptionUntil } from "@/lib/subscriptionAccess";
import { companyFreeState, freeState } from "@/lib/freeUnlocks";
import { createInvoice, monoConfigured } from "@/lib/monobank";
import { MONO_PROVIDER, settleMonoInvoice } from "@/lib/monoSettle";
import { SITE } from "@/lib/telegramBot";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// The seafarer subscription, from the seafarer's side.
//
//   GET  → where the caller stands: active until when, whether the CV files
//          are open (a subscription, or a Word export bought before it),
//          without a subscription the free tier's week (lib/freeUnlocks.ts),
//          an old-price offer still running (subscription_offers), and whether
//          a checkout can be opened now (`payable`: MONO_TOKEN is set).
//          With ?check=1 it first asks monobank about the caller's newest open
//          invoice and settles it (lib/monoSettle.ts) — the page polls this
//          after a payment, so a late or lost webhook does not leave a paid
//          seafarer locked.
//   POST {plan, currency, offer, back, locale} → open a checkout: a pending
//          row, then a monobank invoice for that row at the price the server
//          reads from SUB_PLANS (or OFFER_PLANS while the caller's offer runs),
//          and the invoice's payment page. Only the bank's answer, through
//          settleMonoInvoice, marks it paid — nothing here can.
//
// The caller is re-derived from the bearer token, as everywhere.

const NO_STORE = { "Cache-Control": "no-store" };

/**
 * The page the checkout started from (the subscription screen's ?back=): a
 * site path such as /jobs/<slug>-<uuid>, kept for /admin/subscriptions and the
 * payment notice. Only a same-site path, without its query, and short.
 */
function cleanSource(back: unknown): string | null {
  if (typeof back !== "string") return null;
  const path = back.trim().split(/[?#]/)[0];
  if (!path.startsWith("/") || path.startsWith("//") || path.length > 300) return null;
  return path;
}

function admin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
}

async function caller(req: Request) {
  const db = admin();
  if (!db) return { db: null, user: null };
  const token = req.headers.get("authorization")?.replace(/^Bearer /, "");
  if (!token) return { db, user: null };
  const { data: { user } } = await db.auth.getUser(token);
  return { db, user };
}

/** The end of the caller's old-price week, if it is still running. A missing
 *  table (migration not run) reads as no offer. */
async function activeOffer(db: NonNullable<ReturnType<typeof admin>>, seafarerId: string): Promise<string | null> {
  const { data, error } = await db.from("subscription_offers").select("expires_at").eq("seafarer_id", seafarerId).maybeSingle();
  if (error || !data) return null;
  return new Date(data.expires_at as string).getTime() > Date.now() ? (data.expires_at as string) : null;
}

const LOCALES = new Set(["ru", "ua", "pl", "ro"]);

export async function GET(req: Request) {
  const { db, user } = await caller(req);
  if (!db) return NextResponse.json({ ok: false, error: "Server not configured" }, { status: 503, headers: NO_STORE });
  if (!user) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401, headers: NO_STORE });

  if (new URL(req.url).searchParams.get("check") === "1" && monoConfigured()) {
    const since = new Date(Date.now() - 2 * 86_400_000).toISOString();
    const { data: open } = await db
      .from("seafarer_subscriptions")
      .select("invoice_id")
      .eq("seafarer_id", user.id)
      .eq("provider", MONO_PROVIDER)
      .eq("status", "pending")
      .not("invoice_id", "is", null)
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(1);
    const invoiceId = open?.[0]?.invoice_id as string | undefined;
    if (invoiceId) {
      const r = await settleMonoInvoice(db, invoiceId);
      if (!r.ok) console.error("[subscription] check", r.error);
    }
  }

  const [until, cvAccess, offer, fx] = await Promise.all([
    subscriptionUntil(db, user.id), hasCvAccess(db, user.id), activeOffer(db, user.id), currentEurUah(db),
  ]);
  const active = !!until && until.getTime() > Date.now();
  return NextResponse.json(
    {
      ok: true,
      active,
      activeUntil: until?.toISOString() ?? null,
      cvAccess,
      email: user.email ?? null,
      free: active ? null : await freeState(db, user.id),
      companyFree: active ? null : await companyFreeState(db, user.id),
      offer: offer ? { expiresAt: offer } : null,
      payable: monoConfigured(),
      // monobank's EUR/UAH, which the hryvnia prices are computed from.
      eurUah: fx ? { rate: fx.rate, at: fx.fetchedAt } : null,
    },
    { headers: NO_STORE },
  );
}

export async function POST(req: Request) {
  const { db, user } = await caller(req);
  if (!db) return NextResponse.json({ ok: false, error: "Server not configured" }, { status: 503 });
  if (!user) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  if (!monoConfigured()) return NextResponse.json({ ok: false, error: "PAYMENTS_UNAVAILABLE" }, { status: 503 });

  const body = (await req.json().catch(() => null)) as
    | { plan?: string; currency?: string; offer?: boolean; back?: string; locale?: string }
    | null;
  const source = cleanSource(body?.back);
  const currency: Currency = isCurrency(body?.currency) ? body!.currency as Currency : DEFAULT_CURRENCY;

  // Seafarers only: the row hangs off seafarers.id, and a company has nothing
  // here to buy.
  const { data: sf } = await db.from("seafarers").select("id").eq("id", user.id).maybeSingle();
  if (!sf) return NextResponse.json({ ok: false, error: "NOT_SEAFARER" }, { status: 403 });

  const email = user.email?.trim().toLowerCase() ?? null;
  if (!email) return NextResponse.json({ ok: false, error: "No e-mail on the account" }, { status: 400 });

  // A few checkouts an hour is plenty; more is a script opening invoices.
  const hourAgo = new Date(Date.now() - 3_600_000).toISOString();
  const { count: recent } = await db.from("seafarer_subscriptions").select("id", { count: "exact", head: true })
    .eq("seafarer_id", user.id).eq("provider", MONO_PROVIDER).gte("created_at", hourAgo);
  if ((recent ?? 0) >= 10) return NextResponse.json({ ok: false, error: "TOO_MANY" }, { status: 429 });

  // Which price table: the old one only while this seafarer's offer runs —
  // decided here, whatever the browser claims.
  const offer = body?.offer === true && !!(await activeOffer(db, user.id));
  const fx = currency === "UAH" ? await currentEurUah(db) : null;
  let plan: string, months: number, price: number;
  if (offer && isOfferPlanId(body?.plan)) {
    plan = body!.plan as string;
    ({ months } = OFFER_PLANS[body!.plan as keyof typeof OFFER_PLANS]);
    price = planPrice(OFFER_PLANS[body!.plan as keyof typeof OFFER_PLANS].price, currency, fx?.rate);
  } else if (isPlanId(body?.plan)) {
    plan = body!.plan as string;
    ({ months } = SUB_PLANS[body!.plan as keyof typeof SUB_PLANS]);
    price = planPrice(SUB_PLANS[body!.plan as keyof typeof SUB_PLANS].price, currency, fx?.rate);
  } else {
    return NextResponse.json({ ok: false, error: "bad_plan" }, { status: 400 });
  }

  const row = {
    seafarer_id: user.id, plan, months, email, status: "pending",
    provider: MONO_PROVIDER, currency, price, price_usd: currency === "USD" ? price : null,
    offer, source,
  };
  const { data, error } = await db.from("seafarer_subscriptions").insert(row).select("id").single();
  if (error || !data) {
    console.error("[subscription] create", error?.message);
    return NextResponse.json({ ok: false, error: "Could not start the checkout" }, { status: 500 });
  }

  const locale = typeof body?.locale === "string" && LOCALES.has(body.locale) ? `/${body.locale}` : "";
  const label = `SeaJobs.pro subscription, ${months} ${months === 1 ? "month" : "months"}`;
  const inv = await createInvoice({
    amount: Math.round(price * 100),
    ccy: CCY_CODE[currency],
    reference: data.id,
    destination: label,
    redirectUrl: `${SITE}${locale}/seafarer/subscription?paid=1${source ? `&back=${encodeURIComponent(source)}` : ""}`,
    webHookUrl: `${SITE}/api/billing/monobank`,
  });
  if (!inv.ok) {
    // An invoice that was never opened leaves nothing to pay: drop the row.
    await db.from("seafarer_subscriptions").delete().eq("id", data.id);
    console.error("[subscription] mono invoice", currency, inv.status, inv.error);
    const code = inv.status === 400 && currency !== "UAH" ? "CURRENCY_UNAVAILABLE" : "PAYMENTS_UNAVAILABLE";
    return NextResponse.json({ ok: false, error: code, detail: inv.error }, { status: 502 });
  }
  await db.from("seafarer_subscriptions").update({ invoice_id: inv.data.invoiceId }).eq("id", data.id);
  return NextResponse.json({ ok: true, id: data.id, payUrl: inv.data.pageUrl });
}
