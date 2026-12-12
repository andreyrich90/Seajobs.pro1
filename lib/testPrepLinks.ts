import { RANKS, TOPICS, TOPIC_RANKS, type RankKey, type TestKind } from "@/lib/testPrepTopics";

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
  gmdss: { test: "ces", topic: "ces_gmdss" },
  ism: { test: "ces", topic: "ces_ism" },
  isps: { test: "ces", topic: "ces_ism" },
  isgott: { test: "ces", topic: "ces_cargo" },
  stcw: { test: "ces", topic: null },
  mlc: { test: "ces", topic: null },
  stability: { test: "ces", topic: "ces_stability" },
  psc: { test: "ces", topic: "ces_ism" },
  "enclosed spaces": { test: "ces", topic: "ces_safety" },
  "load line": { test: "ces", topic: "ces_stability" },
  bwm: { test: "ces", topic: "ces_marpol" },
  sopep: { test: "ces", topic: "ces_marpol" },
  mooring: { test: "ces", topic: "ces_seamanship" },
  "passage planning": { test: "ces", topic: "ces_navigation" },
  "fire fighting": { test: "ces", topic: "ces_safety" },
  cadets: { test: "ces", topic: null },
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
  const qs = new URLSearchParams({ test: target.test, ...(target.topic ? { topic: target.topic } : {}), from: "article" });
  return {
    href: `/test-prep?${qs}`,
    title: c.title.replace("{name}", name),
    body: c.body.replace("{test}", TEST_NAME[target.test]),
    btn: c.btn,
  };
}

/* ── Vacancy pages ─────────────────────────────────────────────────────── */

/**
 * The CES rank a vacancy is for, read from its rank and title (the owner's
 * wish, 13 December 2026: a vacancy leads to the test for its rank). Order
 * matters: "2nd engineer" before "engineer", "chief officer" before "officer".
 */
export function rankKeyForVacancy(rank: string | null, title: string): RankKey | null {
  const s = `${rank ?? ""} ${title}`.toLowerCase();
  if (/cadet|trainee|apprentice/.test(s)) return /engine|motor|e\/r|\bengineer/.test(s) ? "ecadet" : "dcadet";
  const rules: [RegExp, RankKey][] = [
    [/chief officer|chief mate|\bc\/o\b|\bc\.o\.|first officer|1st officer/, "co"],
    [/chief engineer|\bc\/e\b|\bc\.e\./, "ce"],
    [/(2nd|second) officer|\b2\/o\b|2nd mate|second mate/, "2o"],
    [/(3rd|third) officer|\b3\/o\b|3rd mate|third mate|junior officer/, "3o"],
    [/(2nd|second) engineer|\b2\/e\b/, "2e"],
    [/(3rd|third) engineer|\b3\/e\b/, "3e"],
    [/(4th|fourth) engineer|\b4\/e\b|junior engineer/, "4e"],
    [/\beto\b|electro.?technical|electrical officer/, "eto"],
    [/electrician/, "electrician"],
    [/master|captain/, "master"],
    [/bosun|boatswain/, "bosun"],
    [/\bab\b|able seaman|able bodied/, "ab"],
    [/\bos\b|ordinary seaman|deck ?hand/, "os"],
    [/fitter|welder/, "fitter"],
    [/motorman|oiler/, "motorman"],
    [/wiper/, "wiper"],
    [/cook|chef|galley/, "cook"],
  ];
  for (const [re, key] of rules) if (re.test(s)) return key;
  return null;
}

const VACANCY_COPY: Record<string, { ces: string; cesBody: string; marlins: string; marlinsBody: string; btn: string }> = {
  en: { ces: "Preparing for the interview? CES practice for {rank}", cesBody: "Crewing agencies often test {rank}s before a contract. 10 free questions on {topics}; the score comes at the end.", marlins: "Preparing for the interview? Marlins practice", marlinsBody: "Many agencies ask for a Marlins English test. Try 10 free questions on grammar, vocabulary, reading and radio phrases.", btn: "Take the test" },
  ru: { ces: "Готовитесь к собеседованию? Тест CES для: {rank}", cesBody: "Крюинги часто тестируют кандидатов перед контрактом. 10 бесплатных вопросов: {topics}; оценка — в конце.", marlins: "Готовитесь к собеседованию? Тренажёр Marlins", marlinsBody: "Многие крюинги просят сдать Marlins. Попробуйте 10 бесплатных вопросов: грамматика, лексика, чтение, радиофразы.", btn: "Пройти тест" },
  ua: { ces: "Готуєтеся до співбесіди? Тест CES для: {rank}", cesBody: "Крюїнги часто тестують кандидатів перед контрактом. 10 безкоштовних питань: {topics}; оцінка — в кінці.", marlins: "Готуєтеся до співбесіди? Тренажер Marlins", marlinsBody: "Багато крюїнгів просять скласти Marlins. Спробуйте 10 безкоштовних питань: граматика, лексика, читання, радіофрази.", btn: "Пройти тест" },
  pl: { ces: "Przygotowujesz się do rozmowy? Test CES: {rank}", cesBody: "Agencje często testują kandydatów przed kontraktem. 10 darmowych pytań: {topics}; wynik na końcu.", marlins: "Przygotowujesz się do rozmowy? Trening Marlins", marlinsBody: "Wiele agencji wymaga testu Marlins. Spróbuj 10 darmowych pytań: gramatyka, słownictwo, czytanie, frazy radiowe.", btn: "Zrób test" },
  ro: { ces: "Vă pregătiți de interviu? Test CES pentru {rank}", cesBody: "Agențiile de crewing testează des candidații înainte de contract. 10 întrebări gratuite: {topics}; nota la final.", marlins: "Vă pregătiți de interviu? Antrenament Marlins", marlinsBody: "Multe agenții cer testul Marlins. Încercați 10 întrebări gratuite: gramatică, vocabular, citire, fraze radio.", btn: "Fă testul" },
};

/** The test card under a vacancy: CES for its rank, or Marlins when the rank is not one the trainer has. */
export function vacancyTestLink(rank: string | null, title: string, locale: string): TestLink {
  const c = VACANCY_COPY[locale] ?? VACANCY_COPY.en;
  const lang = (["en", "ru", "ua", "pl", "ro"].includes(locale) ? locale : "en") as "en";
  const key = rankKeyForVacancy(rank, title);
  if (!key) {
    return { href: "/test-prep?test=marlins&from=vacancy", title: c.marlins, body: c.marlinsBody, btn: c.btn };
  }
  const r = RANKS.find((x) => x.key === key)!;
  const topics = Object.entries(TOPIC_RANKS)
    .filter(([, ranks]) => ranks.includes(key))
    .map(([t]) => TOPICS.find((x) => x.key === t)?.label[lang])
    .filter(Boolean)
    .slice(0, 4)
    .join(", ");
  const name = r.label[lang] ?? r.label.en;
  return {
    href: `/test-prep?test=ces&rank=${key}&from=vacancy`,
    title: c.ces.replace("{rank}", name),
    body: c.cesBody.replace("{rank}", lang === "en" ? r.label.en : name).replace("{topics}", topics),
    btn: c.btn,
  };
}
