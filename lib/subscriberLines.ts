// "👤 Name — Rank" and "🔗 Звідки: <vacancy>" — the lines a subscription
// payment notice in Telegram carries, for both payment providers
// (api/billing/buymeacoffee and api/billing/monobank).

import type { SupabaseClient } from "@supabase/supabase-js";
import { esc, SITE } from "@/lib/telegramBot";
import { parseSubSource } from "@/lib/subscriptionSource";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Db = SupabaseClient<any, any, any>;
type SubRow = { id: string; seafarer_id: string };

/**
 * "👤 Name — Rank" and "🔗 Звідки: <vacancy>" for a subscription notice. The
 * source column may not exist yet (20261104000000_subscription_source.sql), so
 * it is read on its own and its absence only drops that line.
 */
export async function subscriberLines(db: Db, row: SubRow): Promise<string[]> {
  const out: string[] = [];
  try {
    const [{ data: sf }, { data: src }] = await Promise.all([
      db.from("seafarers").select("first_name, last_name, rank").eq("id", row.seafarer_id).maybeSingle(),
      db.from("seafarer_subscriptions").select("source").eq("id", row.id).maybeSingle(),
    ]);
    const name = [sf?.first_name, sf?.last_name].filter(Boolean).join(" ");
    if (name || sf?.rank) out.push(`👤 ${esc(name || "без імені")}${sf?.rank ? ` — <b>${esc(sf.rank)}</b>` : ""}`);
    const source = parseSubSource((src as { source?: string | null } | null)?.source);
    if (source?.kind === "vacancy") {
      const { data: v } = await db.from("vacancies").select("title").eq("id", source.id).maybeSingle();
      out.push(`🔗 Звідки: <a href="${SITE}${esc(source.path)}">${esc(v?.title ?? "вакансія")}</a>`);
    } else if (source?.kind === "cv") {
      out.push("🔗 Звідки: сторінка CV");
    } else if (source) {
      out.push(`🔗 Звідки: ${esc(source.path)}`);
    }
  } catch (e) {
    console.error("[subscription] subscriber lines", e instanceof Error ? e.message : e);
  }
  return out;
}
