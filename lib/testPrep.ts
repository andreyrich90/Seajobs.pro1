import { createHmac, timingSafeEqual } from "crypto";

// The test trainer (/test-prep): practice in the format of the Marlins
// English test and CES, with questions written for SeaJobs.pro — never the
// tests' own questions, which belong to their publishers.
//
// Answers stay on the server. A test is handed out as its questions without
// `correct`, plus a signed token that names those questions; the finished
// answers come back with the token and are graded here. Server only.

export { TOPICS, TOPIC_KEYS, topicByKey, PASS_PERCENT, type TestKind, type Topic } from "@/lib/testPrepTopics";
import { PASS_PERCENT, type TestKind } from "@/lib/testPrepTopics";

/** A free practice run, and a full test with a subscription. */
export const SAMPLE_SIZE = 10;
export const FULL_SIZE = 30;
/** How long a handed-out test may be answered. */
const TOKEN_TTL_MS = 3 * 60 * 60 * 1000;

/** What the browser receives: never the answer. */
export type PublicQuestion = {
  id: string;
  topic: string;
  question: string;
  options: string[];
  /** A listening question: the clip it is about (its audio is public). */
  clip?: { id: string; audio: string } | null;
};

export type QuestionRow = {
  id: string;
  test: TestKind;
  topic: string;
  question: string;
  options: string[];
  correct: number;
  explanation: string | null;
  clip_id?: string | null;
  explanation_i18n?: Record<string, string> | null;
};

/* ── The signed token ──────────────────────────────────────────────────── */

type TokenBody = { ids: string[]; test: TestKind; topic: string | null; rank?: string | null; full: boolean; uid: string | null; t: number;
  /** The test_runs row this test is measured in, when it could be written. */
  run?: string | null };

function secret(): string {
  const s = process.env.CRON_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!s) throw new Error("No secret to sign tests with");
  return `test-prep:${s}`;
}

const b64 = (s: string) => Buffer.from(s).toString("base64url");
const sign = (payload: string) => createHmac("sha256", secret()).update(payload).digest("base64url");

export function signTest(body: Omit<TokenBody, "t">): string {
  const payload = b64(JSON.stringify({ ...body, t: Date.now() }));
  return `${payload}.${sign(payload)}`;
}

/** The test a token names, or null when it is forged, malformed or older than three hours. */
export function readTest(token: string): TokenBody | null {
  const [payload, sig] = (token ?? "").split(".");
  if (!payload || !sig) return null;
  const want = Buffer.from(sign(payload));
  const got = Buffer.from(sig);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  try {
    const body = JSON.parse(Buffer.from(payload, "base64url").toString()) as TokenBody;
    if (!Array.isArray(body.ids) || typeof body.t !== "number") return null;
    if (Date.now() - body.t > TOKEN_TTL_MS) return null;
    return body;
  } catch {
    return null;
  }
}

/* ── Grading ───────────────────────────────────────────────────────────── */

export type Graded = {
  score: number;
  total: number;
  /** Per question, in the order handed out: right or wrong. */
  right: boolean[];
};

export function grade(rows: QuestionRow[], ids: string[], answers: (number | null)[]): Graded {
  const byId = new Map(rows.map((r) => [r.id, r]));
  const right = ids.map((id, i) => {
    const q = byId.get(id);
    return !!q && answers[i] === q.correct;
  });
  return { score: right.filter(Boolean).length, total: ids.length, right };
}

/** A practice mark, not an official pass mark: the tests' own scales are their publishers'. */
export function markOf(score: number, total: number): "excellent" | "good" | "fair" | "weak" {
  const p = total ? score / total : 0;
  if (p >= 0.85) return "excellent";
  if (p * 100 >= PASS_PERCENT) return "good";
  if (p >= 0.5) return "fair";
  return "weak";
}

/** Fisher–Yates, in place. */
export function shuffle<T>(a: T[]): T[] {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
