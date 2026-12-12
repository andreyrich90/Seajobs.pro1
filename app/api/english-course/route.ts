import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { localizeLesson, type L5, type LessonContent } from "@/lib/course";
import { hasToolAccess } from "@/lib/subscriptionAccess";
import type { Lang } from "@/lib/langs";

export const runtime = "nodejs";

// GET ?lesson=<slug>&lang=<l> — a paid lesson's content, in one language, for a
// seafarer with a subscription or an admin (bearer token); others get
// {locked:true}. A paid lesson's content is never in its cached page.
//
// Counts the maritime English course's runs (course_runs), signed in or not:
//   POST {action:"start", lesson, lang, source} -> {id}
//   POST {action:"finish", id, score, total}    — the lesson's test was checked
//   POST {action:"more", id}                    — "I want the next lessons"
// Unauthenticated on purpose, like the test trainer's runs: finish and more can
// only stamp a row whose id this browser was handed, and the row holds no
// person — only whether a session was present.

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SLUG_RE = /^[a-z0-9-]{3,80}$/;
const LANGS = new Set(["en", "ru", "ua", "pl", "ro"]);

function db() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
}

export async function GET(req: Request) {
  const admin = db();
  if (!admin) return NextResponse.json({ ok: false }, { status: 503 });
  const q = new URL(req.url).searchParams;
  const slug = q.get("lesson") ?? "";
  const lang = (LANGS.has(q.get("lang") ?? "") ? q.get("lang") : "en") as Lang;
  if (!SLUG_RE.test(slug)) return NextResponse.json({ ok: false }, { status: 400 });

  const { data: row } = await admin
    .from("course_lessons")
    .select("slug, module, position, free, track, audience, title, summary, content, audio")
    .eq("slug", slug).eq("status", "live").maybeSingle();
  if (!row) return NextResponse.json({ ok: false }, { status: 404 });

  if (!row.free) {
    const token = req.headers.get("authorization")?.replace(/^Bearer /, "");
    const { data } = token ? await admin.auth.getUser(token) : { data: { user: null } };
    const user = data.user;
    if (!user) return NextResponse.json({ ok: true, locked: true, signedIn: false }, { headers: NO_STORE });
    const { data: p } = await admin.from("profiles").select("is_admin").eq("id", user.id).maybeSingle();
    const allowed = !!p?.is_admin || (await hasToolAccess(admin, user.id));
    if (!allowed) return NextResponse.json({ ok: true, locked: true, signedIn: true }, { headers: NO_STORE });
  }
  const lesson = localizeLesson(
    { ...row, title: row.title as L5, summary: row.summary as L5 | null, content: row.content as LessonContent, audio: row.audio as Record<string, string> | null },
    lang,
  );
  return NextResponse.json({ ok: true, lesson }, { headers: NO_STORE });
}

const NO_STORE = { "Cache-Control": "private, no-store" };

export async function POST(req: Request) {
  const admin = db();
  if (!admin) return NextResponse.json({ ok: false }, { status: 503 });
  // sendBeacon posts text/plain-ish blobs; read the body as text either way.
  const b = await req.text().then((t) => { try { return JSON.parse(t); } catch { return null; } });
  if (!b || typeof b.action !== "string") return NextResponse.json({ ok: false }, { status: 400 });

  if (b.action === "start") {
    if (typeof b.lesson !== "string" || !SLUG_RE.test(b.lesson)) return NextResponse.json({ ok: false }, { status: 400 });
    const { data: lesson } = await admin.from("course_lessons").select("id").eq("slug", b.lesson).eq("status", "live").maybeSingle();
    if (!lesson) return NextResponse.json({ ok: false }, { status: 404 });
    let signedIn = false;
    const token = req.headers.get("authorization")?.replace(/^Bearer /, "");
    if (token) {
      const { data } = await admin.auth.getUser(token);
      signedIn = !!data.user;
    }
    const source = typeof b.source === "string" ? b.source.replace(/[^a-z0-9:_-]/gi, "").slice(0, 60) || null : null;
    const { data, error } = await admin.from("course_runs").insert({
      lesson_id: lesson.id,
      lang: LANGS.has(b.lang) ? b.lang : null,
      signed_in: signedIn,
      source,
    }).select("id").single();
    if (error) return NextResponse.json({ ok: false }, { status: 500 });
    return NextResponse.json({ ok: true, id: data.id });
  }

  if (typeof b.id !== "string" || !UUID_RE.test(b.id)) return NextResponse.json({ ok: false }, { status: 400 });

  if (b.action === "finish") {
    const score = Number.isInteger(b.score) ? Math.max(0, Math.min(100, b.score)) : null;
    const total = Number.isInteger(b.total) ? Math.max(0, Math.min(100, b.total)) : null;
    await admin.from("course_runs").update({ finished_at: new Date().toISOString(), score, total }).eq("id", b.id).is("finished_at", null);
    return NextResponse.json({ ok: true });
  }
  if (b.action === "more") {
    await admin.from("course_runs").update({ more_click_at: new Date().toISOString() }).eq("id", b.id).is("more_click_at", null);
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ ok: false }, { status: 400 });
}
