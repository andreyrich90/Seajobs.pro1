// The subscription pitch at the end of the free trial lesson (19 December
// 2026, the owner's wish: "a short trial lesson, and at the end a link to the
// subscription with every plus and what it includes"). Shown by
// components/CoursePitch.tsx under the trial's test result.
//
// Keep every line true: {lessons} is the live paid lesson count, {price} comes
// from subPrice(SUB_FROM). Each paid lesson is ~45 minutes with 24 words, 12
// phrases, theory, two scenes, two grammar points, 20 exercises and a
// 15-question test (CLAUDE.md, "The maritime English course"). The rest of the
// list is what the subscription opens (lib/subscriptionCopy.ts).

export type CourseSales = {
  eyebrow: string;
  title: string;
  hookLow: string;
  hookHigh: string;
  courseTitle: string;
  course: { t: string; d: string }[];
  alsoTitle: string;
  also: string[];
  price: string;
  cta: string;
  plans: string;
  note: string;
};

const COPY: Record<string, CourseSales> = {
  en: {
    eyebrow: "That was the trial",
    title: "Liked it? The full course is {lessons} lessons like this — only bigger",
    hookLow: "You scored {pct}%. The full lessons go slower and deeper: every word with audio, more listening and an explanation under every answer.",
    hookHigh: "{pct}% — well done. The full lessons take you further: real situations of your department and rank, step by step.",
    courseTitle: "What is in the full course",
    course: [
      { t: "{lessons} lessons of about 45 minutes", d: "Joining the ship, the crewing interview, VTS and the pilot, drills, PSC, mooring, bunkering, blackout and more." },
      { t: "Six tracks", d: "For everyone, deck, engine, tankers, offshore and the galley — for ratings and for officers." },
      { t: "Each lesson in full", d: "24 words with recordings, 12 phrases, theory on what SOLAS, STCW or MARPOL say, two dialogues with real accents, two grammar points, 20 exercises and a 15-question test." },
      { t: "In your language", d: "Reading the site in Russian, Ukrainian, Polish or Romanian? A translation under every English sentence and an explanation under every answer." },
    ],
    alsoTitle: "The same subscription also opens",
    also: [
      "Full 30-question Marlins and CES tests with answers and explanations",
      "Work on mistakes and listening transcripts",
      "Crewing agencies' contacts and applying with no weekly limit",
      "Your CV in PDF, image and Word",
    ],
    price: "From {price} a month — one payment, no auto-renewal.",
    cta: "Open the full course",
    plans: "See the plans",
    note: "A SeaJobs.pro study course — not the official Marlins test, no certificate. We never take money for a job.",
  },
  ru: {
    eyebrow: "Это был пробный урок",
    title: "Понравилось? В полном курсе таких уроков — {lessons}, и каждый больше",
    hookLow: "У вас {pct}%. Полные уроки идут спокойнее и глубже: каждое слово с озвучкой, больше аудирования и объяснение под каждым ответом.",
    hookHigh: "{pct}% — отлично. Полные уроки ведут дальше: реальные ситуации вашей службы и должности, шаг за шагом.",
    courseTitle: "Что в полном курсе",
    course: [
      { t: "Уроков: {lessons}, примерно по 45 минут", d: "Приход на судно, собеседование в крюинге, VTS и лоцман, учения, PSC, швартовка, бункеровка, блэкаут и другое." },
      { t: "Шесть треков", d: "Для всех, палуба, машина, танкеры, офшор и камбуз — для рядовых и для офицеров." },
      { t: "Каждый урок целиком", d: "24 слова с озвучкой, 12 фраз, теория: что говорят SOLAS, STCW или MARPOL, два диалога с живыми акцентами, две темы грамматики, 20 упражнений и тест из 15 вопросов." },
      { t: "На вашем языке", d: "Перевод под каждым английским предложением и объяснение под каждым ответом: русский, украинский, польский, румынский." },
    ],
    alsoTitle: "Та же подписка открывает ещё",
    also: [
      "Полные тесты Marlins и CES на 30 вопросов с ответами и объяснениями",
      "Работу над ошибками и тексты аудирования",
      "Контакты крюингов и отклики без недельного лимита",
      "Ваше CV в PDF, картинке и Word",
    ],
    price: "От {price} в месяц — один платёж, без автопродления.",
    cta: "Открыть весь курс",
    plans: "Посмотреть тарифы",
    note: "Учебный курс SeaJobs.pro — не официальный тест Marlins и без сертификата. Мы никогда не берём деньги за работу.",
  },
  ua: {
    eyebrow: "Це був пробний урок",
    title: "Сподобалося? У повному курсі таких уроків — {lessons}, і кожен більший",
    hookLow: "У вас {pct}%. Повні уроки йдуть спокійніше й глибше: кожне слово з озвученням, більше аудіювання й пояснення під кожною відповіддю.",
    hookHigh: "{pct}% — чудово. Повні уроки ведуть далі: реальні ситуації вашої служби й посади, крок за кроком.",
    courseTitle: "Що в повному курсі",
    course: [
      { t: "Уроків: {lessons}, приблизно по 45 хвилин", d: "Прихід на судно, співбесіда в крюїнгу, VTS і лоцман, навчання, PSC, швартування, бункерування, блекаут та інше." },
      { t: "Шість треків", d: "Для всіх, палуба, машина, танкери, офшор і камбуз — для рядових і для офіцерів." },
      { t: "Кожен урок повністю", d: "24 слова з озвученням, 12 фраз, теорія: що кажуть SOLAS, STCW чи MARPOL, два діалоги зі справжніми акцентами, дві теми граматики, 20 вправ і тест із 15 питань." },
      { t: "Вашою мовою", d: "Переклад під кожним англійським реченням і пояснення під кожною відповіддю: російська, українська, польська, румунська." },
    ],
    alsoTitle: "Та сама підписка відкриває ще",
    also: [
      "Повні тести Marlins і CES на 30 питань з відповідями й поясненнями",
      "Роботу над помилками й тексти аудіювання",
      "Контакти крюїнгів і відгуки без тижневого ліміту",
      "Ваше CV у PDF, картинці й Word",
    ],
    price: "Від {price} на місяць — один платіж, без автопродовження.",
    cta: "Відкрити весь курс",
    plans: "Переглянути тарифи",
    note: "Навчальний курс SeaJobs.pro — не офіційний тест Marlins і без сертифіката. Ми ніколи не беремо гроші за роботу.",
  },
  pl: {
    eyebrow: "To była lekcja próbna",
    title: "Podobało się? Takich lekcji w pełnym kursie jest: {lessons}, a każda większa",
    hookLow: "Masz {pct}%. Pełne lekcje idą spokojniej i głębiej: każde słowo z nagraniem, więcej słuchania i wyjaśnienie pod każdą odpowiedzią.",
    hookHigh: "{pct}% — świetnie. Pełne lekcje prowadzą dalej: prawdziwe sytuacje twojego działu i stanowiska, krok po kroku.",
    courseTitle: "Co jest w pełnym kursie",
    course: [
      { t: "Lekcje: {lessons}, po około 45 minut", d: "Wejście na statek, rozmowa w agencji, VTS i pilot, ćwiczenia, PSC, cumowanie, bunkrowanie, blackout i więcej." },
      { t: "Sześć ścieżek", d: "Dla wszystkich, pokład, maszynownia, tankowce, offshore i kambuz — dla załogi szeregowej i oficerów." },
      { t: "Każda lekcja w całości", d: "24 słowa z nagraniem, 12 zwrotów, teoria: co mówią SOLAS, STCW lub MARPOL, dwa dialogi z prawdziwymi akcentami, dwa tematy gramatyki, 20 ćwiczeń i test z 15 pytań." },
      { t: "W twoim języku", d: "Tłumaczenie pod każdym angielskim zdaniem i wyjaśnienie pod każdą odpowiedzią: rosyjski, ukraiński, polski, rumuński." },
    ],
    alsoTitle: "Ta sama subskrypcja otwiera też",
    also: [
      "Pełne testy Marlins i CES z 30 pytaniami, z odpowiedziami i wyjaśnieniami",
      "Pracę nad błędami i teksty nagrań",
      "Kontakty agencji crewingowych i aplikowanie bez limitu tygodniowego",
      "Twoje CV w PDF, jako obraz i w Wordzie",
    ],
    price: "Od {price} miesięcznie — jedna płatność, bez automatycznego odnawiania.",
    cta: "Otwórz cały kurs",
    plans: "Zobacz plany",
    note: "Kurs szkoleniowy SeaJobs.pro — nie oficjalny test Marlins, bez certyfikatu. Nigdy nie bierzemy pieniędzy za pracę.",
  },
  ro: {
    eyebrow: "Aceasta a fost lecția de probă",
    title: "V-a plăcut? Lecții ca aceasta în cursul complet: {lessons}, fiecare mai mare",
    hookLow: "Ați obținut {pct}%. Lecțiile complete merg mai încet și mai în profunzime: fiecare cuvânt cu înregistrare, mai mult ascultare și o explicație sub fiecare răspuns.",
    hookHigh: "{pct}% — bravo. Lecțiile complete vă duc mai departe: situații reale din departamentul și funcția dumneavoastră, pas cu pas.",
    courseTitle: "Ce conține cursul complet",
    course: [
      { t: "Lecții: {lessons}, de circa 45 de minute", d: "Îmbarcarea, interviul la agenție, VTS și pilotul, exercițiile, PSC, legarea navei, buncherarea, blackout-ul și altele." },
      { t: "Șase trasee", d: "Pentru toți, punte, mașini, tancuri, offshore și bucătărie — pentru personal nebrevetat și ofițeri." },
      { t: "Fiecare lecție întreagă", d: "24 de cuvinte cu înregistrare, 12 expresii, teorie: ce spun SOLAS, STCW sau MARPOL, două dialoguri cu accente reale, două teme de gramatică, 20 de exerciții și un test de 15 întrebări." },
      { t: "În limba dumneavoastră", d: "Traducere sub fiecare propoziție în engleză și explicație sub fiecare răspuns: rusă, ucraineană, poloneză, română." },
    ],
    alsoTitle: "Același abonament deschide și",
    also: [
      "Teste complete Marlins și CES de 30 de întrebări, cu răspunsuri și explicații",
      "Lucrul pe greșeli și textele înregistrărilor",
      "Contactele agențiilor de crewing și aplicarea fără limită săptămânală",
      "CV-ul dumneavoastră în PDF, imagine și Word",
    ],
    price: "De la {price} pe lună — o singură plată, fără reînnoire automată.",
    cta: "Deschideți tot cursul",
    plans: "Vedeți planurile",
    note: "Curs de studiu SeaJobs.pro — nu e testul oficial Marlins, fără certificat. Nu luăm niciodată bani pentru un loc de muncă.",
  },
};

export const courseSales = (lang: string): CourseSales => COPY[lang] ?? COPY.en;

export const fillCourse = (s: string, v: { lessons?: number; pct?: number; price?: string }) =>
  s.replace("{lessons}", String(v.lessons ?? "")).replace("{pct}", String(v.pct ?? "")).replace("{price}", v.price ?? "");
