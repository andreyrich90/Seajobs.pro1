import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { refreshEurUah, uahFromEur } from "@/lib/fxRate";
import { PLAN_IDS, SUB_PLANS } from "@/lib/subscription";
import { subscriptionChatIds, tgSendAdmins } from "@/lib/telegramBot";

export const runtime = "nodejs";
export const maxDuration = 30;

// Vercel cron, weekly (Monday 06:05 UTC, vercel.json): stores monobank's
// EUR/UAH rate, which the subscription's hryvnia prices are computed from
// (lib/fxRate.ts). A change is announced in the subscription Telegram chat
// with the new hryvnia prices; a failed fetch keeps the old rate and says so.

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return NextResponse.json({ ok: false, error: "Server not configured" }, { status: 503 });
  const db = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });

  const r = await refreshEurUah(db);
  const rate = r.stored?.rate ?? null;
  try {
    if (!r.refreshed) {
      await tgSendAdmins(`⚠️ Курс monobank EUR/UAH не вдалося оновити. Діє попередній: ${rate ?? "—"}.`, {}, subscriptionChatIds());
    } else if (rate !== null && rate !== r.previous) {
      const prices = PLAN_IDS.map((id) => `${SUB_PLANS[id].months} міс. — ${uahFromEur(SUB_PLANS[id].price.EUR, rate)} грн`).join(", ");
      await tgSendAdmins(
        `💱 Курс monobank EUR/UAH: <b>${rate}</b>${r.previous ? ` (було ${r.previous})` : ""}\n\nЦіни підписки в гривнях: ${prices}.`,
        {},
        subscriptionChatIds(),
      );
    }
  } catch (e) {
    console.error("[fx] telegram", e instanceof Error ? e.message : e);
  }
  return NextResponse.json({ ok: true, refreshed: r.refreshed, rate, previous: r.previous });
}
