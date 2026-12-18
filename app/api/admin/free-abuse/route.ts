import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { pageAll } from "@/lib/pageAll";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Admin-only: accounts that used free opens from one device or one network
// (lib/freeUnlocks.ts, lib/freeGuard.ts), and the free opens that were
// refused for it, over the last `days` (7 or 30). Shown on
// /admin/subscriptions so the owner can see who is registering a second and
// a third address and block them on /admin/users. Nothing here is visible to
// a seafarer; the hashes never leave this route.

type Row = { seafarer_id: string; device_id: string | null; ip_hash: string | null; created_at: string };

export async function GET(req: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return NextResponse.json({ ok: false, error: "Missing Supabase env vars" }, { status: 500 });
  const db = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });

  const token = (req.headers.get("authorization") ?? "").replace("Bearer ", "");
  if (!token) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  const { data: { user } } = await db.auth.getUser(token);
  if (!user) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  const { data: me } = await db.from("profiles").select("is_admin").eq("id", user.id).maybeSingle();
  if (!me?.is_admin) return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });

  const days = Number(new URL(req.url).searchParams.get("days")) === 7 ? 7 : 30;
  const since = new Date(Date.now() - days * 86_400_000).toISOString();

  try {
    const read = (table: string) =>
      pageAll<Row>((from, to) =>
        db.from(table).select("seafarer_id, device_id, ip_hash, created_at")
          .gte("created_at", since).order("id").range(from, to));
    const [vac, comp, refusals] = await Promise.all([
      read("contact_unlocks"),
      read("company_contact_unlocks"),
      pageAll<Row & { reason: string; other_seafarer_id: string | null }>((from, to) =>
        db.from("free_unlock_refusals").select("seafarer_id, other_seafarer_id, reason, device_id, ip_hash, created_at")
          .gte("created_at", since).order("id").range(from, to)),
    ]);

    // Group every free open (and refusal) by device and by network; a group
    // with two accounts or more is what the owner wants to see.
    const groups = new Map<string, { kind: "device" | "network"; ids: Set<string>; opens: number; refused: number; last: string }>();
    const add = (kind: "device" | "network", k: string | null, r: { seafarer_id: string; created_at: string }, refused: boolean) => {
      if (!k) return;
      const g = groups.get(`${kind}:${k}`) ?? { kind, ids: new Set<string>(), opens: 0, refused: 0, last: r.created_at };
      g.ids.add(r.seafarer_id);
      if (refused) g.refused++; else g.opens++;
      if (r.created_at > g.last) g.last = r.created_at;
      groups.set(`${kind}:${k}`, g);
    };
    for (const r of [...vac, ...comp]) { add("device", r.device_id, r, false); add("network", r.ip_hash, r, false); }
    for (const r of refusals) { add("device", r.device_id, r, true); add("network", r.ip_hash, r, true); }

    const shared = [...groups.values()].filter((g) => g.ids.size > 1)
      .sort((a, b) => b.ids.size - a.ids.size || (a.last < b.last ? 1 : -1))
      .slice(0, 60);
    const ids = [...new Set(shared.flatMap((g) => [...g.ids]))];

    const people: Record<string, { name: string; rank: string | null; email: string | null; blocked: boolean; joined: string | null }> = {};
    if (ids.length) {
      const [{ data: sf }, { data: pr }] = await Promise.all([
        db.from("seafarers").select("id, first_name, last_name, rank").in("id", ids),
        db.from("profiles").select("id, is_blocked, created_at").in("id", ids),
      ]);
      const emails = await Promise.all(ids.map((id) => db.auth.admin.getUserById(id).then((r) => r.data.user?.email ?? null).catch(() => null)));
      ids.forEach((id, i) => {
        const s = sf?.find((x) => x.id === id);
        const p = pr?.find((x) => x.id === id);
        people[id] = {
          name: [s?.first_name, s?.last_name].filter(Boolean).join(" ") || "—",
          rank: s?.rank ?? null,
          email: emails[i],
          blocked: !!p?.is_blocked,
          joined: p?.created_at ?? null,
        };
      });
    }

    return NextResponse.json({
      ok: true,
      days,
      refusedTotal: refusals.length,
      groups: shared.map((g) => ({
        kind: g.kind,
        opens: g.opens,
        refused: g.refused,
        last: g.last,
        accounts: [...g.ids].map((id) => ({ id, ...people[id] })),
      })),
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("[admin/free-abuse]", e);
    return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}
