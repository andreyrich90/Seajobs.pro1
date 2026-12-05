import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { brevoCheck, brevoConfigured, brevoEnsureAttributes, brevoUpsertContact } from "@/lib/brevo";
import { optedIn, webhookToken } from "@/lib/marketing";
import { pageAll, type Page } from "@/lib/pageAll";

export const runtime = "nodejs";
export const maxDuration = 120;

// Is Brevo wired up? The "Brevo" panel on /admin/emails calls this as an
// admin; /api/brevo/setup?secret=<CRON_SECRET> works too. After setting the
// env vars (lib/brevo.ts) it reports the key, the plan, the list and the
// sender, creates the RANK and LANG contact attributes, and counts who has
// said yes. `&sync=1` also pushes opted-in seafarers to the list: only the
// ones not yet on it (no `marketing_digest.synced_at`), since `setMarketing()`
// already adds everyone who says yes; `&sync=all` pushes them all again, for
// after the list was changed in Brevo. One contact is three round trips, so
// the loop stops at SYNC_BUDGET_MS and reports `left` — press again for the
// rest. Pushing all 489 in one go ran past maxDuration and answered 504
// (5 December 2026).

const SYNC_BUDGET_MS = 90_000;

export async function GET(req: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return NextResponse.json({ ok: false }, { status: 503 });
  const db = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });

  // Either the cron secret in the URL, or a signed-in admin (the Brevo panel
  // on /admin/emails) — Vercel never shows a sensitive variable's value again,
  // so the owner may not have the secret to type.
  const want = process.env.CRON_SECRET;
  const q = new URL(req.url).searchParams;
  let allowed = !!want && q.get("secret") === want;
  let isAdmin = false;
  const token = req.headers.get("authorization")?.replace(/^Bearer /, "");
  if (!allowed && token) {
    const { data: { user } } = await db.auth.getUser(token);
    if (user) {
      const { data: profile } = await db.from("profiles").select("is_admin").eq("id", user.id).maybeSingle();
      isAdmin = !!profile?.is_admin;
      allowed = isAdmin;
    }
  }
  if (!allowed) return NextResponse.json({ ok: false }, { status: 401 });
  if (!brevoConfigured()) return NextResponse.json({ ok: false, error: "BREVO_API_KEY is not set in Vercel" });

  const [check, attributes, yes] = await Promise.all([brevoCheck(), brevoEnsureAttributes(), optedIn(db)]);

  let synced: { ok: number; failed: number; skipped: number; left: number } | undefined;
  const mode = q.get("sync");
  if (mode === "1" || mode === "all") {
    const started = Date.now();
    synced = { ok: 0, failed: 0, skipped: 0, left: 0 };
    const done = new Set<string>();
    if (mode === "1") {
      // Paged: PostgREST answers at most 1000 rows a request (lib/pageAll.ts).
      const rows = await pageAll<{ user_id: string }>((from, to) =>
        db.from("marketing_digest").select("user_id").not("synced_at", "is", null).order("user_id").range(from, to) as unknown as Page<{ user_id: string }>,
      );
      for (const r of rows) done.add(r.user_id);
    }
    const queue = [...yes].filter(([userId]) => !done.has(userId));
    synced.skipped = yes.size - queue.length;
    for (let i = 0; i < queue.length; i++) {
      if (Date.now() - started > SYNC_BUDGET_MS) { synced.left = queue.length - i; break; }
      const [userId, lang] = queue[i];
      const { data: u } = await db.auth.admin.getUserById(userId);
      const email = u?.user?.email;
      if (!email) { synced.failed++; continue; }
      const { data: sf } = await db.from("seafarers").select("first_name, last_name, rank").eq("id", userId).maybeSingle();
      const r = await brevoUpsertContact({ email, firstName: sf?.first_name, lastName: sf?.last_name, rank: sf?.rank, lang });
      if (r.ok) {
        synced.ok++;
        await db.from("marketing_digest").upsert(
          { user_id: userId, email, lang, synced_at: new Date().toISOString() },
          { onConflict: "user_id" },
        );
      } else synced.failed++;
    }
  }

  return NextResponse.json({
    ok: true, ...check, attributes, optedIn: yes.size, ...(synced ? { synced } : {}),
    ...(isAdmin ? { webhookUrl: `https://seajobs.pro/api/brevo/webhook?secret=${webhookToken()}` } : {}),
  });
}
