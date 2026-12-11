import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { countryForWeek, searchAndStore } from "@/lib/crewingLeads";
import { esc, SITE, tgSendAdmins } from "@/lib/telegramBot";

export const runtime = "nodejs";
export const maxDuration = 300;

// Vercel cron, weekly (Wednesday 05:40 UTC, vercel.json): the crewing-lead
// autopilot. Searches this week's country of LEAD_COUNTRIES (lib/crewingLeads.ts),
// stores the new agencies as pending, and tells the admin chats how many wait
// on /admin/verifications. Nothing is mailed here: a lead reaches the Partner
// invitation only after the admin approves it. `?country=` runs another one.

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return NextResponse.json({ ok: false, error: "Server not configured" }, { status: 503 });
  const db = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });

  const country = new URL(req.url).searchParams.get("country")?.trim().slice(0, 60) || countryForWeek();
  try {
    const r = await searchAndStore(db, country);
    if (r.stored > 0) {
      await tgSendAdmins(
        `🔎 Нові крюїнги: <b>${r.stored}</b> (${esc(country)}).\nПеревірте й схваліть — після цього їм піде запрошення в SeaJobs Partner.`,
        { buttonText: "Перевірити", buttonUrl: `${SITE}/admin/verifications#leads` },
      ).catch((e) => console.error("[cron crewing-leads] telegram", e instanceof Error ? e.message : e));
    }
    return NextResponse.json({ ok: true, ...r });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "search failed";
    console.error("[cron crewing-leads]", country, msg);
    return NextResponse.json({ ok: false, country, error: msg }, { status: 500 });
  }
}
