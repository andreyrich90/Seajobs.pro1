import type { SupabaseClient } from "@supabase/supabase-js";
import { SITE, botLang, channelId, tgApi, type TgLang } from "@/lib/telegramBot";
import { TOPICS } from "@/lib/testPrepTopics";

// "Question of the day" (13 December 2026, the owner's plan): once a day the
// public vacancy channel gets one practice question as a Telegram quiz poll —
// readers answer in the channel, Telegram shows the right answer and the
// explanation — with a button to the free test (?from=telegram, counted in
// test_runs). Marlins and CES alternate by day; a question is posted once
// (test_questions.qotd_at). Server only; best-effort like every Telegram path.

/* eslint-disable @typescript-eslint/no-explicit-any */
type Db = SupabaseClient<any, any, any>;

// Telegram's limits for a quiz poll.
const MAX_QUESTION = 300;
const MAX_OPTION = 100;
const MAX_EXPLANATION = 200;

const COPY: Record<TgLang, { head: string; btn: string }> = {
  en: { head: "Question of the day", btn: "Take the free test" },
  ru: { head: "Вопрос дня", btn: "Пройти бесплатный тест" },
  ua: { head: "Питання дня", btn: "Пройти безкоштовний тест" },
  pl: { head: "Pytanie dnia", btn: "Zrób darmowy test" },
  ro: { head: "Întrebarea zilei", btn: "Fă testul gratuit" },
};

type Row = { id: string; test: "marlins" | "ces"; topic: string; question: string; options: string[]; correct: number; explanation: string | null };

/** Post today's question to the channel. Returns what was posted, or why nothing was. */
export async function postQuestionOfDay(db: Db, opts: { test?: "marlins" | "ces" } = {}): Promise<{ ok: boolean; id?: string; error?: string }> {
  const chat = channelId();
  if (!chat) return { ok: false, error: "TELEGRAM_CHANNEL_ID not set" };
  const test = opts.test ?? (Math.floor(Date.now() / 86400_000) % 2 === 0 ? "marlins" : "ces");

  // Today's test first, then the other; a question never posted first, and
  // once everything has been posted, the ones posted longest ago.
  const { data, error } = await db
    .from("test_questions")
    .select("id, test, topic, question, options, correct, explanation, qotd_at")
    .eq("status", "live")
    .is("clip_id", null)
    .in("level", ["easy", "medium"])
    .limit(2000);
  if (error) return { ok: false, error: error.message };
  const fits = ((data ?? []) as (Row & { qotd_at: string | null })[]).filter(
    (r) => r.question.length <= MAX_QUESTION - 40 && r.options.every((o) => o.length <= MAX_OPTION) && r.topic !== "marlins_reading",
  );
  const pool = (t: string) => fits.filter((r) => r.test === t);
  const fresh = (rows: typeof fits) => rows.filter((r) => !r.qotd_at);
  const other = test === "marlins" ? "ces" : "marlins";
  let candidates = fresh(pool(test));
  if (!candidates.length) candidates = fresh(pool(other));
  if (!candidates.length) candidates = [...fits].sort((a, b) => (a.qotd_at ?? "").localeCompare(b.qotd_at ?? "")).slice(0, 30);
  if (!candidates.length) return { ok: false, error: "No question to post" };
  const q = candidates[Math.floor(Math.random() * candidates.length)];

  const lang = botLang();
  const c = COPY[lang] ?? COPY.en;
  const topic = TOPICS.find((t) => t.key === q.topic);
  const label = `${q.test === "marlins" ? "Marlins" : "CES"}${topic ? ` · ${topic.label[lang] ?? topic.label.en}` : ""}`;
  const head = `❓ ${c.head} — ${label}\n\n`;
  const question = (head + q.question).length <= MAX_QUESTION ? head + q.question : q.question.slice(0, MAX_QUESTION);
  const explanation = q.explanation
    ? q.explanation.length <= MAX_EXPLANATION ? q.explanation : `${q.explanation.slice(0, MAX_EXPLANATION - 1)}…`
    : undefined;
  const prefix = lang === "en" ? "" : `/${lang}`;
  const url = `${SITE}${prefix}/test-prep/${q.test === "marlins" ? "marlins" : "ces"}?from=telegram`;

  const res = await tgApi("sendPoll", {
    chat_id: chat,
    question,
    options: q.options.map((text) => ({ text })),
    type: "quiz",
    is_anonymous: true,
    // Bot API 9.6 renamed the field; the old one is sent too for older servers.
    correct_option_ids: [q.correct],
    correct_option_id: q.correct,
    ...(explanation ? { explanation } : {}),
    reply_markup: { inline_keyboard: [[{ text: `✅ ${c.btn}`, url }]] },
  });
  if (!res.ok) return { ok: false, error: res.error };
  await db.from("test_questions").update({ qotd_at: new Date().toISOString() }).eq("id", q.id);
  return { ok: true, id: q.id };
}
