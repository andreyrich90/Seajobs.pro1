import { NextResponse } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { TOPICS, TOPIC_KEYS } from "@/lib/testPrep";
import { RANKS, RANK_KEYS } from "@/lib/testPrepTopics";
import { MAX_BATCH, generateQuestions } from "@/lib/testPrepGen";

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
  return NextResponse.json({
    ok: true,
    counts,
    topics: TOPICS.map((t) => ({ key: t.key, test: t.test, label: t.label.ru })),
    questions,
    attempts: attempts ?? 0,
    maxBatch: MAX_BATCH,
    ranks: RANKS.map((r) => ({ key: r.key, label: r.label.ru })),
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
    if (!TOPIC_KEYS.has(topic)) return NextResponse.json({ ok: false, error: "TOPIC" }, { status: 400 });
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

  return NextResponse.json({ ok: false, error: "Unknown action" }, { status: 400 });
}
