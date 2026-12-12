import type { Lang } from "@/lib/langs";
import type { ClipLine } from "@/lib/elevenlabs";

// The maritime English course (/english-course). A lesson is a course_lessons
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
  | { type: "listen"; say: string; options: string[]; correct: number; prompt?: L5 }
  | { type: "gap"; q: string; options: string[]; correct: number; why?: L5 }
  | { type: "order"; words: string[]; answer: string; hint?: L5 };

export type LessonContent = {
  goals: Partial<Record<Lang, string[]>> & { en: string[] };
  words: CourseWord[];
  /** lineTr[i] translates lines[i] (kept apart so `lines` stays what is voiced) */
  dialogue: { title: L5; scene: L5; lines: ClipLine[]; lineTr?: Partial<L5>[]; questions: CourseChoice[] };
  rule: { title: L5; body: L5; examples: string[]; exampleTr?: Partial<L5>[] };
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
  out.push({ key: "d:main", kind: "dialogue", lines: c.dialogue.lines });
  c.rule.examples.forEach((t, i) => out.push({ key: `p:${i}`, kind: "text", text: t }));
  c.exercises.forEach((x, i) => { if (x.type === "listen") out.push({ key: `x:${i}`, kind: "text", text: x.say }); });
  return out;
}

// ---- what the page receives: one language, audio URLs filled in ----

export type WordView = {
  w: string; ipa: string; cyr?: string; tr: string; ex: string; exTr?: string; forms: string[];
  audio?: string; exAudio?: string;
};
export type ChoiceView = { q: string; options: string[]; correct: number; why?: string };
export type ExerciseView =
  | { type: "listen"; options: string[]; correct: number; prompt?: string; audio?: string; say: string }
  | { type: "gap"; q: string; options: string[]; correct: number; why?: string }
  | { type: "order"; words: string[]; answer: string; hint?: string };

export type LessonView = {
  slug: string;
  free: boolean;
  module: number;
  position: number;
  title: string;
  summary: string;
  goals: string[];
  words: WordView[];
  dialogue: {
    title: string; scene: string; audio?: string;
    lines: { speaker: string; text: string; tr?: string }[];
    questions: ChoiceView[];
  };
  rule: { title: string; body: string; examples: { text: string; audio?: string; tr?: string }[] };
  exercises: ExerciseView[];
  test: ChoiceView[];
};

export function localizeLesson(
  row: { slug: string; free?: boolean; module: number; position: number; title: L5; summary: L5 | null; content: LessonContent; audio: Record<string, string> | null },
  lang: Lang,
): LessonView {
  const c = row.content;
  const a = row.audio ?? {};
  const cyrOk = lang === "ru" || lang === "ua";
  // A translation only in the reader's own language: none on the English page,
  // and no English stand-in where a language is missing.
  const tr = (v?: Partial<L5>) => (lang === "en" || !v ? undefined : v[lang as keyof L5] || undefined);
  const choice = (x: CourseChoice): ChoiceView => ({ q: x.q, options: x.options, correct: x.correct, why: x.why ? pick(x.why, lang) : undefined });
  return {
    slug: row.slug,
    free: row.free ?? false,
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
    dialogue: {
      title: pick(c.dialogue.title, lang),
      scene: pick(c.dialogue.scene, lang),
      audio: a["d:main"],
      lines: c.dialogue.lines.map((l, i) => ({ speaker: l.speaker, text: l.text, tr: tr(c.dialogue.lineTr?.[i]) })),
      questions: c.dialogue.questions.map(choice),
    },
    rule: {
      title: pick(c.rule.title, lang),
      body: pick(c.rule.body, lang),
      examples: c.rule.examples.map((t, i) => ({ text: t, audio: a[`p:${i}`], tr: tr(c.rule.exampleTr?.[i]) })),
    },
    exercises: c.exercises.map((x, i): ExerciseView => {
      if (x.type === "listen") return { type: "listen", options: x.options, correct: x.correct, prompt: x.prompt ? pick(x.prompt, lang) : undefined, audio: a[`x:${i}`], say: x.say };
      if (x.type === "gap") return { type: "gap", q: x.q, options: x.options, correct: x.correct, why: x.why ? pick(x.why, lang) : undefined };
      return { type: "order", words: x.words, answer: x.answer, hint: x.hint ? pick(x.hint, lang) : undefined };
    }),
    test: c.test.map(choice),
  };
}

/** The course plan shown on /english-course; a module with no live lesson reads "coming soon". */
export const COURSE_MODULES: { n: number; title: L5 }[] = [
  { n: 1, title: { en: "Joining the ship and the interview", ru: "Посадка на судно и собеседование", ua: "Посадка на судно та співбесіда", pl: "Zaokrętowanie i rozmowa kwalifikacyjna", ro: "Îmbarcarea și interviul" } },
  { n: 2, title: { en: "Numbers, times and positions by ear", ru: "Числа, время и координаты на слух", ua: "Числа, час і координати на слух", pl: "Liczby, czas i pozycje ze słuchu", ro: "Numere, ore și poziții după ureche" } },
  { n: 3, title: { en: "On the bridge: SMCP, VHF and the pilot", ru: "На мостике: SMCP, УКВ и лоцман", ua: "На містку: SMCP, УКХ і лоцман", pl: "Na mostku: SMCP, UKF i pilot", ro: "Pe punte: SMCP, VHF și pilotul" } },
  { n: 4, title: { en: "In the engine room", ru: "В машинном отделении", ua: "У машинному відділенні", pl: "W maszynowni", ro: "În compartimentul mașini" } },
  { n: 5, title: { en: "Alarms, drills and emergencies", ru: "Тревоги, учения и аварии", ua: "Тривоги, навчання та аварії", pl: "Alarmy, ćwiczenia i awarie", ro: "Alarme, exerciții și urgențe" } },
  { n: 6, title: { en: "Grammar the Marlins test checks", ru: "Грамматика, которую проверяет Marlins", ua: "Граматика, яку перевіряє Marlins", pl: "Gramatyka, którą sprawdza Marlins", ro: "Gramatica verificată de Marlins" } },
  { n: 7, title: { en: "Reading instructions and checklists", ru: "Чтение инструкций и чек-листов", ua: "Читання інструкцій і чек-листів", pl: "Czytanie instrukcji i list kontrolnych", ro: "Citirea instrucțiunilor și a listelor de verificare" } },
  { n: 8, title: { en: "In port: PSC, the agent and stores", ru: "В порту: PSC, агент и снабжение", ua: "У порту: PSC, агент і постачання", pl: "W porcie: PSC, agent i zaopatrzenie", ro: "În port: PSC, agentul și aprovizionarea" } },
];
