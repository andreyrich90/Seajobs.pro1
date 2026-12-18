import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { routing } from "@/i18n/routing";
import { audioItems, type LessonContent } from "@/lib/course";
import { elevenKey } from "@/lib/elevenlabs";
import { voiceLesson } from "@/lib/courseVoice";
import { pageAll } from "@/lib/pageAll";
import { syncCourseSeed } from "@/lib/courseSeed";

export const runtime = "nodejs";
export const maxDuration = 300;

// The maritime English course from /admin/english-course:
//   GET                                  — lessons with their audio status, and
//                                          the runs of the last 7 and 30 days.
//   POST {action:"voice", id, redo?}     — voice a lesson with ElevenLabs (the
//                                          missing items, or all again), then
//                                          drop the cached lesson pages.
//   POST {action:"status", id, status}   — publish ("live") or hide ("draft").
//   POST {action:"sync"}                 — load the lessons kept in the repository
//                                          (content/course/*.json, lib/courseSeed.ts).

/* eslint-disable @typescript-eslint/no-explicit-any */
type Db = SupabaseClient<any, any, any>;

async function adminDb(req: Request): Promise<Db | NextResponse> {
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
  return db;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function purge(slug: string) {
  for (const p of [`/english-courses-for-seafarers/${slug}`, "/english-courses-for-seafarers"]) {
    revalidatePath(p);
    for (const l of routing.locales) revalidatePath(`/${l}${p}`);
  }
}

type Run = { lesson_id: string | null; lang: string | null; signed_in: boolean; source: string | null; started_at: string; finished_at: string | null; score: number | null; total: number | null; more_click_at: string | null };

function summarise(runs: Run[], since: number) {
  const r = runs.filter((x) => Date.parse(x.started_at) >= since);
  const fin = r.filter((x) => x.finished_at && x.total);
  const pct = fin.length ? Math.round(fin.reduce((n, x) => n + (x.score ?? 0) / (x.total || 1), 0) / fin.length * 100) : null;
  const by = (f: (x: Run) => string) => Object.entries(r.reduce<Record<string, number>>((m, x) => { const k = f(x); m[k] = (m[k] ?? 0) + 1; return m; }, {})).sort((a, b) => b[1] - a[1]);
  return {
    started: r.length,
    signedIn: r.filter((x) => x.signed_in).length,
    finished: fin.length,
    avgPct: pct,
    more: r.filter((x) => x.more_click_at).length,
    byLang: by((x) => x.lang ?? "?"),
    bySource: by((x) => x.source ?? "direct"),
  };
}

export async function GET(req: Request) {
  const db = await adminDb(req);
  if (db instanceof NextResponse) return db;
  const { data, error } = await db
    .from("course_lessons")
    .select("id, slug, module, position, free, track, audience, status, title, content, audio, voice_error, updated_at")
    .order("module").order("position");
  if (error) return NextResponse.json({ ok: false, error: error.message, unavailable: true });
  const lessons = (data ?? []).map((l: any) => {
    const items = audioItems(l.content as LessonContent);
    const have = items.filter((i) => l.audio?.[i.key]).length;
    return {
      id: l.id, slug: l.slug, module: l.module, position: l.position, free: l.free, track: l.track, audience: l.audience, status: l.status,
      title: l.title?.en ?? l.slug, audioDone: have, audioTotal: items.length,
      dialogue: l.audio?.["d:main"] ?? null, voiceError: l.voice_error, updatedAt: l.updated_at,
    };
  });
  const month = Date.now() - 30 * 86400_000;
  const runs = await pageAll<Run>((f, t) =>
    db.from("course_runs")
      .select("lesson_id, lang, signed_in, source, started_at, finished_at, score, total, more_click_at")
      .gte("started_at", new Date(month).toISOString())
      .order("started_at").order("id").range(f, t));
  // "Report a mistake" from the lessons, open first.
  const { data: reports } = await db.from("course_reports")
    .select("id, lesson_slug, step, lang, message, status, created_at")
    .order("created_at", { ascending: false }).limit(100);
  return NextResponse.json({
    ok: true,
    lessons,
    reports: (reports ?? []).sort((a, b) => Number(a.status !== "open") - Number(b.status !== "open")),
    hasKey: !!elevenKey(),
    week: summarise(runs, Date.now() - 7 * 86400_000),
    month: summarise(runs, month),
  });
}

export async function POST(req: Request) {
  const db = await adminDb(req);
  if (db instanceof NextResponse) return db;
  const b = await req.json().catch(() => null);
  if (b?.action === "sync") {
    try {
      const results = await syncCourseSeed(db);
      for (const r of results) if (r.result !== "unchanged") purge(r.slug);
      return NextResponse.json({ ok: true, results });
    } catch (e) {
      return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : "failed" }, { status: 500 });
    }
  }
  if (!b || typeof b.id !== "string" || !UUID_RE.test(b.id)) return NextResponse.json({ ok: false, error: "Bad request" }, { status: 400 });
  if (b.action === "report") {
    if (b.status !== "open" && b.status !== "closed") return NextResponse.json({ ok: false, error: "Bad status" }, { status: 400 });
    await db.from("course_reports").update({ status: b.status }).eq("id", b.id);
    return NextResponse.json({ ok: true });
  }
  const { data: row } = await db.from("course_lessons").select("slug").eq("id", b.id).maybeSingle();
  if (!row) return NextResponse.json({ ok: false, error: "Not found" }, { status: 404 });

  if (b.action === "voice") {
    if (!elevenKey()) return NextResponse.json({ ok: false, error: "NO_KEY" }, { status: 400 });
    try {
      const r = await voiceLesson(db, b.id, b.redo === true);
      purge(row.slug);
      return NextResponse.json({ ok: true, ...r });
    } catch (e) {
      return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : "failed" }, { status: 502 });
    }
  }

  if (b.action === "status") {
    if (b.status !== "live" && b.status !== "draft") return NextResponse.json({ ok: false, error: "Bad status" }, { status: 400 });
    await db.from("course_lessons").update({ status: b.status, updated_at: new Date().toISOString() }).eq("id", b.id);
    purge(row.slug);
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ ok: false, error: "Unknown action" }, { status: 400 });
}
