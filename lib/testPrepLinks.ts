import { TOPICS, type TestKind } from "@/lib/testPrepTopics";

// Which practice test a guide or handbook article leads to (the owner's wish,
// 11 December 2026: articles on English and the tests link to /test-prep).
// Decided by the article's tag first, then its English title, so a new
// article on the same subject gets the card without anyone editing it.

const BY_TAG: Record<string, { test: TestKind; topic: string | null }> = {
  english: { test: "marlins", topic: null },
  smcp: { test: "marlins", topic: "marlins_smcp" },
  colreg: { test: "ces", topic: "ces_colregs" },
  marpol: { test: "ces", topic: "ces_marpol" },
  solas: { test: "ces", topic: "ces_safety" },
  gmdss: { test: "ces", topic: "ces_safety" },
  ism: { test: "ces", topic: "ces_ism" },
  isps: { test: "ces", topic: "ces_ism" },
  isgott: { test: "ces", topic: null },
};

export type TestLink = { href: string; title: string; body: string; btn: string };

const COPY: Record<string, { title: string; body: string; btn: string }> = {
  en: { title: "Check yourself: {name} practice test", body: "10 free questions in the format of the {test}. The answers are checked at the end, and you get your score in percent.", btn: "Take the test" },
  ru: { title: "Проверьте себя: тест {name}", body: "10 бесплатных вопросов в формате {test}. Ответы проверяются в конце — вы получите результат в процентах.", btn: "Пройти тест" },
  ua: { title: "Перевірте себе: тест {name}", body: "10 безкоштовних питань у форматі {test}. Відповіді перевіряються в кінці — ви отримаєте результат у відсотках.", btn: "Пройти тест" },
  pl: { title: "Sprawdź się: test {name}", body: "10 darmowych pytań w formacie {test}. Odpowiedzi są sprawdzane na końcu — otrzymasz wynik w procentach.", btn: "Zrób test" },
  ro: { title: "Verifică-te: testul {name}", body: "10 întrebări gratuite în formatul {test}. Răspunsurile sunt verificate la final și primești rezultatul în procente.", btn: "Fă testul" },
};

const TEST_NAME: Record<TestKind, string> = { marlins: "Marlins", ces: "CES" };

/** The test card for an article, or null when the article is about something else. */
export function testLinkFor(tag: string | null, titleEn: string, locale: string): TestLink | null {
  let target = tag ? BY_TAG[tag.trim().toLowerCase()] ?? null : null;
  if (!target) {
    if (/marlins|maritime english|\bsmcp\b/i.test(titleEn)) target = { test: "marlins", topic: null };
    else if (/\bces\b|crew evaluation/i.test(titleEn)) target = { test: "ces", topic: null };
    else if (/interview/i.test(titleEn)) target = { test: "ces", topic: null };
  }
  if (!target) return null;

  const c = COPY[locale] ?? COPY.en;
  const topic = target.topic ? TOPICS.find((t) => t.key === target!.topic) : null;
  const lang = locale as keyof NonNullable<typeof topic>["label"];
  const name = topic ? `${TEST_NAME[target.test]} · ${topic.label[lang] ?? topic.label.en}` : TEST_NAME[target.test];
  const qs = new URLSearchParams({ test: target.test, ...(target.topic ? { topic: target.topic } : {}) });
  return {
    href: `/test-prep?${qs}`,
    title: c.title.replace("{name}", name),
    body: c.body.replace("{test}", TEST_NAME[target.test]),
    btn: c.btn,
  };
}
