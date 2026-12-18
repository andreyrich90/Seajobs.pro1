import { NextResponse } from "next/server";
import { createHash } from "crypto";
import { createClient } from "@supabase/supabase-js";
import { localizeLesson, type L5, type LessonContent } from "@/lib/course";
import { hasToolAccess } from "@/lib/subscriptionAccess";
import type { Lang } from "@/lib/langs";
import { esc, tgSendAdmins } from "@/lib/telegramBot";

export const runtime = "nodejs";

// GET ?lesson=<slug>&lang=<l> — a paid lesson's content, in one language, for a
// seafarer with a subscription or an admin (bearer token); others get
// {locked:true}. A paid lesson's content is never in its cached page.
//
// Counts the maritime English course's runs (course_runs), signed in or not:
//   POST {action:"start", lesson, lang, source} -> {id}
//   POST {action:"finish", id, score, total}    — the lesson's test was checked
//   POST {action:"more", id}                    — "I want the next lessons"
//   POST {action:"report", lesson, step, lang, message} — "Report a mistake" in a
//        lesson step: a course_reports row (5 an hour per address hash) and a
//        message to the admin Telegram chats.
// Unauthenticated on purpose, like the test trainer's runs: finish and more can
// only stamp a row whose id this browser was handed, and the row holds no
// person — only whether a session was present.

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SLUG_RE = /^[a-z0-9-]{3,80}$/;
const LANGS = new Set(["en", "ru", "ua", "pl", "ro"]);
const STEPS = new Set(["words", "phrases", "theory", "listen", "grammar", "practice", "test"]);
const REPORTS_PER_HOUR = 5;
/** A salted hash of the caller's address, only to rate-limit reports. */
function ipHash(req: Request): string {
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  return createHash("sha256").update(`course-report:${process.env.CRON_SECRET ?? ""}:${ip}`).digest("hex").slice(0, 32);
}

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

  if (b.action === "report") {
    const slug = typeof b.lesson === "string" && SLUG_RE.test(b.lesson) ? b.lesson : null;
    const message = typeof b.message === "string" ? b.message.trim().slice(0, 1000) : "";
    if (!slug || message.length < 3) return NextResponse.json({ ok: false }, { status: 400 });
    const step = typeof b.step === "string" && STEPS.has(b.step) ? b.step : null;
    const lang = typeof b.lang === "string" && LANGS.has(b.lang) ? b.lang : null;
    const hash = ipHash(req);
    const since = new Date(Date.now() - 3600_000).toISOString();
    const { count } = await admin.from("course_reports").select("id", { head: true, count: "exact" }).eq("ip_hash", hash).gte("created_at", since);
    if ((count ?? 0) >= REPORTS_PER_HOUR) return NextResponse.json({ ok: false, error: "RATE" }, { status: 429 });
    const { data: lesson } = await admin.from("course_lessons").select("title").eq("slug", slug).maybeSingle();
    if (!lesson) return NextResponse.json({ ok: false }, { status: 404 });
    let uid: string | null = null;
    const token = req.headers.get("authorization")?.replace(/^Bearer /, "");
    if (token) uid = (await admin.auth.getUser(token)).data.user?.id ?? null;
    const { error } = await admin.from("course_reports").insert({ lesson_slug: slug, step, lang, message, seafarer_id: uid, ip_hash: hash });
    if (error) return NextResponse.json({ ok: false }, { status: 500 });
    const title = (lesson.title as L5 | null)?.en ?? slug;
    await tgSendAdmins(
      `📝 <b>Ошибка в уроке курса</b>\n${esc(title)} · ${esc(step ?? "?")} · ${esc(lang ?? "?")}\n\n${esc(message)}`,
      { buttonText: "Открыть в админке", buttonUrl: "https://seajobs.pro/ru/admin/english-course#reports" },
    ).catch(() => 0);
    return NextResponse.json({ ok: true });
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
