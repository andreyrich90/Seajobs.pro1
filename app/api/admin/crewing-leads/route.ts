import { NextResponse } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { LEAD_COUNTRIES, searchAndStore } from "@/lib/crewingLeads";

export const runtime = "nodejs";
// A search runs Claude with web search; the Anthropic client gives up at 240 s.
export const maxDuration = 300;

// Crewing agencies found on the web (lib/crewingLeads.ts), from the admin's
// side ("Поиск крюингов" on /admin/verifications).
//
//   GET                                        — pending leads, and counts.
//   POST {action:"search", country}            — one search now; the finds
//                                                land as pending.
//   POST {action:"decide", ids, decision}      — "approve" (they join the
//                                                Partner invitation) or "reject"
//                                                (never offered again).

/* eslint-disable @typescript-eslint/no-explicit-any */
type Db = SupabaseClient<any, any, any>;

async function adminCaller(req: Request): Promise<{ db: Db; uid: string } | NextResponse> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return NextResponse.json({ ok: false, error: "Server not configured" }, { status: 503 });
  const db = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
  const token = req.headers.get("authorization")?.replace(/^Bearer /, "");
  if (!token) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  const { data: { user } } = await db.auth.getUser(token);
  if (!user) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  const { data: p } = await db.from("profiles").select("is_admin").eq("id", user.id).maybeSingle();
  if (!p?.is_admin) return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
  return { db, uid: user.id };
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(req: Request) {
  const c = await adminCaller(req);
  if (c instanceof NextResponse) return c;
  const { db } = c;

  const { data, error } = await db
    .from("crewing_leads")
    .select("id, company, country, city, website, email, phone, about, source_url, query, created_at")
    .eq("status", "pending")
    .order("created_at", { ascending: false })
    .limit(300);
  if (error) return NextResponse.json({ ok: false, error: error.message, unavailable: true });

  const count = async (status: string) => {
    const { count: n } = await db.from("crewing_leads").select("id", { count: "exact", head: true }).eq("status", status);
    return n ?? 0;
  };
  const { data: last } = await db.from("crewing_leads").select("query, created_at").order("created_at", { ascending: false }).limit(1);

  return NextResponse.json({
    ok: true,
    pending: data ?? [],
    counts: { pending: (data ?? []).length, approved: await count("approved"), rejected: await count("rejected") },
    lastSearch: last?.[0] ?? null,
    countries: LEAD_COUNTRIES,
  });
}

export async function POST(req: Request) {
  const c = await adminCaller(req);
  if (c instanceof NextResponse) return c;
  const { db, uid } = c;
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;

  if (b?.action === "search") {
    const country = typeof b.country === "string" ? b.country.trim().slice(0, 60) : "";
    if (!country) return NextResponse.json({ ok: false, error: "COUNTRY" }, { status: 400 });
    try {
      const r = await searchAndStore(db, country);
      return NextResponse.json({ ok: true, ...r });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "search failed";
      console.error("[crewing-leads] search", country, msg);
      return NextResponse.json({ ok: false, error: msg }, { status: 502 });
    }
  }

  if (b?.action === "decide") {
    const ids = Array.isArray(b.ids) ? (b.ids as unknown[]).filter((x): x is string => typeof x === "string" && UUID_RE.test(x)).slice(0, 300) : [];
    const decision = b.decision === "approve" ? "approved" : b.decision === "reject" ? "rejected" : null;
    if (!ids.length || !decision) return NextResponse.json({ ok: false, error: "Bad input" }, { status: 400 });
    const { data, error } = await db
      .from("crewing_leads")
      .update({ status: decision, decided_at: new Date().toISOString(), decided_by: uid })
      .in("id", ids)
      .eq("status", "pending")
      .select("id");
    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true, updated: data?.length ?? 0 });
  }

  return NextResponse.json({ ok: false, error: "Unknown action" }, { status: 400 });
}
