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
  dept?: "deck" | "engine";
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
    key: "ces_electrical", test: "ces", dept: "engine",
    label: { en: "Electrical", ru: "Электрика", ua: "Електрика", pl: "Elektryka", ro: "Electrică" },
    brief: "Marine electrical engineering: generators and paralleling, switchboards, insulation and earth faults, motors and starters, batteries, emergency power, safety when working on electrical equipment.",
  },
];

export const TOPIC_KEYS = new Set(TOPICS.map((t) => t.key));
export const topicByKey = (key: string) => TOPICS.find((t) => t.key === key) ?? null;
