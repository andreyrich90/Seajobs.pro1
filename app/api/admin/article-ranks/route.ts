import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { ranksLeft, rewriteRanks } from "@/lib/articleRanks";

// The "Ranks → English" button on /admin/news: rank names in the guides' and
// the handbook's ru/ua/pl/ro texts become the English ranks (lib/articleRanks.ts).
// GET says how many article languages are left; POST handles the next batch.

export const runtime = "nodejs";
export const maxDuration = 300;

function getAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  if (!url || !key) throw new Error("Missing Supabase env vars");
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
}

async function requireAdmin(req: Request) {
  const admin = getAdmin();
  const token = (req.headers.get("authorization") ?? "").replace("Bearer ", "");
  if (!token) return { admin, error: NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 }) };
  const { data: { user } } = await admin.auth.getUser(token);
  if (!user) return { admin, error: NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 }) };
  const { data: profile } = await admin.from("profiles").select("is_admin").eq("id", user.id).single();
  if (!profile?.is_admin) return { admin, error: NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 }) };
  return { admin, error: null };
}

export async function GET(req: Request) {
  try {
    const { admin, error } = await requireAdmin(req);
    if (error) return error;
    return NextResponse.json({ ok: true, left: await ranksLeft(admin) });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err instanceof Error ? err.message : "Server error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const { admin, error } = await requireAdmin(req);
    if (error) return error;
    if (!process.env.ANTHROPIC_API_KEY) return NextResponse.json({ ok: false, error: "missing_api_key" }, { status: 500 });
    const r = await rewriteRanks(admin);
    if (r.errors.length) console.error("[article-ranks]", r.errors);
    return NextResponse.json({ ok: true, ...r });
  } catch (err) {
    console.error("[article-ranks]", err);
    return NextResponse.json({ ok: false, error: err instanceof Error ? err.message : "Server error" }, { status: 500 });
  }
}
