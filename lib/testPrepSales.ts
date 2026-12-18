// The subscription pitch of the test trainer (18 December 2026, the owner's
// wish: "after the free test, a block that makes them want to subscribe; the
// full test button leads to a page that says it comes with the subscription").
// Shown under a free test's result (TestPrepClient) and on /test-prep/full.
//
// Every perk must stay true to what the trainer does: full tests of
// FULL_SIZE questions with no limit, the answer and explanation of every
// question (in the reader's language, lib/testPrepTranslate.ts), work on
// mistakes, transcripts of the listening clips, the question bank ("600+" is
// a floor of the live count, 669 on the day), the whole English course.
// `{price}` is filled from subPrice(SUB_FROM); `{n}` with FULL_SIZE,
// `{sample}` with SAMPLE_SIZE, `{pct}` with the reader's score.

export type SalesCopy = {
  eyebrow: string;
  title: string;
  hookLow: string;
  hookHigh: string;
  perks: { t: string; d: string }[];
  bonus: string;
  price: string;
  cta: string;
  plans: string;
  note: string;
  // /test-prep/full
  pageTitle: string;
  pageLede: string;
  pageFree: string;
  pageFreeBtn: string;
  metaTitle: string;
  metaDesc: string;
};

const COPY: Record<string, SalesCopy> = {
  en: {
    eyebrow: "Full access",
    title: "Pass it the first time — train on the real format",
    hookLow: "You scored {pct}%. The pass line is 70%, and the shortest way there is full tests with every mistake explained.",
    hookHigh: "{pct}% — a good start. Crewing agencies look at the percentage, so lock it in on full tests.",
    perks: [
      { t: "Full {n}-question tests — as many times as you like", d: "The same length as a real test, for your rank: from Deck Cadet to Master and Chief Engineer." },
      { t: "The right answer and why — for every question", d: "A short explanation in your language, so you understand the rule instead of memorising letters." },
      { t: "Work on mistakes in one click", d: "A test made only of the questions you got wrong, until you get them right." },
      { t: "Listening with the transcript", d: "Play the recording again and read what was said: real accents, VTS, pilots, briefings." },
      { t: "600+ questions", d: "Marlins, CES, SMCP, COLREG, MARPOL, stability, the engine room, the galley." },
      { t: "The whole maritime English course", d: "Every lesson, not only the first one: words with audio, dialogues, grammar and tests." },
    ],
    bonus: "Plus everything else in the subscription: crewing contacts and applying with no weekly limit, your CV in PDF and Word.",
    price: "From {price} a month — one payment, no auto-renewal.",
    cta: "Open the full tests",
    plans: "See the plans",
    note: "Practice questions written by SeaJobs.pro — not the official Marlins or CES questions. We never take money for a job.",
    pageTitle: "The full {n}-question test comes with the subscription",
    pageLede: "The free test is {sample} questions. The full one is {n}, as long as the real thing, and with a subscription you see the right answer and an explanation for every question. Here is what you get:",
    pageFree: "Not ready yet? Take the free {sample}-question test first.",
    pageFreeBtn: "Free {sample}-question test",
    metaTitle: "Full Marlins & CES practice tests — SeaJobs.pro subscription",
    metaDesc: "Full 30-question Marlins and CES practice tests with answers and explanations, work on mistakes, listening transcripts and 600+ questions.",
  },
  ru: {
    eyebrow: "Полный доступ",
    title: "Сдайте с первого раза — тренируйтесь как на настоящем тесте",
    hookLow: "У вас {pct}%. Проходной — 70%, и самый короткий путь к нему — полные тесты с разбором каждой ошибки.",
    hookHigh: "{pct}% — хорошее начало. Крюинги смотрят на процент, закрепите его на полных тестах.",
    perks: [
      { t: "Полные тесты на {n} вопросов — сколько угодно раз", d: "Как настоящий тест по объёму и по вашей должности: от Deck Cadet до Master и Chief Engineer." },
      { t: "Правильный ответ и почему — к каждому вопросу", d: "Короткое объяснение на вашем языке: вы понимаете правило, а не зубрите буквы." },
      { t: "Работа над ошибками в один клик", d: "Тест только из вопросов, где вы ошиблись, — пока не ответите верно." },
      { t: "Аудирование с текстом", d: "Переслушайте запись и прочитайте, что звучало: реальные акценты, VTS, лоцманы, брифинги." },
      { t: "Больше 600 вопросов", d: "Marlins, CES, SMCP, МППСС, MARPOL, остойчивость, машина, камбуз." },
      { t: "Весь курс морского английского", d: "Все уроки, а не только первый: слова с озвучкой, диалоги, грамматика и тесты." },
    ],
    bonus: "И всё остальное из подписки: контакты крюингов и отклики без недельного лимита, CV в PDF и Word.",
    price: "От {price} в месяц — один платёж, без автопродления.",
    cta: "Открыть полные тесты",
    plans: "Посмотреть тарифы",
    note: "Тренировочные вопросы составлены SeaJobs.pro — это не официальные вопросы Marlins или CES. Денег за работу мы не берём никогда.",
    pageTitle: "Полный тест на {n} вопросов — по подписке",
    pageLede: "Бесплатный тест — {sample} вопросов. Полный — {n}, как настоящий, и с подпиской у каждого вопроса видно правильный ответ и объяснение. Вот что вы получаете:",
    pageFree: "Ещё не готовы? Сначала пройдите бесплатный тест на {sample} вопросов.",
    pageFreeBtn: "Бесплатный тест на {sample} вопросов",
    metaTitle: "Полные тесты Marlins и CES — подписка SeaJobs.pro",
    metaDesc: "Полные тренировочные тесты Marlins и CES на 30 вопросов с ответами и объяснениями, работа над ошибками, тексты аудирования и больше 600 вопросов.",
  },
  ua: {
    eyebrow: "Повний доступ",
    title: "Складіть з першого разу — тренуйтеся як на справжньому тесті",
    hookLow: "У вас {pct}%. Прохідний — 70%, і найкоротший шлях до нього — повні тести з розбором кожної помилки.",
    hookHigh: "{pct}% — гарний початок. Крюїнги дивляться на відсоток, закріпіть його на повних тестах.",
    perks: [
      { t: "Повні тести на {n} питань — скільки завгодно разів", d: "Як справжній тест за обсягом і за вашою посадою: від Deck Cadet до Master і Chief Engineer." },
      { t: "Правильна відповідь і чому — до кожного питання", d: "Коротке пояснення вашою мовою: ви розумієте правило, а не зубрите літери." },
      { t: "Робота над помилками в один клік", d: "Тест лише з питань, де ви помилилися, — доки не відповісте правильно." },
      { t: "Аудіювання з текстом", d: "Переслухайте запис і прочитайте, що звучало: справжні акценти, VTS, лоцмани, брифінги." },
      { t: "Понад 600 питань", d: "Marlins, CES, SMCP, МППЗС, MARPOL, остійність, машина, камбуз." },
      { t: "Увесь курс морської англійської", d: "Усі уроки, а не лише перший: слова з озвученням, діалоги, граматика й тести." },
    ],
    bonus: "І все інше з підписки: контакти крюїнгів і відгуки без тижневого ліміту, CV у PDF і Word.",
    price: "Від {price} на місяць — один платіж, без автопродовження.",
    cta: "Відкрити повні тести",
    plans: "Переглянути тарифи",
    note: "Тренувальні питання склав SeaJobs.pro — це не офіційні питання Marlins чи CES. Грошей за роботу ми не беремо ніколи.",
    pageTitle: "Повний тест на {n} питань — за підпискою",
    pageLede: "Безкоштовний тест — {sample} питань. Повний — {n}, як справжній, і з підпискою в кожного питання видно правильну відповідь і пояснення. Ось що ви отримуєте:",
    pageFree: "Ще не готові? Спершу пройдіть безкоштовний тест на {sample} питань.",
    pageFreeBtn: "Безкоштовний тест на {sample} питань",
    metaTitle: "Повні тести Marlins і CES — підписка SeaJobs.pro",
    metaDesc: "Повні тренувальні тести Marlins і CES на 30 питань із відповідями й поясненнями, робота над помилками, тексти аудіювання та понад 600 питань.",
  },
  pl: {
    eyebrow: "Pełny dostęp",
    title: "Zdaj za pierwszym razem — ćwicz jak na prawdziwym teście",
    hookLow: "Masz {pct}%. Próg to 70%, a najkrótsza droga do niego to pełne testy z omówieniem każdego błędu.",
    hookHigh: "{pct}% — dobry początek. Agencje crewingowe patrzą na procent, utrwal go na pełnych testach.",
    perks: [
      { t: "Pełne testy po {n} pytań — ile tylko chcesz", d: "Długość jak w prawdziwym teście i pod Twoje stanowisko: od Deck Cadet do Master i Chief Engineer." },
      { t: "Poprawna odpowiedź i dlaczego — przy każdym pytaniu", d: "Krótkie wyjaśnienie w Twoim języku: rozumiesz zasadę, zamiast uczyć się liter na pamięć." },
      { t: "Praca nad błędami jednym kliknięciem", d: "Test tylko z pytań, na które odpowiedziałeś źle — aż odpowiesz dobrze." },
      { t: "Słuchanie z tekstem", d: "Odsłuchaj nagranie jeszcze raz i przeczytaj, co padło: prawdziwe akcenty, VTS, piloci, odprawy." },
      { t: "Ponad 600 pytań", d: "Marlins, CES, SMCP, MPDM, MARPOL, stateczność, maszynownia, kuchnia." },
      { t: "Cały kurs angielskiego morskiego", d: "Wszystkie lekcje, nie tylko pierwsza: słówka z nagraniami, dialogi, gramatyka i testy." },
    ],
    bonus: "Do tego wszystko inne z subskrypcji: kontakty agencji i aplikowanie bez tygodniowego limitu, CV w PDF i Word.",
    price: "Od {price} miesięcznie — jedna płatność, bez automatycznego odnawiania.",
    cta: "Odblokuj pełne testy",
    plans: "Zobacz plany",
    note: "Pytania treningowe przygotował SeaJobs.pro — to nie są oficjalne pytania Marlins ani CES. Nigdy nie bierzemy pieniędzy za pracę.",
    pageTitle: "Pełny test z {n} pytaniami — w subskrypcji",
    pageLede: "Darmowy test to {sample} pytań. Pełny ma {n}, jak prawdziwy, a z subskrypcją przy każdym pytaniu widzisz poprawną odpowiedź i wyjaśnienie. Oto co dostajesz:",
    pageFree: "Jeszcze nie teraz? Zacznij od darmowego testu z {sample} pytaniami.",
    pageFreeBtn: "Darmowy test — {sample} pytań",
    metaTitle: "Pełne testy Marlins i CES — subskrypcja SeaJobs.pro",
    metaDesc: "Pełne testy treningowe Marlins i CES po 30 pytań z odpowiedziami i wyjaśnieniami, praca nad błędami, teksty nagrań i ponad 600 pytań.",
  },
  ro: {
    eyebrow: "Acces complet",
    title: "Treci din prima — exersează ca la testul adevărat",
    hookLow: "Ai {pct}%. Pragul e 70%, iar drumul cel mai scurt până acolo sunt testele complete cu explicația fiecărei greșeli.",
    hookHigh: "{pct}% — un început bun. Agențiile de crewing se uită la procent, consolidează-l pe testele complete.",
    perks: [
      { t: "Teste complete de {n} întrebări — de câte ori vrei", d: "Cât un test adevărat și pentru funcția ta: de la Deck Cadet la Master și Chief Engineer." },
      { t: "Răspunsul corect și de ce — la fiecare întrebare", d: "O explicație scurtă în limba ta: înțelegi regula, nu înveți litere pe de rost." },
      { t: "Lucru pe greșeli dintr-un clic", d: "Un test doar din întrebările la care ai greșit, până răspunzi corect." },
      { t: "Ascultare cu textul", d: "Ascultă din nou înregistrarea și citește ce s-a spus: accente reale, VTS, piloți, briefinguri." },
      { t: "Peste 600 de întrebări", d: "Marlins, CES, SMCP, COLREG, MARPOL, stabilitate, sala mașinilor, bucătăria." },
      { t: "Tot cursul de engleză maritimă", d: "Toate lecțiile, nu doar prima: cuvinte cu audio, dialoguri, gramatică și teste." },
    ],
    bonus: "Plus tot restul din abonament: contactele agențiilor și aplicarea fără limită săptămânală, CV-ul în PDF și Word.",
    price: "De la {price} pe lună — o singură plată, fără reînnoire automată.",
    cta: "Deschide testele complete",
    plans: "Vezi planurile",
    note: "Întrebări de antrenament scrise de SeaJobs.pro — nu sunt întrebările oficiale Marlins sau CES. Nu luăm niciodată bani pentru un loc de muncă.",
    pageTitle: "Testul complet de {n} întrebări vine cu abonamentul",
    pageLede: "Testul gratuit are {sample} întrebări. Cel complet are {n}, cât unul adevărat, iar cu abonament vezi la fiecare întrebare răspunsul corect și explicația. Iată ce primești:",
    pageFree: "Nu ești gata încă? Începe cu testul gratuit de {sample} întrebări.",
    pageFreeBtn: "Test gratuit de {sample} întrebări",
    metaTitle: "Teste complete Marlins și CES — abonament SeaJobs.pro",
    metaDesc: "Teste complete de antrenament Marlins și CES de 30 de întrebări cu răspunsuri și explicații, lucru pe greșeli, textele înregistrărilor și peste 600 de întrebări.",
  },
};

export function testPrepSales(lang: string): SalesCopy {
  return COPY[lang] ?? COPY.en;
}

export function fillSales(s: string, v: Record<string, string | number>): string {
  return s.replace(/\{(\w+)\}/g, (m, k) => (k in v ? String(v[k]) : m));
}
