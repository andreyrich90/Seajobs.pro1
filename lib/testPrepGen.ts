import Anthropic from "@anthropic-ai/sdk";
import type { SupabaseClient } from "@supabase/supabase-js";
import { shuffle, topicByKey } from "@/lib/testPrep";
import { RANKS, TOPIC_RANKS } from "@/lib/testPrepTopics";

// Writes practice questions for the test trainer (lib/testPrep.ts) with
// Claude, as drafts an admin publishes from /admin/test-prep. Server only.

/* eslint-disable @typescript-eslint/no-explicit-any */
type Db = SupabaseClient<any, any, any>;

const MODEL = "claude-opus-5-5";
export const MAX_BATCH = 20;

const SCHEMA = {
  type: "object",
  properties: {
    questions: {
      type: "array",
      items: {
        type: "object",
        properties: {
          question: { type: "string" },
          options: { type: "array", items: { type: "string" } },
          correct: { type: "integer" },
          explanation: { type: "string" },
          level: { type: "string", enum: ["easy", "medium", "hard"] },
        },
        required: ["question", "options", "correct", "explanation", "level"],
        additionalProperties: false,
      },
    },
  },
  required: ["questions"],
  additionalProperties: false,
} as const;

function systemPrompt(test: "marlins" | "ces"): string {
  return [
    "You write practice questions for seafarers preparing for " +
      (test === "marlins"
        ? "the Marlins English test (maritime English)."
        : "CES (Crew Evaluation System) style knowledge tests for officers and ratings."),
    "Write original questions of your own. Never reproduce questions from the real Marlins or CES tests or any other copyrighted test bank.",
    "Every question has exactly four answer options and exactly one correct option; the other three are plausible but clearly wrong to someone who knows the subject.",
    "Facts must follow the current international rules (SOLAS, MARPOL, COLREG, STCW, ISM, ISPS, MLC 2006, IMO SMCP). Do not write a question whose answer is disputed, depends on a particular company's procedure, or on a flag state's local rule.",
    "Write in clear international English, as the real tests do. Keep options short and parallel in form; do not use 'all of the above' or 'none of the above'.",
    "The explanation says in one to three sentences why the correct option is right, naming the rule or convention where there is one.",
    "\"correct\" is the zero-based index (0 to 3) of the right option.",
    "Mix the levels: about a third easy, half medium, the rest hard.",
  ].join("\n");
}

export type GenResult = { stored: number; dropped: number };

/**
 * Asks for `count` new questions on one topic and stores them as drafts.
 * With `rankKey` (a CES rank), the questions are written for that rank and
 * tagged with it; without, they are tagged with the topic's usual ranks.
 * Throws on an API error.
 */
export async function generateQuestions(db: Db, topicKey: string, count: number, rankKey?: string | null): Promise<GenResult> {
  const topic = topicByKey(topicKey);
  if (!topic) throw new Error("Unknown topic");
  const rank = topic.test === "ces" && rankKey ? RANKS.find((r) => r.key === rankKey) ?? null : null;
  const ranks = topic.test === "ces" ? (rank ? [rank.key] : TOPIC_RANKS[topic.key] ?? []) : [];
  if (!process.env.ANTHROPIC_API_KEY) throw new Error("ANTHROPIC_API_KEY is not set");
  const n = Math.max(1, Math.min(MAX_BATCH, Math.floor(count)));

  // What the bank already has on this topic, so the batch does not repeat it.
  const { data: existing } = await db
    .from("test_questions")
    .select("question")
    .eq("topic", topicKey)
    .neq("status", "off")
    .order("created_at", { ascending: false })
    .limit(80);
  const avoid = (existing ?? []).map((r: { question: string }) => `- ${r.question.slice(0, 140)}`).join("\n");

  const client = new Anthropic({ timeout: 240_000, maxRetries: 1 });
  const response = await client.beta.messages.create({
    model: MODEL,
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    // On a safety decline the API re-runs the request on a fallback model.
    fallbacks: "default",
    output_config: {
      effort: "medium",
      format: { type: "json_schema", schema: SCHEMA as unknown as Record<string, unknown> },
    },
    system: systemPrompt(topic.test),
    messages: [
      {
        role: "user",
        content:
          `Write ${n} new questions on this topic.\n\nTopic: ${topic.label.en}\nWhat to cover: ${topic.brief}` +
          (rank ? `\nWrite them for a ${rank.label.en}: what this rank must know on board and is asked at a crewing assessment, at the right depth for the rank.` : "") +
          (avoid ? `\n\nThe bank already has these questions; do not repeat or closely rephrase them:\n${avoid}` : ""),
      },
    ],
  });
  if (response.stop_reason === "refusal") throw new Error("refused");

  const text = response.content.map((b) => (b.type === "text" ? b.text : "")).join("");
  let parsed: { questions?: unknown[] } = {};
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("The model did not return JSON");
  }

  const rows: Record<string, unknown>[] = [];
  let dropped = 0;
  for (const raw of parsed.questions ?? []) {
    const q = raw as { question?: unknown; options?: unknown; correct?: unknown; explanation?: unknown; level?: unknown };
    const question = typeof q.question === "string" ? q.question.trim() : "";
    const options = Array.isArray(q.options) ? q.options.map((o) => String(o ?? "").trim()) : [];
    const correct = typeof q.correct === "number" ? q.correct : -1;
    if (!question || options.length !== 4 || options.some((o) => !o) || new Set(options).size !== 4 || correct < 0 || correct > 3) {
      dropped++;
      continue;
    }
    // Models favour the first option for the right answer; shuffle so the
    // position says nothing.
    const order = shuffle([0, 1, 2, 3]);
    rows.push({
      test: topic.test,
      topic: topic.key,
      level: ["easy", "medium", "hard"].includes(String(q.level)) ? q.level : "medium",
      question: question.slice(0, 2000),
      options: order.map((i) => options[i].slice(0, 300)),
      correct: order.indexOf(correct),
      explanation: typeof q.explanation === "string" ? q.explanation.trim().slice(0, 1000) : null,
      status: "draft",
      ranks,
    });
  }

  if (rows.length) {
    const { error } = await db.from("test_questions").insert(rows);
    if (error) throw new Error(error.message);
  }
  return { stored: rows.length, dropped };
}
