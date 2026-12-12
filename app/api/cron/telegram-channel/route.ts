import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { postChannelDigests } from "@/lib/telegramFeed";

export const runtime = "nodejs";
export const maxDuration = 60;

// Every 15 minutes: send the public Telegram channel a digest of the vacancies
// not in it yet, once DIGEST_MIN (7) have gathered or the oldest has waited
// DIGEST_WAIT_H (3) hours — at most DIGEST_MAX (10) a message, nothing at night
// in Kyiv. See lib/telegramFeed.ts. Most runs find nothing due and end after one
// query.
//
// ?days=N widens how far back unposted vacancies are looked for (2 by default),
// so switching the channel on does not dump the whole archive into it.

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const auth = req.headers.get("authorization");
    const query = new URL(req.url).searchParams.get("secret");
    if (auth !== `Bearer ${secret}` && query !== secret) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    return NextResponse.json({ ok: false, error: "Missing Supabase env vars" }, { status: 500 });
  }
  const admin = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });

  const params = new URL(req.url).searchParams;
  const num = (name: string, fallback: number, max: number) => {
    const n = parseInt(params.get(name) ?? "", 10);
    return Number.isFinite(n) && n > 0 ? Math.min(n, max) : fallback;
  };

  const result = await postChannelDigests(admin, { days: num("days", 2, 3650) });
  return NextResponse.json({ ok: true, ...result });
}
