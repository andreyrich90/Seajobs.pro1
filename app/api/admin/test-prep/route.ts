import { NextResponse } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { TOPICS, TOPIC_KEYS } from "@/lib/testPrep";
import { RANKS, RANK_KEYS } from "@/lib/testPrepTopics";
import { MAX_BATCH, generateQuestions } from "@/lib/testPrepGen";
import { castVoices, elevenKey, listVoices, voiceDialogue, type ClipLine } from "@/lib/elevenlabs";
import { randomUUID } from "crypto";

export const runtime = "nodejs";
// Generating a batch runs Claude; the client gives up at 240 s.
export const maxDuration = 300;

// The test trainer's question bank, from /admin/test-prep.
//
//   GET ?topic=&status=                       — counts per topic and status,
//                                               and the questions of one topic.
//   POST {action:"generate", topic, count, rank?} — new drafts written by Claude,
//                                               for one CES rank when given.
//   POST {action:"status", ids, status}        — publish ("live"), take out
//                                               ("off") or back to "draft".
//   POST {action:"delete", ids}                — delete for good.
//   POST {action:"voice", clipId?, redo?}      — voice listening clips with
//                                               ElevenLabs (ELEVENLABS_API_KEY):
//                                               the next unvoiced ones, a few a
//                                               press, or one clip again.
//   POST {action:"voices"}                     — the voices in the ElevenLabs
//                                               account, by accent and gender.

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
const STATUSES = ["draft", "live", "off"] as const;

export async function GET(req: Request) {
  const db = await adminDb(req);
  if (db instanceof NextResponse) return db;
  const q = new URL(req.url).searchParams;

  const counts: Record<string, Record<string, number>> = {};
  const { error: probe } = await db.from("test_questions").select("id", { head: true, count: "exact" }).limit(1);
  if (probe) return NextResponse.json({ ok: false, error: probe.message, unavailable: true });
  await Promise.all(TOPICS.flatMap((t) => STATUSES.map(async (s) => {
    const { count } = await db.from("test_questions").select("id", { head: true, count: "exact" }).eq("topic", t.key).eq("status", s);
    (counts[t.key] ??= {})[s] = count ?? 0;
  })));

  const topic = q.get("topic");
  const status = q.get("status");
  let questions: unknown[] = [];
  if (topic && TOPIC_KEYS.has(topic)) {
    let query = db
      .from("test_questions")
      .select("id, topic, level, question, options, correct, explanation, status, ranks, created_at")
      .eq("topic", topic)
      .order("created_at", { ascending: false })
      .limit(500);
    if (status && (STATUSES as readonly string[]).includes(status)) query = query.eq("status", status);
    const { data, error } = await query;
    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    questions = data ?? [];
  }

  const { count: attempts } = await db.from("test_attempts").select("id", { head: true, count: "exact" });
  // The listening clips: each with its questions' count and whether it has audio.
  const { data: clipRows } = await db
    .from("test_clips")
    .select("id, title, transcript, audio_url, voiced_at, voice_error, test_questions(count)")
    .order("created_at")
    .limit(500);
  const clips = (clipRows ?? []).map((c: any) => ({
    id: c.id, title: c.title, transcript: c.transcript, audio: c.audio_url, voicedAt: c.voiced_at,
    error: c.voice_error, questions: c.test_questions?.[0]?.count ?? 0,
  }));
  return NextResponse.json({
    ok: true,
    counts,
    topics: TOPICS.map((t) => ({ key: t.key, test: t.test, label: t.label.ru, listening: !!t.listening })),
    questions,
    attempts: attempts ?? 0,
    maxBatch: MAX_BATCH,
    ranks: RANKS.map((r) => ({ key: r.key, label: r.label.ru })),
    clips,
    eleven: !!elevenKey(),
  });
}

export async function POST(req: Request) {
  const db = await adminDb(req);
  if (db instanceof NextResponse) return db;
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const ids = Array.isArray(b?.ids)
    ? (b!.ids as unknown[]).filter((x): x is string => typeof x === "string" && UUID_RE.test(x)).slice(0, 500)
    : [];

  if (b?.action === "generate") {
    const topic = typeof b.topic === "string" ? b.topic : "";
    if (!TOPIC_KEYS.has(topic) || TOPICS.find((t) => t.key === topic)?.listening) {
      return NextResponse.json({ ok: false, error: "TOPIC" }, { status: 400 });
    }
    const count = typeof b.count === "number" ? b.count : 10;
    const rank = typeof b.rank === "string" && RANK_KEYS.has(b.rank) ? b.rank : null;
    try {
      const r = await generateQuestions(db, topic, count, rank);
      return NextResponse.json({ ok: true, ...r });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "generation failed";
      console.error("[test-prep] generate", topic, msg);
      return NextResponse.json({ ok: false, error: msg }, { status: 502 });
    }
  }

  if (b?.action === "status") {
    const status = b.status as string;
    if (!ids.length || !(STATUSES as readonly string[]).includes(status)) {
      return NextResponse.json({ ok: false, error: "Bad input" }, { status: 400 });
    }
    const { data, error } = await db.from("test_questions").update({ status }).in("id", ids).select("id");
    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true, updated: data?.length ?? 0 });
  }

  if (b?.action === "delete") {
    if (!ids.length) return NextResponse.json({ ok: false, error: "Bad input" }, { status: 400 });
    const { data, error } = await db.from("test_questions").delete().in("id", ids).select("id");
    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true, deleted: data?.length ?? 0 });
  }

  if (b?.action === "voices") {
    if (!elevenKey()) return NextResponse.json({ ok: false, error: "NO_KEY" }, { status: 400 });
    try {
      const voices = await listVoices();
      return NextResponse.json({ ok: true, voices });
    } catch (e) {
      return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : "failed" }, { status: 502 });
    }
  }

  if (b?.action === "voice") {
    if (!elevenKey()) return NextResponse.json({ ok: false, error: "NO_KEY" }, { status: 400 });
    const one = typeof b.clipId === "string" && UUID_RE.test(b.clipId) ? b.clipId : null;
    let q = db.from("test_clips").select("id, script, audio_path").order("created_at");
    q = one ? q.eq("id", one) : q.is("audio_url", null).limit(VOICE_PER_PRESS);
    const { data: todo, error } = await q;
    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    if (!todo?.length) return NextResponse.json({ ok: true, voiced: 0, failed: 0, left: 0 });

    let voices;
    try { voices = await listVoices(); } catch (e) {
      return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : "voices failed" }, { status: 502 });
    }
    const started = Date.now();
    let voiced = 0, failed = 0;
    const errors: string[] = [];
    for (const c of todo as { id: string; script: ClipLine[]; audio_path: string | null }[]) {
      if (Date.now() - started > VOICE_BUDGET_MS) break;
      try {
        const lines = (Array.isArray(c.script) ? c.script : []).filter((l) => l && typeof l.text === "string" && l.text.trim());
        if (!lines.length) throw new Error("empty script");
        const mp3 = await voiceDialogue(lines, castVoices(lines, voices));
        // A fresh random name each time, so a cached old take is never served.
        const path = `${randomUUID()}.mp3`;
        const up = await db.storage.from(AUDIO_BUCKET).upload(path, mp3, { contentType: "audio/mpeg", upsert: false });
        if (up.error) throw new Error(`storage: ${up.error.message}`);
        const url = db.storage.from(AUDIO_BUCKET).getPublicUrl(path).data.publicUrl;
        await db.from("test_clips").update({ audio_url: url, audio_path: path, voiced_at: new Date().toISOString(), voice_error: null }).eq("id", c.id);
        if (c.audio_path) await db.storage.from(AUDIO_BUCKET).remove([c.audio_path]);
        voiced++;
      } catch (e) {
        const msg = e instanceof Error ? e.message : "failed";
        failed++;
        errors.push(msg);
        await db.from("test_clips").update({ voice_error: msg.slice(0, 500) }).eq("id", c.id);
        console.error("[test-prep] voice", c.id, msg);
        // A key or plan problem stops the run instead of failing every clip.
        if (/ElevenLabs (401|402|403|429)/.test(msg)) break;
      }
    }
    const { count: left } = await db.from("test_clips").select("id", { head: true, count: "exact" }).is("audio_url", null);
    return NextResponse.json({ ok: true, voiced, failed, left: left ?? 0, errors: errors.slice(0, 3) });
  }

  return NextResponse.json({ ok: false, error: "Unknown action" }, { status: 400 });
}

/** Public bucket for the listening audio (20261213000000_test_prep_listening.sql). */
const AUDIO_BUCKET = "test-audio";
/** Clips voiced per press; each takes ElevenLabs some seconds. */
const VOICE_PER_PRESS = 12;
/** Stop starting new clips after this, well inside maxDuration. */
const VOICE_BUDGET_MS = 200_000;
