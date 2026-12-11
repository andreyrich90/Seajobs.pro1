import type { Lang } from "@/lib/langs";
import { RANKS, type RankKey, type TestKind } from "@/lib/testPrepTopics";

// The test trainer's pages for search (/test-prep/<slug>, 13 December 2026,
// the owner's wish): one for Marlins, one for CES in general and one per CES
// rank, each with a few sample questions and a button into the test itself.
// Seafarers search in English whatever their language ("ces test chief
// officer", "marlins test online"), so every title carries the English term.

export type TestLanding = { slug: string; test: TestKind; rank: RankKey | null };

const RANK_SLUG: Record<RankKey, string> = {
  dcadet: "deck-cadet", ecadet: "engine-cadet", fitter: "fitter", electrician: "electrician",
  os: "ordinary-seaman", ab: "able-seaman", bosun: "bosun", "3o": "third-officer", "2o": "second-officer",
  co: "chief-officer", master: "master", wiper: "wiper", motorman: "motorman", "4e": "fourth-engineer",
  "3e": "third-engineer", "2e": "second-engineer", ce: "chief-engineer", eto: "eto", cook: "cook",
};

export const TEST_LANDINGS: TestLanding[] = [
  { slug: "marlins", test: "marlins", rank: null },
  { slug: "ces", test: "ces", rank: null },
  ...RANKS.map((r) => ({ slug: `ces-${RANK_SLUG[r.key]}`, test: "ces" as const, rank: r.key })),
];

export const testLandingBySlug = (slug: string) => TEST_LANDINGS.find((l) => l.slug === slug) ?? null;
export const testLandingForRank = (rank: RankKey) => TEST_LANDINGS.find((l) => l.rank === rank) ?? null;

/** The English rank name for titles and searches ("Chief Officer"). */
export const rankEn = (rank: RankKey) => RANKS.find((r) => r.key === rank)!.label.en;
export const rankLocal = (rank: RankKey, lang: Lang) => {
  const r = RANKS.find((x) => x.key === rank)!;
  return r.label[lang] ?? r.label.en;
};
/** The local name without a trailing English code ("Матрос 1 кл. (AB)" → "Матрос 1 кл."), for titles that already carry it. */
export const rankLocalShort = (rank: RankKey, lang: Lang) => rankLocal(rank, lang).replace(/\s*\([^)]*\)\s*$/, "") || rankLocal(rank, lang);

type Copy = {
  marlinsTitle: string; marlinsH1: string; marlinsLede: string;
  cesTitle: string; cesH1: string; cesLede: string;
  rankTitle: string; rankH1: string; rankLede: string;
  desc: string;
  how: string;
  topicsTitle: string;
  sampleTitle: string; sampleNote: string; showAnswer: string; why: string;
  start: string; startNote: string;
  otherRanks: string; otherTests: string;
  disclaimer: string;
  crumbs: string;
};

// {rank} = the local rank name, {rankEn} = the English one, {n} = questions in
// the bank, {topics} = the topics a rank is asked, {sample}/{full} = sizes.
export const LANDING_COPY: Record<Lang, Copy> = {
  en: {
    marlinsTitle: "Marlins test practice online — free maritime English questions | SeaJobs.pro",
    marlinsH1: "Marlins test practice: maritime English questions",
    marlinsLede: "Practise for the Marlins English test that crewing agencies ask for: grammar, maritime vocabulary, reading, listening and radio communication (SMCP). {n} practice questions in the bank.",
    cesTitle: "CES test practice online — questions by rank | SeaJobs.pro",
    cesH1: "CES test practice: questions by rank",
    cesLede: "Practice in the format of CES (Crew Evaluation System) knowledge tests, chosen for your rank: COLREG, navigation, stability, safety, MARPOL, engines, electrics and more. {n} practice questions in the bank.",
    rankTitle: "CES test for {rankEn} — practice questions online | SeaJobs.pro",
    rankH1: "CES test for {rank}: practice questions",
    rankLede: "Crewing agencies often check a {rankEn} with a CES-style test before a contract. Here are {n} practice questions written for this rank, on: {topics}.",
    desc: "Free practice test, answers checked at the end, score in percent. Sample questions with answers on the page.",
    how: "Free practice: {sample} questions, the answers are checked at the end and you get your score in percent. With a subscription — full {full}-question tests with every correct answer and its explanation.",
    topicsTitle: "What is asked",
    sampleTitle: "Sample questions",
    sampleNote: "A few questions from the bank, with answers. In the test itself the answers stay hidden until you finish.",
    showAnswer: "Show the answer",
    why: "Why",
    start: "Start the free test",
    startNote: "No sign-up needed for the {sample}-question practice.",
    otherRanks: "CES practice by rank",
    otherTests: "Other tests",
    disclaimer: "Practice questions written by SeaJobs.pro in the format of the tests. They are not official Marlins or CES questions, and the score is a practice score, not an official result.",
    crumbs: "Tests",
  },
  ru: {
    marlinsTitle: "Тест Marlins онлайн — тренировка по морскому английскому (Marlins test) | SeaJobs.pro",
    marlinsH1: "Тест Marlins: тренировка по морскому английскому",
    marlinsLede: "Подготовка к тесту Marlins, который просят крюинги: грамматика, морская лексика, чтение, аудирование и радиосвязь (SMCP). В базе {n} тренировочных вопросов.",
    cesTitle: "Тест CES онлайн — вопросы по должностям (CES test) | SeaJobs.pro",
    cesH1: "Тест CES: тренировка по должностям",
    cesLede: "Тренировка в формате тестов CES (Crew Evaluation System) с вопросами под вашу должность: МППСС, навигация, остойчивость, безопасность, MARPOL, двигатели, электрика и другое. В базе {n} тренировочных вопросов.",
    rankTitle: "Тест CES для {rankEn} ({rank}) — вопросы онлайн | SeaJobs.pro",
    rankH1: "Тест CES: {rank} — тренировочные вопросы",
    rankLede: "Крюинги часто проверяют кандидатов на должность {rankEn} тестом в формате CES перед контрактом. Здесь {n} тренировочных вопросов для этой должности по темам: {topics}.",
    desc: "Бесплатная тренировка, ответы проверяются в конце, результат в процентах. Примеры вопросов с ответами на странице.",
    how: "Бесплатная тренировка: {sample} вопросов, ответы проверяются в конце, результат — в процентах. С подпиской — полные тесты на {full} вопросов с правильными ответами и объяснениями.",
    topicsTitle: "Что спрашивают",
    sampleTitle: "Примеры вопросов",
    sampleNote: "Несколько вопросов из базы с ответами. В самом тесте ответы скрыты до конца.",
    showAnswer: "Показать ответ",
    why: "Почему",
    start: "Пройти бесплатный тест",
    startNote: "Для тренировки на {sample} вопросов регистрация не нужна.",
    otherRanks: "Тесты CES по должностям",
    otherTests: "Другие тесты",
    disclaimer: "Тренировочные вопросы составлены SeaJobs.pro в формате тестов. Это не официальные вопросы Marlins или CES, а оценка — тренировочная, не официальный результат.",
    crumbs: "Тесты",
  },
  ua: {
    marlinsTitle: "Тест Marlins онлайн — тренування з морської англійської (Marlins test) | SeaJobs.pro",
    marlinsH1: "Тест Marlins: тренування з морської англійської",
    marlinsLede: "Підготовка до тесту Marlins, який просять крюїнги: граматика, морська лексика, читання, аудіювання та радіозв’язок (SMCP). У базі {n} тренувальних питань.",
    cesTitle: "Тест CES онлайн — питання за посадами (CES test) | SeaJobs.pro",
    cesH1: "Тест CES: тренування за посадами",
    cesLede: "Тренування у форматі тестів CES (Crew Evaluation System) з питаннями під вашу посаду: МППЗС, навігація, остійність, безпека, MARPOL, двигуни, електрика та інше. У базі {n} тренувальних питань.",
    rankTitle: "Тест CES для {rankEn} ({rank}) — питання онлайн | SeaJobs.pro",
    rankH1: "Тест CES: {rank} — тренувальні питання",
    rankLede: "Крюїнги часто перевіряють кандидатів на посаду {rankEn} тестом у форматі CES перед контрактом. Тут {n} тренувальних питань для цієї посади за темами: {topics}.",
    desc: "Безкоштовне тренування, відповіді перевіряються в кінці, результат у відсотках. Приклади питань з відповідями на сторінці.",
    how: "Безкоштовне тренування: {sample} питань, відповіді перевіряються в кінці, результат — у відсотках. З підпискою — повні тести на {full} питань з правильними відповідями та поясненнями.",
    topicsTitle: "Що питають",
    sampleTitle: "Приклади питань",
    sampleNote: "Кілька питань із бази з відповідями. У самому тесті відповіді приховані до кінця.",
    showAnswer: "Показати відповідь",
    why: "Чому",
    start: "Пройти безкоштовний тест",
    startNote: "Для тренування на {sample} питань реєстрація не потрібна.",
    otherRanks: "Тести CES за посадами",
    otherTests: "Інші тести",
    disclaimer: "Тренувальні питання складені SeaJobs.pro у форматі тестів. Це не офіційні питання Marlins чи CES, а оцінка — тренувальна, не офіційний результат.",
    crumbs: "Тести",
  },
  pl: {
    marlinsTitle: "Test Marlins online — ćwiczenia z angielskiego morskiego (Marlins test) | SeaJobs.pro",
    marlinsH1: "Test Marlins: ćwiczenia z angielskiego morskiego",
    marlinsLede: "Przygotowanie do testu Marlins, którego wymagają agencje: gramatyka, słownictwo morskie, czytanie, słuchanie i łączność radiowa (SMCP). W bazie {n} pytań treningowych.",
    cesTitle: "Test CES online — pytania według stanowisk (CES test) | SeaJobs.pro",
    cesH1: "Test CES: trening według stanowisk",
    cesLede: "Trening w formacie testów CES (Crew Evaluation System) z pytaniami dla Twojego stanowiska: MPDM, nawigacja, stateczność, bezpieczeństwo, MARPOL, silniki, elektryka i więcej. W bazie {n} pytań treningowych.",
    rankTitle: "Test CES dla {rankEn} ({rank}) — pytania online | SeaJobs.pro",
    rankH1: "Test CES: {rank} — pytania treningowe",
    rankLede: "Agencje często sprawdzają kandydatów na stanowisko {rankEn} testem w formacie CES przed kontraktem. Tutaj {n} pytań treningowych dla tego stanowiska z tematów: {topics}.",
    desc: "Darmowy trening, odpowiedzi sprawdzane na końcu, wynik w procentach. Przykładowe pytania z odpowiedziami na stronie.",
    how: "Darmowy trening: {sample} pytań, odpowiedzi sprawdzane na końcu, wynik w procentach. Z subskrypcją — pełne testy po {full} pytań z poprawnymi odpowiedziami i wyjaśnieniami.",
    topicsTitle: "O co pytają",
    sampleTitle: "Przykładowe pytania",
    sampleNote: "Kilka pytań z bazy z odpowiedziami. W samym teście odpowiedzi są ukryte do końca.",
    showAnswer: "Pokaż odpowiedź",
    why: "Dlaczego",
    start: "Zrób darmowy test",
    startNote: "Do treningu z {sample} pytań nie trzeba się rejestrować.",
    otherRanks: "Testy CES według stanowisk",
    otherTests: "Inne testy",
    disclaimer: "Pytania treningowe przygotowane przez SeaJobs.pro w formacie testów. Nie są to oficjalne pytania Marlins ani CES, a wynik jest treningowy, nie oficjalny.",
    crumbs: "Testy",
  },
  ro: {
    marlinsTitle: "Test Marlins online — exerciții de engleză maritimă (Marlins test) | SeaJobs.pro",
    marlinsH1: "Test Marlins: exerciții de engleză maritimă",
    marlinsLede: "Pregătire pentru testul Marlins cerut de agențiile de crewing: gramatică, vocabular maritim, citire, ascultare și comunicații radio (SMCP). {n} întrebări de antrenament în bază.",
    cesTitle: "Test CES online — întrebări pe funcții (CES test) | SeaJobs.pro",
    cesH1: "Test CES: antrenament pe funcții",
    cesLede: "Antrenament în formatul testelor CES (Crew Evaluation System), cu întrebări pentru funcția ta: COLREG, navigație, stabilitate, siguranță, MARPOL, motoare, electrică și altele. {n} întrebări de antrenament în bază.",
    rankTitle: "Test CES pentru {rankEn} ({rank}) — întrebări online | SeaJobs.pro",
    rankH1: "Test CES: {rank} — întrebări de antrenament",
    rankLede: "Agențiile verifică des candidații pentru funcția de {rankEn} cu un test în format CES înainte de contract. Aici sunt {n} întrebări de antrenament pentru această funcție, din: {topics}.",
    desc: "Antrenament gratuit, răspunsurile verificate la final, nota în procente. Exemple de întrebări cu răspunsuri pe pagină.",
    how: "Antrenament gratuit: {sample} întrebări, răspunsurile se verifică la final, nota în procente. Cu abonament — teste complete de {full} întrebări cu răspunsurile corecte și explicații.",
    topicsTitle: "Ce se întreabă",
    sampleTitle: "Exemple de întrebări",
    sampleNote: "Câteva întrebări din bază, cu răspunsuri. În testul propriu-zis răspunsurile rămân ascunse până la final.",
    showAnswer: "Arată răspunsul",
    why: "De ce",
    start: "Fă testul gratuit",
    startNote: "Pentru antrenamentul de {sample} întrebări nu e nevoie de cont.",
    otherRanks: "Teste CES pe funcții",
    otherTests: "Alte teste",
    disclaimer: "Întrebări de antrenament scrise de SeaJobs.pro în formatul testelor. Nu sunt întrebări oficiale Marlins sau CES, iar nota este de antrenament, nu un rezultat oficial.",
    crumbs: "Teste",
  },
};

export const fillCopy = (t: string, v: Record<string, string | number>) => t.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));
