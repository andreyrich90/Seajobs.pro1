// Settling a monobank invoice against its seafarer_subscriptions row. Called by
// the bank's webhook (api/billing/monobank) and by the subscription page's
// "check my payment" poll (api/subscription?check=1), so a payment opens the
// subscription even if the webhook is late or lost.
//
// The invoice is always re-read from the bank (invoiceStatus): the webhook body
// is only a hint, and deliveries can arrive out of order. The row is found by
// the invoice id the site stored when it opened the checkout — nothing is
// matched by e-mail or by time.
//
// Every state change is first written to payment_events under
// (provider "monobank", event_key "<invoiceId>:<status>"). That key is unique,
// so when the webhook and the poll race, exactly one of them settles the row
// and announces it; the other sees the duplicate and stops.

import type { SupabaseClient } from "@supabase/supabase-js";
import { invoiceStatus, type MonoInvoice } from "@/lib/monobank";
import { CCY_CODE, isCurrency, windowFor } from "@/lib/subscription";
import { subscriptionUntil } from "@/lib/subscriptionAccess";
import { storedEurUah } from "@/lib/fxRate";
import { subscriberLines } from "@/lib/subscriberLines";
import { esc, SITE, subscriptionChatIds, tgSendAdmins } from "@/lib/telegramBot";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Db = SupabaseClient<any, any, any>;

export const MONO_PROVIDER = "monobank";

/** The fewest hryvnias per euro or dollar a converted payment may bring. */
const MIN_UAH_PER_UNIT = 30;
/** How far below our stored EUR/UAH a converted euro payment may come (15%). */
const FX_TOLERANCE = 0.15;

type Row = {
  id: string;
  seafarer_id: string;
  email: string;
  months: number;
  currency: string | null;
  price: number | null;
  status: string;
  offer: boolean | null;
};

export type SettleResult =
  | { ok: false; error: string }
  | { ok: true; status: MonoInvoice["status"]; action: "opened" | "refunded" | "duplicate" | "mismatch" | "unmatched" | "none"; until?: string };

const kyiv = (d: Date) => d.toLocaleDateString("uk-UA", { timeZone: "Europe/Kyiv", day: "numeric", month: "long", year: "numeric" });

async function notify(lines: (string | null)[]) {
  try {
    await tgSendAdmins(lines.filter((l) => l !== null).join("\n"), {
      buttonText: "Відкрити в адмінці",
      buttonUrl: `${SITE}/admin/subscriptions`,
    }, subscriptionChatIds());
  } catch (e) {
    console.error("[mono] telegram", e instanceof Error ? e.message : e);
  }
}

export async function settleMonoInvoice(db: Db, invoiceId: string): Promise<SettleResult> {
  const st = await invoiceStatus(invoiceId);
  if (!st.ok) return { ok: false, error: st.error };
  const inv = st.data;
  const status = inv.status;

  const reversed = status === "reversed" || (status === "success" && inv.finalAmount === 0);
  if (status !== "success" && !reversed) return { ok: true, status, action: "none" };

  const { data: rowData, error: rowErr } = await db
    .from("seafarer_subscriptions")
    .select("id, seafarer_id, email, months, currency, price, status, offer")
    .eq("invoice_id", invoiceId)
    .maybeSingle();
  if (rowErr) return { ok: false, error: rowErr.message };
  const row = rowData as Row | null;

  const eventKey = `${invoiceId}:${reversed ? "reversed" : "success"}`;
  const amount = inv.amount / 100;
  const currency = Object.entries(CCY_CODE).find(([, c]) => c === inv.ccy)?.[0] ?? String(inv.ccy);

  // Did the bank charge what we asked for? The amount is ours (set when the
  // invoice was opened), so a difference means something is wrong, and the
  // subscription is not opened on it.
  //
  // One difference is normal: monobank credits this merchant in hryvnias, so a
  // euro or dollar invoice comes back converted — `ccy` 980 and the amount in
  // kopiykas at the bank's rate of the moment, whatever card paid it (the
  // first real payment, 8 December 2026: €5 from a Romanian euro card,
  // credited as 244.05 UAH = 5 × 48.81). Such a payment is accepted when the
  // hryvnias reach the price at our stored EUR/UAH rate less FX_TOLERANCE —
  // room for the rate to move between Monday's check and the payment — and
  // never less than MIN_UAH_PER_UNIT per euro or dollar. Dollars have no
  // stored rate and use that floor alone. More than expected always fits.
  const expected = row && row.price !== null && isCurrency(row.currency)
    ? { amount: Math.round(Number(row.price) * 100), ccy: CCY_CODE[row.currency] }
    : null;
  const converted = !!expected && expected.ccy !== CCY_CODE.UAH && inv.ccy === CCY_CODE.UAH;
  let perUnit = MIN_UAH_PER_UNIT;
  if (converted && row?.currency === "EUR") {
    const fx = await storedEurUah(db);
    if (fx) perUnit = Math.max(MIN_UAH_PER_UNIT, fx.rate * (1 - FX_TOLERANCE));
  }
  const fits = !!expected && (
    (expected.amount === inv.amount && expected.ccy === inv.ccy) ||
    (converted && inv.amount >= Math.floor(expected.amount * perUnit))
  );

  const { error: evErr } = await db.from("payment_events").insert({
    provider: MONO_PROVIDER,
    event_key: eventKey,
    event_type: status,
    email: row?.email ?? null,
    amount,
    currency,
    subscription_id: row?.id ?? null,
    matched: !!row && (reversed || fits),
    payload: inv,
  });
  if (evErr) {
    if (evErr.code === "23505") return { ok: true, status, action: "duplicate" };
    return { ok: false, error: evErr.message };
  }

  const sum = `${amount} ${esc(currency)}`;
  const card = inv.paymentInfo?.maskedPan ? `💳 ${esc(inv.paymentInfo.maskedPan)}` : null;

  if (!row) {
    await notify([
      reversed ? "↩️ <b>monobank: повернення без збігу</b>" : "⭐ <b>monobank: оплата без збігу</b>",
      "", `Сума: ${sum}`, `Рахунок: ${esc(invoiceId)}`, card, "",
      "Рахунок не знайдено серед підписок. Перевірте в кабінеті monobank і відкрийте доступ вручну, якщо треба.",
    ]);
    return { ok: true, status, action: "unmatched" };
  }

  const about = await subscriberLines(db, row);

  if (reversed) {
    const { error } = await db.from("seafarer_subscriptions")
      .update({ status: "refunded", paid_at: null, starts_at: null, paid_until: null })
      .eq("id", row.id);
    if (error) console.error("[mono] refund update", error.message);
    await notify(["↩️ <b>ПОВЕРНЕННЯ — підписка (monobank)</b>", "", `${row.months} міс. — ${sum}`, `✉️ ${esc(row.email)}`, ...about, "", "Доступ закрито."]);
    return { ok: true, status, action: "refunded" };
  }

  if (!fits) {
    await notify([
      "⚠️ <b>monobank: сума не збігається</b>", "",
      `Оплачено: ${sum}`, `Очікували: ${row.price ?? "—"} ${esc(row.currency ?? "")}`,
      `✉️ ${esc(row.email)}`, ...about, "",
      "Доступ не відкрито автоматично. Перевірте й відкрийте вручну в адмінці.",
    ]);
    return { ok: true, status, action: "mismatch" };
  }

  // Stacked on whatever window the seafarer already has.
  const current = await subscriptionUntil(db, row.seafarer_id);
  const w = windowFor(new Date(), current, row.months);
  const { error } = await db.from("seafarer_subscriptions").update({
    status: "paid",
    paid_at: new Date().toISOString(),
    starts_at: w.starts.toISOString(),
    paid_until: w.until.toISOString(),
    paid_amount: amount,
    paid_currency: currency,
    paid_ref: `mono:${invoiceId}`,
  }).eq("id", row.id);
  if (error) {
    console.error("[mono] subscription update", error.message);
    await notify(["⚠️ <b>monobank: оплата отримана, але доступ не відкрився</b>", "", `Сума: ${sum}`, `✉️ ${esc(row.email)}`, ...about, "", `Помилка: ${esc(error.message)}`, "Відкрийте доступ вручну в адмінці."]);
    return { ok: false, error: error.message };
  }

  await notify([
    `⭐ <b>ПІДПИСКА — ${row.months} міс.</b>${row.offer ? " (стара ціна)" : ""}`, "",
    `Сума: ${sum}${converted && row.price !== null ? ` (рахунок ${row.price} ${esc(row.currency ?? "")}, сплачено в гривнях)` : ""} · monobank`, `✉️ ${esc(row.email)}`, ...about, card,
    `Доступ до: ${kyiv(w.until)}`, "", "Відкрито автоматично, робити нічого не треба.",
  ]);
  return { ok: true, status, action: "opened", until: w.until.toISOString() };
}
