import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

// "I'm a seafarer" — for someone who signed up as a company by mistake (most
// often through the Google button, December 2026). Turns an EMPTY company
// account into a seafarer account: no vacancies, no Partner documents, no
// conversations. Anything else answers NOT_EMPTY and changes nothing: a real
// company's history must not be orphaned by a click.
//
// Service role, because profiles.role is not the browser's to write.

export async function POST(req: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return NextResponse.json({ ok: false, error: "Server not configured" }, { status: 503 });
  const db = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
  const token = req.headers.get("authorization")?.replace(/^Bearer /, "");
  if (!token) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  const { data: { user } } = await db.auth.getUser(token);
  if (!user) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  const { data: p } = await db.from("profiles").select("role, is_admin").eq("id", user.id).maybeSingle();
  if (p?.role !== "company" || p?.is_admin) return NextResponse.json({ ok: false, error: "NOT_COMPANY" }, { status: 400 });

  const [{ count: vac }, { count: ver }, { count: conv }] = await Promise.all([
    db.from("vacancies").select("id", { count: "exact", head: true }).eq("company_id", user.id),
    db.from("company_verifications").select("id", { count: "exact", head: true }).eq("company_id", user.id),
    db.from("conversations").select("id", { count: "exact", head: true }).eq("company_id", user.id),
  ]);
  if ((vac ?? 0) + (ver ?? 0) + (conv ?? 0) > 0) return NextResponse.json({ ok: false, error: "NOT_EMPTY" }, { status: 409 });

  await db.from("companies").delete().eq("id", user.id);
  const { error: rErr } = await db.from("profiles").update({ role: "seafarer" }).eq("id", user.id);
  if (rErr) return NextResponse.json({ ok: false, error: rErr.message }, { status: 500 });
  const { error: sErr } = await db.from("seafarers").upsert({ id: user.id }, { onConflict: "id", ignoreDuplicates: true });
  if (sErr) console.error("[switch-role] seafarer row", sErr.message);
  return NextResponse.json({ ok: true });
}
