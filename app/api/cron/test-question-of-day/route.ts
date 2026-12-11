import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { postQuestionOfDay } from "@/lib/testPrepQotd";

export const runtime = "nodejs";
export const maxDuration = 30;

// Vercel cron, daily (vercel.json): the test trainer's question of the day in
// the public Telegram channel (lib/testPrepQotd.ts).

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return NextResponse.json({ ok: false, error: "Server not configured" }, { status: 503 });
  const db = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
  const r = await postQuestionOfDay(db);
  if (!r.ok) console.error("[qotd]", r.error);
  return NextResponse.json(r);
}
