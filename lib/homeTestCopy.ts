// "Check your knowledge" on the home page (the owner's wish, 13 December 2026:
// the Marlins and CES trainer in plain sight, above the new-seafarers strip).
// The server page picks one language and hands it to the block, so the other
// four never reach the browser. Ranks stay English in every language, by the
// owner's rule. Practice, never a promise: the note says it is not the official
// test, and nothing here says a score gets anyone a contract.

export type HomeTestCopy = {
  badge: string;
  title: string;
  lead: string;
  points: string[];
  marlins: { sub: string; topics: string; cta: string };
  ces: { sub: string; topics: string; cta: string };
  /** The maritime English course: the free first lesson, then the plan. */
  course: { title: string; sub: string; cta: string; all: string };
  note: string;
};

export const HOME_TEST_COPY: Record<string, HomeTestCopy> = {
  en: {
    badge: "Free · 10 questions · score at once",
    title: "Check your knowledge before the interview",
    lead: "Crewing agencies test your English with Marlins and your know-how with CES. Practise in the same format before it counts.",
    points: [
      "Questions for your rank — from Deck Cadet to Master and Chief Engineer",
      "Listening with real accents, as on the Marlins test",
      "Your score in percent and your weak topics right after the test",
    ],
    marlins: { sub: "English for seafarers", topics: "Grammar · vocabulary · SMCP · listening", cta: "Try Marlins" },
    ces: { sub: "Knowledge for your rank", topics: "COLREG · MARPOL · safety · stability · engines", cta: "Try CES" },
    course: { title: "English courses for seafarers", sub: "Lessons about life on board with recordings and real accents. A short trial lesson is free.", cta: "Start the free lesson", all: "All lessons" },
    note: "No sign-up needed. A practice test written for SeaJobs.pro, not the official one.",
  },
  ru: {
    badge: "Бесплатно · 10 вопросов · результат сразу",
    title: "Проверь свои знания перед собеседованием",
    lead: "Крюинги проверяют английский тестом Marlins, а знания — тестом CES. Потренируйся в том же формате, пока это ещё не экзамен.",
    points: [
      "Вопросы по твоей должности — от Deck Cadet до Master и Chief Engineer",
      "Аудирование с живыми акцентами, как на настоящем Marlins",
      "Результат в процентах и слабые темы — сразу после теста",
    ],
    marlins: { sub: "Английский для моряков", topics: "Грамматика · лексика · SMCP · аудирование", cta: "Пройти Marlins" },
    ces: { sub: "Знания по должности", topics: "МППСС · MARPOL · безопасность · остойчивость · двигатели", cta: "Пройти CES" },
    course: { title: "Курсы английского для моряков", sub: "Уроки о жизни на борту с озвучкой и живыми акцентами. Пробный урок бесплатно.", cta: "Начать бесплатный урок", all: "Все уроки" },
    note: "Без регистрации. Тренировочный тест SeaJobs.pro, не официальный.",
  },
  ua: {
    badge: "Безкоштовно · 10 питань · результат одразу",
    title: "Перевір свої знання перед співбесідою",
    lead: "Крюїнги перевіряють англійську тестом Marlins, а знання — тестом CES. Потренуйся в тому самому форматі, поки це ще не іспит.",
    points: [
      "Питання за твоєю посадою — від Deck Cadet до Master і Chief Engineer",
      "Аудіювання з живими акцентами, як на справжньому Marlins",
      "Результат у відсотках і слабкі теми — одразу після тесту",
    ],
    marlins: { sub: "Англійська для моряків", topics: "Граматика · лексика · SMCP · аудіювання", cta: "Пройти Marlins" },
    ces: { sub: "Знання за посадою", topics: "МППЗС · MARPOL · безпека · остійність · двигуни", cta: "Пройти CES" },
    course: { title: "Курси англійської для моряків", sub: "Уроки про життя на борту з озвученням і живими акцентами. Пробний урок безкоштовно.", cta: "Почати безкоштовний урок", all: "Усі уроки" },
    note: "Без реєстрації. Тренувальний тест SeaJobs.pro, не офіційний.",
  },
  pl: {
    badge: "Za darmo · 10 pytań · wynik od razu",
    title: "Sprawdź swoją wiedzę przed rozmową",
    lead: "Agencje sprawdzają angielski testem Marlins, a wiedzę — testem CES. Przećwicz ten sam format, zanim zacznie się liczyć.",
    points: [
      "Pytania dla twojego stanowiska — od Deck Cadet po Master i Chief Engineer",
      "Słuchanie z prawdziwymi akcentami, jak na teście Marlins",
      "Wynik w procentach i słabe tematy zaraz po teście",
    ],
    marlins: { sub: "Angielski dla marynarzy", topics: "Gramatyka · słownictwo · SMCP · słuchanie", cta: "Zrób Marlins" },
    ces: { sub: "Wiedza dla stanowiska", topics: "COLREG · MARPOL · bezpieczeństwo · stateczność · silniki", cta: "Zrób CES" },
    course: { title: "Kursy angielskiego dla marynarzy", sub: "Lekcje o życiu na statku z nagraniami i prawdziwymi akcentami. Lekcja próbna za darmo.", cta: "Zacznij darmową lekcję", all: "Wszystkie lekcje" },
    note: "Bez rejestracji. Test próbny SeaJobs.pro, nie oficjalny.",
  },
  ro: {
    badge: "Gratuit · 10 întrebări · rezultat imediat",
    title: "Verifică-ți cunoștințele înainte de interviu",
    lead: "Agențiile îți verifică engleza cu testul Marlins și cunoștințele cu testul CES. Exersează în același format înainte să conteze.",
    points: [
      "Întrebări pentru funcția ta — de la Deck Cadet la Master și Chief Engineer",
      "Ascultare cu accente reale, ca la testul Marlins",
      "Rezultatul în procente și temele slabe imediat după test",
    ],
    marlins: { sub: "Engleză pentru marinari", topics: "Gramatică · vocabular · SMCP · ascultare", cta: "Fă Marlins" },
    ces: { sub: "Cunoștințe pentru funcție", topics: "COLREG · MARPOL · siguranță · stabilitate · motoare", cta: "Fă CES" },
    course: { title: "Cursuri de engleză pentru marinari", sub: "Lecții despre viața la bord, cu înregistrări și accente reale. Lecția de probă e gratuită.", cta: "Începe lecția gratuită", all: "Toate lecțiile" },
    note: "Fără înregistrare. Test de exersare SeaJobs.pro, nu cel oficial.",
  },
};

export const homeTestCopy = (locale: string): HomeTestCopy => HOME_TEST_COPY[locale] ?? HOME_TEST_COPY.en;
