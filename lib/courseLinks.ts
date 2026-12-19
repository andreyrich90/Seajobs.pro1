// Which guide and handbook articles lead to the maritime English course (the
// owner's wish, 13 December 2026: articles should bring seafarers who search
// for English courses to /english-courses-for-seafarers). Decided by the tag
// first, then the English title, like testLinkFor() in lib/testPrepLinks.ts,
// so a new article on English gets the card without anyone editing it.

export type CourseLink = { title: string; body: string; btn: string; href: string; allBtn: string; allHref: string };

const TAGS = new Set(["english", "smcp"]);

const COPY: Record<string, { title: string; body: string; btn: string; allBtn: string }> = {
  en: { title: "English courses for seafarers", body: "Lessons by department and rank: words with recordings, dialogues with real accents, what SOLAS and STCW say, exercises and a test. A short trial lesson is free, no sign-up.", btn: "Try the free lesson", allBtn: "All lessons" },
  ru: { title: "Курсы английского для моряков", body: "Уроки по службам и должностям: слова с озвучкой, диалоги с настоящими акцентами, что говорят СОЛАС и ПДНВ, упражнения и тест. Пробный урок — бесплатно и без регистрации.", btn: "Пройти бесплатный урок", allBtn: "Все уроки" },
  ua: { title: "Курси англійської для моряків", body: "Уроки за службами й посадами: слова з озвученням, діалоги зі справжніми акцентами, що кажуть СОЛАС і ПДНВ, вправи й тест. Пробний урок — безкоштовно й без реєстрації.", btn: "Пройти безкоштовний урок", allBtn: "Усі уроки" },
  pl: { title: "Kursy angielskiego dla marynarzy", body: "Lekcje według działów i stanowisk: słowa z nagraniami, dialogi z prawdziwymi akcentami, co mówią SOLAS i STCW, ćwiczenia i test. Lekcja próbna jest darmowa, bez rejestracji.", btn: "Zrób darmową lekcję", allBtn: "Wszystkie lekcje" },
  ro: { title: "Cursuri de engleză pentru marinari", body: "Lecții pe departamente și funcții: cuvinte cu înregistrări, dialoguri cu accente reale, ce spun SOLAS și STCW, exerciții și un test. Lecția de probă e gratuită, fără înregistrare.", btn: "Fă lecția gratuită", allBtn: "Toate lecțiile" },
};

/** The course card for an article, or null when the article is about something else. */
export function courseLinkFor(tag: string | null, titleEn: string, locale: string): CourseLink | null {
  const byTag = !!tag && TAGS.has(tag.trim().toLowerCase());
  if (!byTag && !/\benglish\b|marlins|\bsmcp\b/i.test(titleEn)) return null;
  const c = COPY[locale] ?? COPY.en;
  return {
    ...c,
    href: "/english-courses-for-seafarers/trial-lesson?from=article",
    allHref: "/english-courses-for-seafarers",
  };
}
