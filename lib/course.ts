import type { Lang } from "@/lib/langs";
import type { ClipLine } from "@/lib/elevenlabs";

// The maritime English course (/english-courses-for-seafarers). A lesson is a course_lessons
// row whose `content` is LessonContent: English for everything the seafarer
// practises, the reader's language for meanings, the rule and explanations.
// The page picks one language on the server (localizeLesson) so a lesson
// carries one translation, not five.
//
// Audio is made from /admin/english-course (lib/courseVoice.ts) and stored as
// key -> URL in course_lessons.audio. The keys come from audioItems(), which is
// the one place that says what a lesson needs voiced.

/** English is always there; the other languages fall back to it. */
export type L5 = { en: string } & Partial<Record<Exclude<Lang, "en">, string>>;

export type CourseWord = {
  /** the word or phrase as written ("muster station") */
  w: string;
  /** IPA, British */
  ipa: string;
  /** a rough reading in Cyrillic, shown on the ru and ua pages only */
  cyr?: string;
  /** the meaning: en is an English gloss, the rest translations */
  tr: L5;
  /** an example sentence, voiced too */
  ex: string;
  /** the example in the reader's language (no "en": the sentence is English) */
  exTr?: Partial<L5>;
  /** single tokens that open this word when clicked in any English text */
  forms?: string[];
};

export type CourseChoice = { q: string; options: string[]; correct: number; why?: L5 };

export type CourseExercise =
  | { type: "listen"; say: string; options: string[]; correct: number; prompt?: L5; why?: L5 }
  | { type: "gap"; q: string; options: string[]; correct: number; why?: L5 }
  | { type: "order"; words: string[]; answer: string; hint?: L5 }
  /** pair each English word with its meaning */
  | { type: "match"; pairs: { en: string; tr: L5 }[] }
  /** a sentence in the reader's language (q.en: an English description); choose the English */
  | { type: "pick"; q: L5; options: string[]; correct: number; why?: L5 }
  /** hear it and type it */
  | { type: "type"; say: string; answer: string; alts?: string[]; why?: L5 };

/** A phrase to learn whole ("Stand clear of the snap-back zone"), voiced. */
export type CoursePhrase = { en: string; tr: Partial<L5>; note?: L5 };

/** Background the seafarer needs, written in the reader's language: what the
 *  procedure is, why it is done that way, what the rules say. */
export type CourseTheory = { title: L5; sections: { h: L5; body: L5; tip?: L5 }[] };

export type CourseRule = { title: L5; body: L5; examples: string[]; exampleTr?: Partial<L5>[] };
export type CourseDialogue = { title: L5; scene: L5; lines: ClipLine[]; lineTr?: Partial<L5>[]; questions: CourseChoice[] };

export type LessonContent = {
  goals: Partial<Record<Lang, string[]>> & { en: string[] };
  words: CourseWord[];
  phrases?: CoursePhrase[];
  theory?: CourseTheory;
  /** lineTr[i] translates lines[i] (kept apart so `lines` stays what is voiced) */
  dialogue: CourseDialogue;
  /** a second, longer scene for more listening */
  dialogue2?: CourseDialogue;
  rule: CourseRule;
  /** further grammar points after the main one */
  rules?: CourseRule[];
  exercises: CourseExercise[];
  test: CourseChoice[];
};

export const pick = (v: L5 | undefined, lang: Lang): string => (v ? v[lang as keyof L5] ?? v.en : "");

/** A stable key for a word's audio: "w:muster-station". */
export const wordKey = (w: string) => `w:${w.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
export const exampleKey = (w: string) => `e:${wordKey(w).slice(2)}`;

export type AudioItem =
  | { key: string; kind: "text"; text: string }
  | { key: string; kind: "dialogue"; lines: ClipLine[] };

/** Everything a lesson needs voiced, keyed as the page reads it. */
export function audioItems(c: LessonContent): AudioItem[] {
  const out: AudioItem[] = [];
  for (const w of c.words) {
    out.push({ key: wordKey(w.w), kind: "text", text: w.w });
    out.push({ key: exampleKey(w.w), kind: "text", text: w.ex });
  }
  (c.phrases ?? []).forEach((f, i) => out.push({ key: `f:${i}`, kind: "text", text: f.en }));
  out.push({ key: "d:main", kind: "dialogue", lines: c.dialogue.lines });
  if (c.dialogue2) out.push({ key: "d:2", kind: "dialogue", lines: c.dialogue2.lines });
  c.rule.examples.forEach((t, i) => out.push({ key: `p:${i}`, kind: "text", text: t }));
  (c.rules ?? []).forEach((r, k) => r.examples.forEach((t, i) => out.push({ key: `p${k + 1}:${i}`, kind: "text", text: t })));
  c.exercises.forEach((x, i) => { if (x.type === "listen" || x.type === "type") out.push({ key: `x:${i}`, kind: "text", text: x.say }); });
  return out;
}

// ---- what the page receives: one language, audio URLs filled in ----

export type WordView = {
  w: string; ipa: string; cyr?: string; tr: string; ex: string; exTr?: string; forms: string[];
  audio?: string; exAudio?: string;
};
export type ChoiceView = { q: string; options: string[]; correct: number; why?: string };
export type ExerciseView =
  | { type: "listen"; options: string[]; correct: number; prompt?: string; audio?: string; say: string; why?: string }
  | { type: "gap"; q: string; options: string[]; correct: number; why?: string }
  | { type: "order"; words: string[]; answer: string; hint?: string }
  | { type: "match"; pairs: { en: string; tr: string }[] }
  | { type: "pick"; q: string; options: string[]; correct: number; why?: string }
  | { type: "type"; say: string; answer: string; alts: string[]; audio?: string; why?: string };

export type DialogueView = {
  title: string; scene: string; audio?: string;
  lines: { speaker: string; text: string; tr?: string }[];
  questions: ChoiceView[];
};
export type RuleView = { title: string; body: string; examples: { text: string; audio?: string; tr?: string }[] };

export type LessonView = {
  slug: string;
  free: boolean;
  track: string;
  audience: string;
  module: number;
  position: number;
  title: string;
  summary: string;
  goals: string[];
  words: WordView[];
  phrases: { en: string; tr?: string; note?: string; audio?: string }[];
  theory?: { title: string; sections: { h: string; body: string; tip?: string }[] };
  dialogue: DialogueView;
  dialogue2?: DialogueView;
  rule: RuleView;
  rules: RuleView[];
  exercises: ExerciseView[];
  test: ChoiceView[];
};

export function localizeLesson(
  row: { slug: string; free?: boolean; track?: string; audience?: string; module: number; position: number; title: L5; summary: L5 | null; content: LessonContent; audio: Record<string, string> | null },
  lang: Lang,
): LessonView {
  const c = row.content;
  const a = row.audio ?? {};
  const cyrOk = lang === "ru" || lang === "ua";
  // A translation only in the reader's own language: none on the English page,
  // and no English stand-in where a language is missing.
  const tr = (v?: Partial<L5>) => (lang === "en" || !v ? undefined : v[lang as keyof L5] || undefined);
  const choice = (x: CourseChoice): ChoiceView => ({ q: x.q, options: x.options, correct: x.correct, why: x.why ? pick(x.why, lang) : undefined });
  const dialogueView = (d: CourseDialogue, audio?: string): DialogueView => ({
    title: pick(d.title, lang),
    scene: pick(d.scene, lang),
    audio,
    lines: d.lines.map((l, i) => ({ speaker: l.speaker, text: l.text, tr: tr(d.lineTr?.[i]) })),
    questions: d.questions.map(choice),
  });
  const ruleView = (r: CourseRule, key: string): RuleView => ({
    title: pick(r.title, lang),
    body: pick(r.body, lang),
    examples: r.examples.map((t, i) => ({ text: t, audio: a[`${key}:${i}`], tr: tr(r.exampleTr?.[i]) })),
  });
  return {
    slug: row.slug,
    free: row.free ?? false,
    track: row.track ?? "common",
    audience: row.audience ?? "all",
    module: row.module,
    position: row.position,
    title: pick(row.title, lang),
    summary: pick(row.summary ?? undefined, lang),
    goals: c.goals[lang] ?? c.goals.en,
    words: c.words.map((w) => ({
      w: w.w, ipa: w.ipa, cyr: cyrOk ? w.cyr : undefined, tr: pick(w.tr, lang), ex: w.ex, exTr: tr(w.exTr),
      forms: w.forms ?? [w.w.toLowerCase()],
      audio: a[wordKey(w.w)], exAudio: a[exampleKey(w.w)],
    })),
    phrases: (c.phrases ?? []).map((f, i) => ({ en: f.en, tr: tr(f.tr), note: f.note ? pick(f.note, lang) : undefined, audio: a[`f:${i}`] })),
    theory: c.theory ? {
      title: pick(c.theory.title, lang),
      sections: c.theory.sections.map((x) => ({ h: pick(x.h, lang), body: pick(x.body, lang), tip: x.tip ? pick(x.tip, lang) : undefined })),
    } : undefined,
    dialogue: dialogueView(c.dialogue, a["d:main"]),
    dialogue2: c.dialogue2 ? dialogueView(c.dialogue2, a["d:2"]) : undefined,
    rule: ruleView(c.rule, "p"),
    rules: (c.rules ?? []).map((r, k) => ruleView(r, `p${k + 1}`)),
    exercises: c.exercises.map((x, i): ExerciseView => {
      const why = "why" in x && x.why ? pick(x.why, lang) : undefined;
      if (x.type === "listen") return { type: "listen", options: x.options, correct: x.correct, prompt: x.prompt ? pick(x.prompt, lang) : undefined, audio: a[`x:${i}`], say: x.say, why };
      if (x.type === "gap") return { type: "gap", q: x.q, options: x.options, correct: x.correct, why };
      if (x.type === "match") return { type: "match", pairs: x.pairs.map((p) => ({ en: p.en, tr: pick(p.tr, lang) })) };
      if (x.type === "pick") return { type: "pick", q: pick(x.q, lang), options: x.options, correct: x.correct, why };
      if (x.type === "type") return { type: "type", say: x.say, answer: x.answer, alts: x.alts ?? [], audio: a[`x:${i}`], why };
      return { type: "order", words: x.words, answer: x.answer, hint: x.hint ? pick(x.hint, lang) : undefined };
    }),
    test: c.test.map(choice),
  };
}
