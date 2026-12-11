import { NextResponse } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  FULL_SIZE, SAMPLE_SIZE, TOPICS, TOPIC_KEYS, grade, markOf, readTest, shuffle, signTest,
  type PublicQuestion, type QuestionRow, type TestKind,
} from "@/lib/testPrep";
import { RANK_KEYS } from "@/lib/testPrepTopics";
import { hasToolAccess } from "@/lib/subscriptionAccess";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// The test trainer's server side (lib/testPrep.ts). Answers never leave it
// before a test is finished.
//
//   GET ?topics=1                     — live questions per topic.
//   GET ?history=1                    — the caller's last attempts (signed in).
//   GET ?test=&topic=&rank=&full=0|1  — a test: questions without answers and
//                                       a signed token. A sample (10) is open
//                                       to anyone; a full test (30) needs a
//                                       subscription.
//   POST {token, answers}             — the score; for a subscriber (or an
//                                       admin) every correct answer and its
//                                       explanation too. A signed-in caller's
//                                       attempt is saved.

/* eslint-disable @typescript-eslint/no-explicit-any */
type Db = SupabaseClient<any, any, any>;
const NO_STORE = { "Cache-Control": "no-store" };

function db(): Db | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
}

/** The signed-in caller, if any: id, and whether the full tests and the answers are theirs. */
async function caller(sb: Db, req: Request): Promise<{ uid: string; full: boolean } | null> {
  const token = req.headers.get("authorization")?.replace(/^Bearer /, "");
  if (!token) return null;
  const { data: { user } } = await sb.auth.getUser(token);
  if (!user) return null;
  const { data: p } = await sb.from("profiles").select("is_admin, is_blocked").eq("id", user.id).maybeSingle();
  if (p?.is_blocked) return null;
  const full = !!p?.is_admin || (await hasToolAccess(sb, user.id));
  return { uid: user.id, full };
}

export async function GET(req: Request) {
  const sb = db();
  if (!sb) return NextResponse.json({ ok: false, error: "Server not configured" }, { status: 503, headers: NO_STORE });
  const q = new URL(req.url).searchParams;
  // A CES test can be for one rank: only the questions that rank is asked
  // (test_questions.ranks). Marlins is the same for everyone.
  const rankParam = q.get("rank");
  const rank = rankParam && RANK_KEYS.has(rankParam) ? rankParam : null;

  if (q.get("topics")) {
    // A count per topic: one read of every row would stop at 1000.
    const counts: Record<string, number> = {};
    await Promise.all(TOPICS.map(async (t) => {
      let cq = sb.from("test_questions").select("id", { count: "exact", head: true }).eq("status", "live").eq("topic", t.key);
      if (rank && t.test === "ces") cq = cq.contains("ranks", [rank]);
      const { count } = await cq;
      counts[t.key] = count ?? 0;
    }));
    const me = await caller(sb, req);
    return NextResponse.json({ ok: true, counts, full: !!me?.full, signedIn: !!me }, { headers: NO_STORE });
  }

  if (q.get("history")) {
    const me = await caller(sb, req);
    if (!me) return NextResponse.json({ ok: true, attempts: [] }, { headers: NO_STORE });
    const { data } = await sb
      .from("test_attempts")
      .select("id, test, topic, rank, full_test, score, total, created_at")
      .eq("seafarer_id", me.uid)
      .order("created_at", { ascending: false })
      .limit(10);
    return NextResponse.json({ ok: true, attempts: data ?? [] }, { headers: NO_STORE });
  }

  const test = q.get("test") as TestKind;
  if (test !== "marlins" && test !== "ces") {
    return NextResponse.json({ ok: false, error: "Bad input" }, { status: 400, headers: NO_STORE });
  }
  const topicParam = q.get("topic");
  const topic = topicParam && TOPIC_KEYS.has(topicParam) ? topicParam : null;
  const wantFull = q.get("full") === "1";

  const me = await caller(sb, req);
  if (wantFull && !me) return NextResponse.json({ ok: false, error: "SIGN_IN" }, { status: 401, headers: NO_STORE });
  if (wantFull && !me!.full) return NextResponse.json({ ok: false, error: "SUBSCRIPTION_REQUIRED" }, { status: 403, headers: NO_STORE });

  const topics = topic ? [topic] : TOPICS.filter((t) => t.test === test).map((t) => t.key);
  let query = sb
    .from("test_questions")
    .select("id, topic, question, options")
    .eq("status", "live")
    .in("topic", topics)
    .limit(5000);
  const forRank = test === "ces" ? rank : null;
  if (forRank) query = query.contains("ranks", [forRank]);
  const { data, error } = await query;
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500, headers: NO_STORE });

  const size = wantFull ? FULL_SIZE : SAMPLE_SIZE;
  const picked = shuffle([...(data ?? [])]).slice(0, size) as PublicQuestion[];
  if (!picked.length) return NextResponse.json({ ok: false, error: "EMPTY" }, { status: 404, headers: NO_STORE });

  const token = signTest({ ids: picked.map((p) => p.id), test, topic, rank: forRank, full: wantFull, uid: me?.uid ?? null });
  return NextResponse.json(
    {
      ok: true,
      token,
      full: wantFull,
      questions: picked.map((p) => ({ id: p.id, topic: p.topic, question: p.question, options: p.options })),
    },
    { headers: NO_STORE },
  );
}

export async function POST(req: Request) {
  const sb = db();
  if (!sb) return NextResponse.json({ ok: false, error: "Server not configured" }, { status: 503, headers: NO_STORE });
  const body = (await req.json().catch(() => null)) as { token?: string; answers?: unknown[] } | null;
  const test = readTest(body?.token ?? "");
  if (!test) return NextResponse.json({ ok: false, error: "EXPIRED" }, { status: 400, headers: NO_STORE });

  const answers = test.ids.map((_, i) => {
    const a = body?.answers?.[i];
    return typeof a === "number" && Number.isInteger(a) && a >= 0 && a <= 3 ? a : null;
  });

  const { data, error } = await sb
    .from("test_questions")
    .select("id, test, topic, question, options, correct, explanation")
    .in("id", test.ids);
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500, headers: NO_STORE });
  const rows = (data ?? []) as QuestionRow[];
  const graded = grade(rows, test.ids, answers);

  const me = await caller(sb, req);
  // A token handed to one account is graded only for that account; a
  // sample started signed out is saved for nobody.
  const owner = me && (test.uid === null || test.uid === me.uid) ? me : null;
  if (owner) {
    await sb.from("test_attempts").insert({
      seafarer_id: owner.uid,
      test: test.test,
      topic: test.topic,
      rank: test.rank ?? null,
      full_test: test.full,
      question_ids: test.ids,
      answers: answers.map((a) => (a === null ? -1 : a)),
      score: graded.score,
      total: graded.total,
    }).then(({ error: e }) => { if (e) console.error("[test-prep] attempt", e.message); });
  }

  // The right answers and why: with a subscription. Everyone sees which
  // questions they got right.
  const reveal = !!owner?.full;
  const byId = new Map(rows.map((r) => [r.id, r]));
  return NextResponse.json(
    {
      ok: true,
      score: graded.score,
      total: graded.total,
      mark: markOf(graded.score, graded.total),
      right: graded.right,
      reveal,
      review: reveal
        ? test.ids.map((id) => {
            const r = byId.get(id);
            return r ? { correct: r.correct, explanation: r.explanation } : null;
          })
        : null,
    },
    { headers: NO_STORE },
  );
}
