// The euro-to-hryvnia rate behind the subscription's UAH prices.
//
// monobank's public rates (GET https://api.monobank.ua/bank/currency, no
// token, cached by the bank for at least five minutes) give EUR/UAH as a buy
// and a sell rate. We take the **buy** rate: it is the one monobank itself
// uses when a euro invoice is paid with a hryvnia card (8 December 2026: a €5
// invoice settled as 244.05 UAH = 5 × 48.81, the buy rate that morning), so a
// seafarer pays the same whichever currency they pick. The hryvnia price is
// rounded up to a whole hryvnia.
//
// The rate is stored in `fx_rates` and refreshed weekly by api/cron/fx-rate,
// and lazily by api/subscription when it is more than FX_MAX_AGE_DAYS old. If
// nothing is stored (or the table is missing), the fixed UAH figures in
// SUB_PLANS / OFFER_PLANS apply.

import type { SupabaseClient } from "@supabase/supabase-js";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Db = SupabaseClient<any, any, any>;

export const FX_PAIR = "EUR/UAH";
export const FX_MAX_AGE_DAYS = 7;

export type StoredRate = { rate: number; fetchedAt: string; sourceDate: string | null };

/** A whole-hryvnia price for a euro amount, rounded up. */
export function uahFromEur(eur: number, rate: number): number {
  return Math.ceil(eur * rate);
}

/** monobank's EUR/UAH right now, or null (network, 429, shape changed). */
export async function fetchMonoEurUah(): Promise<{ rate: number; buy: number | null; sell: number | null; date: string | null } | null> {
  try {
    const res = await fetch("https://api.monobank.ua/bank/currency", { cache: "no-store", signal: AbortSignal.timeout(10_000) });
    if (!res.ok) {
      console.error("[fx] monobank HTTP", res.status);
      return null;
    }
    const list = (await res.json()) as { currencyCodeA?: number; currencyCodeB?: number; date?: number; rateBuy?: number; rateSell?: number; rateCross?: number }[];
    const row = Array.isArray(list) ? list.find((r) => r.currencyCodeA === 978 && r.currencyCodeB === 980) : null;
    if (!row) return null;
    const buy = typeof row.rateBuy === "number" ? row.rateBuy : null;
    const sell = typeof row.rateSell === "number" ? row.rateSell : null;
    const cross = typeof row.rateCross === "number" ? row.rateCross : null;
    // The buy rate, as monobank converts invoices; the cross rate or the sell
    // rate only when the bank left it out.
    const rate = [buy, cross, sell].find((n): n is number => !!n && n > 0);
    if (!rate) return null;
    // A euro is worth tens of hryvnias; anything far outside that is a bad read.
    if (rate < 20 || rate > 200) return null;
    return { rate, buy, sell, date: row.date ? new Date(row.date * 1000).toISOString() : null };
  } catch (e) {
    console.error("[fx] monobank", e instanceof Error ? e.message : e);
    return null;
  }
}

export async function storedEurUah(db: Db): Promise<StoredRate | null> {
  const { data, error } = await db.from("fx_rates").select("rate, fetched_at, source_date").eq("pair", FX_PAIR).maybeSingle();
  if (error || !data) return null;
  return { rate: Number(data.rate), fetchedAt: data.fetched_at as string, sourceDate: (data.source_date as string | null) ?? null };
}

/** Fetch and store; returns the stored rate (the old one when the fetch fails). */
export async function refreshEurUah(db: Db): Promise<{ stored: StoredRate | null; refreshed: boolean; previous: number | null }> {
  const before = await storedEurUah(db);
  const fresh = await fetchMonoEurUah();
  if (!fresh) return { stored: before, refreshed: false, previous: before?.rate ?? null };
  const { error } = await db.from("fx_rates").upsert({
    pair: FX_PAIR, rate: fresh.rate, rate_buy: fresh.buy, rate_sell: fresh.sell,
    source: "monobank", source_date: fresh.date, fetched_at: new Date().toISOString(),
  });
  if (error) {
    console.error("[fx] store", error.message);
    return { stored: before, refreshed: false, previous: before?.rate ?? null };
  }
  return { stored: await storedEurUah(db), refreshed: true, previous: before?.rate ?? null };
}

/** The stored rate, refreshed first when it is missing or older than FX_MAX_AGE_DAYS. */
export async function currentEurUah(db: Db): Promise<StoredRate | null> {
  const s = await storedEurUah(db);
  if (s && Date.now() - new Date(s.fetchedAt).getTime() < FX_MAX_AGE_DAYS * 86_400_000) return s;
  return (await refreshEurUah(db)).stored;
}
