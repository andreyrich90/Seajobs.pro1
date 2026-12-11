import type { Lang } from "@/lib/langs";

// The test trainer's topics (lib/testPrep.ts), apart from its server code so
// the page can name them without pulling in crypto.

/** The practice pass mark the result screen measures against (lib/testPrep.ts markOf: "good" and up). */
export const PASS_PERCENT = 70;

export type TestKind = "marlins" | "ces";

export type Topic = {
  key: string;
  test: TestKind;
  /** CES: the department it belongs to. */
  dept?: "deck" | "engine" | "galley";
  /** Questions about a voiced clip (test_clips), not written by the generator. */
  listening?: boolean;
  label: Record<Lang, string>;
  /** What the generator is asked to cover (English, for the model). */
  brief: string;
};

export const TOPICS: Topic[] = [
  {
    key: "marlins_grammar", test: "marlins",
    label: { en: "Grammar", ru: "Грамматика", ua: "Граматика", pl: "Gramatyka", ro: "Gramatică" },
    brief: "English grammar in shipboard contexts: tenses, modal verbs, prepositions, articles, conditionals, passive voice, word order. Each question is a sentence from life on board with a gap or a choice.",
  },
  {
    key: "marlins_vocab", test: "marlins",
    label: { en: "Maritime vocabulary", ru: "Морская лексика", ua: "Морська лексика", pl: "Słownictwo morskie", ro: "Vocabular maritim" },
    brief: "Maritime English vocabulary: parts of the ship, deck and engine equipment, cargo work, mooring, weather, safety equipment, ranks and duties. Ask for the right word in context or its meaning.",
  },
  {
    key: "marlins_reading", test: "marlins",
    label: { en: "Reading", ru: "Чтение", ua: "Читання", pl: "Czytanie", ro: "Citire" },
    brief: "Reading comprehension: each question starts with a short text of 50 to 90 words (a notice on board, a part of a procedure, a message from the office, a log entry), then asks one question about it. Put the text in the question itself.",
  },
  {
    key: "marlins_smcp", test: "marlins",
    label: { en: "Marine communication (SMCP)", ru: "Морская связь (SMCP)", ua: "Морський зв'язок (SMCP)", pl: "Komunikacja morska (SMCP)", ro: "Comunicare maritimă (SMCP)" },
    brief: "IMO Standard Marine Communication Phrases: message markers (INSTRUCTION, ADVICE, WARNING, INFORMATION, QUESTION, ANSWER, REQUEST, INTENTION), distress, urgency and safety messages, VTS and pilot exchanges, correct radio procedure and spelling of numbers.",
  },
  {
    // Questions here belong to a voiced clip (test_clips) and are handed
    // out only once it has audio; the generator does not write them.
    key: "marlins_listening", test: "marlins", listening: true,
    label: { en: "Listening", ru: "Аудирование", ua: "Аудіювання", pl: "Słuchanie", ro: "Ascultare" },
    brief: "Listening: a short scene on board or on the radio, then a question about what was said.",
  },
  {
    key: "ces_colregs", test: "ces", dept: "deck",
    label: { en: "COLREG", ru: "МППСС (COLREG)", ua: "МППЗС (COLREG)", pl: "MPDM (COLREG)", ro: "COLREG" },
    brief: "COLREG 1972: steering and sailing rules, lights and shapes, sound and light signals, restricted visibility, responsibilities between vessels.",
  },
  {
    key: "ces_navigation", test: "ces", dept: "deck",
    label: { en: "Navigation & watchkeeping", ru: "Навигация и вахта", ua: "Навігація та вахта", pl: "Nawigacja i wachta", ro: "Navigație și cart" },
    brief: "Navigation and the navigational watch: passage planning, ECDIS, radar and ARPA, charts and publications, tides, bridge procedures, STCW watchkeeping duties.",
  },
  {
    key: "ces_stability", test: "ces", dept: "deck",
    label: { en: "Stability & cargo", ru: "Остойчивость и груз", ua: "Остійність і вантаж", pl: "Stateczność i ładunek", ro: "Stabilitate și marfă" },
    brief: "Ship stability and cargo work: GM, free surface effect, trim, draft survey, loading of bulk, container and tanker cargoes, lashing, ballast operations.",
  },
  {
    key: "ces_safety", test: "ces",
    label: { en: "Safety & emergencies", ru: "Безопасность и тревоги", ua: "Безпека і тривоги", pl: "Bezpieczeństwo i alarmy", ro: "Siguranță și urgențe" },
    brief: "SOLAS safety for all crew: life-saving appliances, fire fighting, enclosed space entry, permits to work, drills, abandon ship, first aid basics, PPE.",
  },
  {
    key: "ces_marpol", test: "ces",
    label: { en: "MARPOL & environment", ru: "MARPOL и экология", ua: "MARPOL та екологія", pl: "MARPOL i środowisko", ro: "MARPOL și mediu" },
    brief: "MARPOL Annexes I to VI and environmental rules: oil record book, discharge criteria, garbage, sewage, air pollution and sulphur limits, ballast water convention, SOPEP.",
  },
  {
    key: "ces_ism", test: "ces",
    label: { en: "ISM, ISPS & documents", ru: "ISM, ISPS и документы", ua: "ISM, ISPS і документи", pl: "ISM, ISPS i dokumenty", ro: "ISM, ISPS și documente" },
    brief: "ISM Code, ISPS Code, MLC 2006 and ship's certificates: DPA, SMS, non-conformities, security levels, SSO duties, rest hours, statutory certificates and surveys.",
  },
  {
    key: "ces_seamanship", test: "ces", dept: "deck",
    label: { en: "Seamanship & deck work", ru: "Морская практика и палубные работы", ua: "Морська практика і палубні роботи", pl: "Praktyka morska i prace pokładowe", ro: "Matelotaj și lucru pe punte" },
    brief: "Seamanship for deck ratings and junior officers: knots and ropes, mooring and anchoring work and their dangers (snap-back zones, bights), helm orders, lookout duties, hatch covers, pilot ladders, working aloft and over the side, painting and chipping, gangway watch.",
  },
  {
    key: "ces_cargo", test: "ces", dept: "deck",
    label: { en: "Cargo operations", ru: "Грузовые операции", ua: "Вантажні операції", pl: "Operacje ładunkowe", ro: "Operațiuni cu marfa" },
    brief: "Cargo work by ship type: oil and chemical tankers (inert gas, tank cleaning, static, loading rates), gas carriers, container ships (lashing, reefers, IMDG and segregation), bulk carriers (hold cleaning and inspection, draft surveys, cargo declarations), general cargo, ventilation and sweat.",
  },
  {
    key: "ces_gmdss", test: "ces", dept: "deck",
    label: { en: "GMDSS & radio", ru: "ГМССБ и радиосвязь", ua: "ГМЗЛБ і радіозв'язок", pl: "GMDSS i łączność", ro: "GMDSS și radiocomunicații" },
    brief: "GMDSS: sea areas A1–A4, DSC alerts and cancelling a false alert, NAVTEX, EGC/SafetyNET, EPIRB and SART tests, VHF channels, MF/HF frequencies, radio log, batteries and tests.",
  },
  {
    key: "ces_meteo", test: "ces", dept: "deck",
    label: { en: "Meteorology", ru: "Метеорология", ua: "Метеорологія", pl: "Meteorologia", ro: "Meteorologie" },
    brief: "Meteorology for watchkeepers: barometer and pressure systems, Buys Ballot's law, tropical revolving storms and avoiding them, fog, the Beaufort scale, weather routing and forecasts.",
  },
  {
    key: "ces_construction", test: "ces", dept: "deck",
    label: { en: "Ship construction", ru: "Устройство судна", ua: "Будова судна", pl: "Budowa statku", ro: "Construcția navei" },
    brief: "Ship construction and maintenance: hull structure (keel, frames, double bottom, bulkheads, cofferdams), watertight doors, corrosion and coating, surveys and class, dry-docking, load lines and freeboard deck.",
  },
  {
    key: "ces_medical", test: "ces",
    label: { en: "Medical first aid", ru: "Первая медицинская помощь", ua: "Перша медична допомога", pl: "Pierwsza pomoc", ro: "Prim ajutor medical" },
    brief: "Medical first aid on board: CPR, recovery position, bleeding, burns, fractures, hypothermia, heat stroke, chemical eye injuries, radio medical advice and what to report.",
  },
  {
    key: "ces_automation", test: "ces", dept: "engine",
    label: { en: "Automation, refrigeration & hydraulics", ru: "Автоматика, холод и гидравлика", ua: "Автоматика, холод і гідравліка", pl: "Automatyka, chłodnictwo i hydraulika", ro: "Automatizare, refrigerare și hidraulică" },
    brief: "Control and alarm systems (sensors, PID control, UMS), refrigeration and air conditioning plants (refrigerants, faults), hydraulic systems (steering gear, cranes, hatch covers), pneumatic control air.",
  },
  {
    key: "ces_galley", test: "ces", dept: "galley",
    label: { en: "Galley & food safety", ru: "Камбуз и санитария", ua: "Камбуз і санітарія", pl: "Kuchnia i higiena żywności", ro: "Bucătărie și siguranța alimentelor" },
    brief: "For ship's cooks: food hygiene and HACCP, storage temperatures, cross-contamination, provisions and stores, galley fire safety (fat fires, deep fryers), garbage from the galley under MARPOL Annex V, fresh water, MLC food requirements, menus and allergens.",
  },
  {
    key: "ces_engine", test: "ces", dept: "engine",
    label: { en: "Main & auxiliary engines", ru: "Главный и вспомогательные двигатели", ua: "Головний і допоміжні двигуни", pl: "Silnik główny i pomocnicze", ro: "Motor principal și auxiliare" },
    brief: "Marine diesel engines: two-stroke and four-stroke operation, fuel injection, turbochargers, scavenge fires, crankcase explosions, lubrication, cooling, starting air, performance and troubleshooting.",
  },
  {
    key: "ces_systems", test: "ces", dept: "engine",
    label: { en: "Engine room systems", ru: "Системы машинного отделения", ua: "Системи машинного відділення", pl: "Instalacje maszynowni", ro: "Sisteme din compartimentul mașini" },
    brief: "Engine room auxiliary systems: purifiers, pumps, boilers, fresh water generators, compressors, refrigeration, steering gear, oily water separator, fuel treatment.",
  },
  {
    key: "ces_erwatch", test: "ces", dept: "engine",
    label: { en: "Engine room watch & safety", ru: "Вахта и безопасность в машинном отделении", ua: "Вахта і безпека в машинному відділенні", pl: "Wachta i bezpieczeństwo w maszynowni", ro: "Cartul și siguranța în compartimentul mașini" },
    brief: "Engine room work for ratings and junior engineers: rounds and checks, sounding tanks, oily rags and leaks, hot work, hearing and machinery guards, lock-out, cleaning purifiers and filters, bilges and the oily water separator, enclosed spaces, the emergency fire pump.",
  },
  {
    key: "ces_electrical", test: "ces", dept: "engine",
    label: { en: "Electrical", ru: "Электрика", ua: "Електрика", pl: "Elektryka", ro: "Electrică" },
    brief: "Marine electrical engineering: generators and paralleling, switchboards, insulation and earth faults, motors and starters, batteries, emergency power, safety when working on electrical equipment.",
  },
];

export const TOPIC_KEYS = new Set(TOPICS.map((t) => t.key));
export const topicByKey = (key: string) => TOPICS.find((t) => t.key === key) ?? null;

/** The ranks a CES test can be taken for. A question lists the ones it suits (test_questions.ranks). */
export type RankKey = "dcadet" | "os" | "ab" | "bosun" | "3o" | "2o" | "co" | "master" | "ecadet" | "wiper" | "motorman" | "fitter" | "electrician" | "4e" | "3e" | "2e" | "ce" | "eto" | "cook";

export const RANKS: { key: RankKey; dept: "deck" | "engine" | "galley"; label: Record<Lang, string> }[] = [
  { key: "dcadet", dept: "deck", label: { en: "Deck Cadet", ru: "Курсант (палуба)", ua: "Курсант (палуба)", pl: "Kadet pokładowy", ro: "Cadet punte" } },
  { key: "os", dept: "deck", label: { en: "OS", ru: "Матрос 2 кл. (OS)", ua: "Матрос 2 кл. (OS)", pl: "OS", ro: "OS" } },
  { key: "ab", dept: "deck", label: { en: "AB", ru: "Матрос 1 кл. (AB)", ua: "Матрос 1 кл. (AB)", pl: "AB", ro: "AB" } },
  { key: "bosun", dept: "deck", label: { en: "Bosun", ru: "Боцман", ua: "Боцман", pl: "Bosman", ro: "Bocman" } },
  { key: "3o", dept: "deck", label: { en: "3rd Officer", ru: "3-й помощник", ua: "3-й помічник", pl: "III oficer", ro: "Ofițer 3" } },
  { key: "2o", dept: "deck", label: { en: "2nd Officer", ru: "2-й помощник", ua: "2-й помічник", pl: "II oficer", ro: "Ofițer 2" } },
  { key: "co", dept: "deck", label: { en: "Chief Officer", ru: "Старпом", ua: "Старпом", pl: "Starszy oficer", ro: "Ofițer șef" } },
  { key: "master", dept: "deck", label: { en: "Master", ru: "Капитан", ua: "Капітан", pl: "Kapitan", ro: "Comandant" } },
  { key: "ecadet", dept: "engine", label: { en: "Engine Cadet", ru: "Курсант (машина)", ua: "Курсант (машина)", pl: "Kadet maszynowy", ro: "Cadet mașini" } },
  { key: "wiper", dept: "engine", label: { en: "Wiper", ru: "Моторист 2 кл. (Wiper)", ua: "Моторист 2 кл. (Wiper)", pl: "Wiper", ro: "Wiper" } },
  { key: "motorman", dept: "engine", label: { en: "Motorman / Oiler", ru: "Моторист (Motorman)", ua: "Моторист (Motorman)", pl: "Motorzysta", ro: "Motorist" } },
  { key: "fitter", dept: "engine", label: { en: "Fitter", ru: "Фиттер (Fitter)", ua: "Фітер (Fitter)", pl: "Ślusarz (Fitter)", ro: "Lăcătuș (Fitter)" } },
  { key: "electrician", dept: "engine", label: { en: "Electrician", ru: "Электрик", ua: "Електрик", pl: "Elektryk", ro: "Electrician" } },
  { key: "4e", dept: "engine", label: { en: "4th Engineer", ru: "4-й механик", ua: "4-й механік", pl: "IV mechanik", ro: "Ofițer mecanic 4" } },
  { key: "3e", dept: "engine", label: { en: "3rd Engineer", ru: "3-й механик", ua: "3-й механік", pl: "III mechanik", ro: "Ofițer mecanic 3" } },
  { key: "2e", dept: "engine", label: { en: "2nd Engineer", ru: "2-й механик", ua: "2-й механік", pl: "II mechanik", ro: "Ofițer mecanic 2" } },
  { key: "ce", dept: "engine", label: { en: "Chief Engineer", ru: "Стармех", ua: "Стармех", pl: "Starszy mechanik", ro: "Șef mecanic" } },
  { key: "eto", dept: "engine", label: { en: "ETO", ru: "Электромеханик (ETO)", ua: "Електромеханік (ETO)", pl: "ETO", ro: "ETO" } },
  { key: "cook", dept: "galley", label: { en: "Cook", ru: "Повар (Cook)", ua: "Кок (Cook)", pl: "Kucharz", ro: "Bucătar" } },
];

export const RANK_KEYS = new Set<string>(RANKS.map((r) => r.key));

const DECK_OFFICERS: RankKey[] = ["3o", "2o", "co", "master"];
const ENGINEERS: RankKey[] = ["4e", "3e", "2e", "ce"];
const EVERYONE: RankKey[] = RANKS.map((r) => r.key);

/** Who a topic's questions are for when the generator is not given a rank. */
export const TOPIC_RANKS: Record<string, RankKey[]> = {
  ces_colregs: ["dcadet", ...DECK_OFFICERS],
  ces_navigation: DECK_OFFICERS,
  ces_stability: ["2o", "co", "master"],
  ces_seamanship: ["dcadet", "os", "ab", "bosun"],
  ces_safety: EVERYONE,
  ces_marpol: ["dcadet", "ecadet", ...DECK_OFFICERS, ...ENGINEERS],
  ces_ism: ["dcadet", "ecadet", ...DECK_OFFICERS, ...ENGINEERS, "eto"],
  ces_engine: ["ecadet", ...ENGINEERS],
  ces_erwatch: ["ecadet", "wiper", "motorman", "fitter"],
  ces_systems: ["ecadet", "fitter", ...ENGINEERS],
  ces_electrical: ["eto", "electrician", ...ENGINEERS],
  ces_cargo: ["3o", "2o", "co", "master"],
  ces_gmdss: DECK_OFFICERS,
  ces_meteo: ["dcadet", ...DECK_OFFICERS],
  ces_construction: ["dcadet", "bosun", ...DECK_OFFICERS],
  ces_medical: EVERYONE,
  ces_automation: ["eto", "electrician", ...ENGINEERS],
  ces_galley: ["cook"],
};
