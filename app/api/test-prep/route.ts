import { NextResponse } from "next/server";
import { createHash } from "crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  FULL_SIZE, SAMPLE_SIZE, TOPICS, TOPIC_KEYS, grade, markOf, readTest, shuffle, signTest,
  type PublicQuestion, type QuestionRow, type TestKind,
} from "@/lib/testPrep";
import { RANK_KEYS } from "@/lib/testPrepTopics";
import { hasToolAccess } from "@/lib/subscriptionAccess";
import { esc, tgSendAdmins } from "@/lib/telegramBot";
import { explanationFor } from "@/lib/testPrepTranslate";
import { signShare } from "@/lib/testPrepShare";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// The test trainer's server side (lib/testPrep.ts). Answers never leave it
// before a test is finished.
//
//   GET ?topics=1                     — live questions per topic.
//   GET ?history=1                    — the caller's last attempts (signed in).
//   GET ?progress=1                   — a signed-in reader's share of right
//                                       answers per topic over recent attempts.
//   GET ?mistakes=1                   — a subscriber's "work on mistakes": up
//                                       to 30 questions whose latest answer in
//                                       their recent attempts was wrong.
//   GET ?test=&topic=&rank=&full=0|1  — a test: questions without answers and
//                                       a signed token. A sample (10) is open
//                                       to anyone; a full test (30) needs a
//                                       subscription.
//   POST {action:"subclick", run}     — the reader pressed "subscribe" after
//                                       this test (test_runs.sub_click_at).
//   POST {action:"report", questionId, message} — "report a mistake"
//                                       (test_reports), five an hour per address.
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

/** Listening clips that have audio: id → public URL. A clip without audio keeps its questions back. */
async function voicedClips(sb: Db): Promise<Map<string, string>> {
  const { data } = await sb.from("test_clips").select("id, audio_url").not("audio_url", "is", null).limit(1000);
  return new Map((data ?? []).map((c: { id: string; audio_url: string }) => [c.id, c.audio_url]));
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

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Where a test was started from (?from= on the page): vacancy, landing:ces-co, article… */
const cleanSource = (s: string | null) => (s && /^[a-z0-9:_-]{1,40}$/i.test(s) ? s.toLowerCase() : null);
const LOCALES = new Set(["en", "ru", "ua", "pl", "ro"]);
/** A salted hash of the caller's address, only to rate-limit reports. */
function ipHash(req: Request): string {
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  return createHash("sha256").update(`test-report:${process.env.CRON_SECRET ?? ""}:${ip}`).digest("hex").slice(0, 32);
}
const REPORTS_PER_HOUR = 5;
/** "Work on mistakes" looks this many attempts back. */
const MISTAKE_ATTEMPTS = 20;
/** Progress per topic looks this many attempts back. */
const PROGRESS_ATTEMPTS = 50;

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
    const clips = await voicedClips(sb);
    await Promise.all(TOPICS.map(async (t) => {
      if (t.listening && !clips.size) { counts[t.key] = 0; return; }
      let cq = sb.from("test_questions").select("id", { count: "exact", head: true }).eq("status", "live").eq("topic", t.key);
      if (rank && t.test === "ces") cq = cq.contains("ranks", [rank]);
      if (t.listening) cq = cq.in("clip_id", [...clips.keys()]);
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

  if (q.get("progress")) {
    const me = await caller(sb, req);
    if (!me) return NextResponse.json({ ok: true, topics: [] }, { headers: NO_STORE });
    const { data: attempts } = await sb
      .from("test_attempts")
      .select("question_ids, answers")
      .eq("seafarer_id", me.uid)
      .order("created_at", { ascending: false })
      .limit(PROGRESS_ATTEMPTS);
    // Each question counted once, by its latest answer.
    const latest = new Map<string, number>();
    for (const a of (attempts ?? []) as { question_ids: string[]; answers: number[] }[]) {
      a.question_ids.forEach((id, i) => { if (!latest.has(id)) latest.set(id, a.answers?.[i] ?? -1); });
    }
    if (!latest.size) return NextResponse.json({ ok: true, topics: [] }, { headers: NO_STORE });
    const ids = [...latest.keys()];
    const rows: { id: string; topic: string; correct: number }[] = [];
    for (let i = 0; i < ids.length; i += 300) {
      const { data } = await sb.from("test_questions").select("id, topic, correct").in("id", ids.slice(i, i + 300));
      rows.push(...((data ?? []) as typeof rows));
    }
    const by = new Map<string, { answered: number; right: number }>();
    for (const r of rows) {
      const t = by.get(r.topic) ?? { answered: 0, right: 0 };
      t.answered++;
      if (latest.get(r.id) === r.correct) t.right++;
      by.set(r.topic, t);
    }
    const topics = [...by].map(([topic, t]) => ({ topic, ...t, pct: Math.round((100 * t.right) / t.answered) }))
      .sort((a, b) => a.pct - b.pct);
    return NextResponse.json({ ok: true, topics }, { headers: NO_STORE });
  }

  if (q.get("mistakes")) {
    const me = await caller(sb, req);
    if (!me) return NextResponse.json({ ok: false, error: "SIGN_IN" }, { status: 401, headers: NO_STORE });
    if (!me.full) return NextResponse.json({ ok: false, error: "SUBSCRIPTION_REQUIRED" }, { status: 403, headers: NO_STORE });
    const { data: attempts } = await sb
      .from("test_attempts")
      .select("question_ids, answers")
      .eq("seafarer_id", me.uid)
      .order("created_at", { ascending: false })
      .limit(MISTAKE_ATTEMPTS);
    // The latest answer to each question: answered right later means learnt.
    const latest = new Map<string, number>();
    for (const a of (attempts ?? []) as { question_ids: string[]; answers: number[] }[]) {
      a.question_ids.forEach((id, i) => { if (!latest.has(id)) latest.set(id, a.answers?.[i] ?? -1); });
    }
    if (!latest.size) return NextResponse.json({ ok: false, error: "NO_MISTAKES" }, { status: 404, headers: NO_STORE });
    const { data: rows } = await sb
      .from("test_questions")
      .select("id, test, topic, question, options, correct, clip_id")
      .eq("status", "live")
      .in("id", [...latest.keys()]);
    const clips = await voicedClips(sb);
    type MRow = { id: string; test: TestKind; topic: string; question: string; options: string[]; correct: number; clip_id: string | null };
    const wrong = ((rows ?? []) as MRow[]).filter((r) => latest.get(r.id) !== r.correct && (!r.clip_id || clips.has(r.clip_id)));
    if (!wrong.length) return NextResponse.json({ ok: false, error: "NO_MISTAKES" }, { status: 404, headers: NO_STORE });
    const picked = shuffle(wrong).slice(0, FULL_SIZE).sort((a, b) => Number(!!a.clip_id) - Number(!!b.clip_id) || (a.clip_id ?? a.id).localeCompare(b.clip_id ?? b.id));
    const kind: TestKind = picked.filter((r) => r.test === "ces").length > picked.length / 2 ? "ces" : "marlins";
    const { data: run } = await sb.from("test_runs")
      .insert({ test: kind, full_test: true, signed_in: true, total: picked.length, locale: LOCALES.has(q.get("locale") ?? "") ? q.get("locale") : null, source: "mistakes" })
      .select("id").maybeSingle();
    const token = signTest({ ids: picked.map((r) => r.id), test: kind, topic: null, rank: null, full: true, uid: me.uid, run: run?.id ?? null });
    return NextResponse.json({
      ok: true, token, full: true, mistakes: true,
      questions: picked.map((r) => ({
        id: r.id, topic: r.topic, question: r.question, options: r.options,
        clip: r.clip_id ? { id: r.clip_id, audio: clips.get(r.clip_id)! } : null,
      })),
    }, { headers: NO_STORE });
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
    .select("id, topic, question, options, clip_id")
    .eq("status", "live")
    .in("topic", topics)
    .limit(5000);
  const forRank = test === "ces" ? rank : null;
  if (forRank) query = query.contains("ranks", [forRank]);
  const { data, error } = await query;
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500, headers: NO_STORE });

  const size = wantFull ? FULL_SIZE : SAMPLE_SIZE;
  // A listening question goes out only with its clip's audio, and the
  // questions of one clip stay together, so the clip is played once for them.
  const clips = await voicedClips(sb);
  type Row = { id: string; topic: string; question: string; options: string[]; clip_id: string | null };
  const groups = new Map<string, Row[]>();
  for (const r of (data ?? []) as Row[]) {
    if (r.clip_id && !clips.has(r.clip_id)) continue;
    const k = r.clip_id ?? r.id;
    (groups.get(k) ?? groups.set(k, []).get(k)!).push(r);
  }
  // Topics take turns (18 December 2026): drawing from all groups at once let
  // the 70 listening clips, two or three questions each, fill a mixed Marlins
  // sample — 9 of 11 questions on the day a reader reported it. A group that
  // would overshoot the size is skipped, so a clip never pushes a test past it.
  const byTopic = new Map<string, Row[][]>();
  for (const g of groups.values()) {
    const t = g[0].topic;
    (byTopic.get(t) ?? byTopic.set(t, []).get(t)!).push(g);
  }
  const queues = shuffle([...byTopic.values()]).map((gs) => shuffle(gs));
  const chosen: Row[][] = [];
  let count = 0;
  while (count < size && queues.some((qq) => qq.length)) {
    for (const qq of queues) {
      if (count >= size) break;
      while (qq.length) {
        const g = qq.shift()!;
        if (count + g.length <= size || count === 0) { chosen.push(g); count += g.length; break; }
      }
    }
  }
  // Like the real test, the listening comes as its own part, after the rest:
  // a question without a recording no longer sits between two clips.
  chosen.sort((a, b) => Number(!!a[0].clip_id) - Number(!!b[0].clip_id));
  const picked: PublicQuestion[] = chosen.flat().map((r) => ({
    id: r.id, topic: r.topic, question: r.question, options: r.options,
    clip: r.clip_id ? { id: r.clip_id, audio: clips.get(r.clip_id)! } : null,
  }));
  if (!picked.length) return NextResponse.json({ ok: false, error: "EMPTY" }, { status: 404, headers: NO_STORE });

  // Measured for everyone, signed in or not; a failed write never stops the test.
  const locale = q.get("locale");
  const { data: run } = await sb
    .from("test_runs")
    .insert({
      test, topic, rank: forRank, full_test: wantFull, signed_in: !!me, total: picked.length,
      locale: locale && LOCALES.has(locale) ? locale : null, source: cleanSource(q.get("from")),
    })
    .select("id")
    .maybeSingle();
  const token = signTest({ ids: picked.map((p) => p.id), test, topic, rank: forRank, full: wantFull, uid: me?.uid ?? null, run: run?.id ?? null });
  return NextResponse.json(
    {
      ok: true,
      token,
      full: wantFull,
      questions: picked,
    },
    { headers: NO_STORE },
  );
}

export async function POST(req: Request) {
  const sb = db();
  if (!sb) return NextResponse.json({ ok: false, error: "Server not configured" }, { status: 503, headers: NO_STORE });
  const body = (await req.json().catch(() => null)) as
    { token?: string; answers?: unknown[]; action?: string; run?: string; questionId?: string; message?: string; locale?: string } | null;

  // "Subscribe" pressed after a test: once per run. Like the pay-click beacon,
  // it can only stamp a time on a row whose id the caller was handed.
  if (body?.action === "subclick") {
    if (typeof body.run === "string" && UUID_RE.test(body.run)) {
      await sb.from("test_runs").update({ sub_click_at: new Date().toISOString() }).eq("id", body.run).is("sub_click_at", null);
    }
    return NextResponse.json({ ok: true }, { headers: NO_STORE });
  }

  if (body?.action === "report") {
    const qid = typeof body.questionId === "string" && UUID_RE.test(body.questionId) ? body.questionId : null;
    const message = typeof body.message === "string" ? body.message.trim().slice(0, 1000) : "";
    if (!qid || message.length < 3) return NextResponse.json({ ok: false, error: "Bad input" }, { status: 400, headers: NO_STORE });
    const hash = ipHash(req);
    const since = new Date(Date.now() - 3600_000).toISOString();
    const { count } = await sb.from("test_reports").select("id", { head: true, count: "exact" }).eq("ip_hash", hash).gte("created_at", since);
    if ((count ?? 0) >= REPORTS_PER_HOUR) return NextResponse.json({ ok: false, error: "RATE" }, { status: 429, headers: NO_STORE });
    const { data: qrow } = await sb.from("test_questions").select("id, topic, question").eq("id", qid).maybeSingle();
    if (!qrow) return NextResponse.json({ ok: false, error: "Bad input" }, { status: 400, headers: NO_STORE });
    const me = await caller(sb, req);
    const { error: e } = await sb.from("test_reports").insert({ question_id: qid, seafarer_id: me?.uid ?? null, message, ip_hash: hash });
    if (e) return NextResponse.json({ ok: false, error: e.message }, { status: 500, headers: NO_STORE });
    await tgSendAdmins(
      `📝 <b>Ошибка в вопросе тренажёра</b> (${esc(qrow.topic)})\n\n<i>${esc(qrow.question.slice(0, 300))}</i>\n\n${esc(message)}`,
      { buttonText: "Открыть в админке", buttonUrl: "https://seajobs.pro/ru/admin/test-prep#reports" },
    ).catch(() => 0);
    return NextResponse.json({ ok: true }, { headers: NO_STORE });
  }

  const test = readTest(body?.token ?? "");
  if (!test) return NextResponse.json({ ok: false, error: "EXPIRED" }, { status: 400, headers: NO_STORE });

  const answers = test.ids.map((_, i) => {
    const a = body?.answers?.[i];
    return typeof a === "number" && Number.isInteger(a) && a >= 0 && a <= 3 ? a : null;
  });

  const { data, error } = await sb
    .from("test_questions")
    .select("id, test, topic, question, options, correct, explanation, explanation_i18n, clip_id")
    .in("id", test.ids);
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500, headers: NO_STORE });
  const rows = (data ?? []) as QuestionRow[];
  const graded = grade(rows, test.ids, answers);

  if (test.run) {
    await sb.from("test_runs")
      .update({ score: graded.score, total: graded.total, finished_at: new Date().toISOString() })
      .eq("id", test.run).is("finished_at", null);
  }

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
  // A listening question's review carries what was said.
  const transcripts = new Map<string, string>();
  const clipIds = [...new Set(rows.map((r) => r.clip_id).filter((x): x is string => !!x))];
  if (reveal && clipIds.length) {
    const { data: cl } = await sb.from("test_clips").select("id, transcript").in("id", clipIds);
    for (const c of (cl ?? []) as { id: string; transcript: string }[]) transcripts.set(c.id, c.transcript);
  }
  return NextResponse.json(
    {
      ok: true,
      run: test.run ?? null,
      // A signed link to this score, for "share" (lib/testPrepShare.ts).
      share: graded.total ? signShare({ pct: (100 * graded.score) / graded.total, test: test.test, rank: test.rank ?? null }) : null,
      score: graded.score,
      total: graded.total,
      mark: markOf(graded.score, graded.total),
      right: graded.right,
      reveal,
      review: reveal
        ? test.ids.map((id) => {
            const r = byId.get(id);
            return r
              ? { correct: r.correct, explanation: explanationFor(r, body?.locale), transcript: r.clip_id ? transcripts.get(r.clip_id) ?? null : null }
              : null;
          })
        : null,
    },
    { headers: NO_STORE },
  );
}
