// Copy for the test trainer (/test-prep), in its own file so the five
// languages do not ride along in the site-wide dictionary. `{n}`, `{a}`,
// `{s}` are filled by the page.

export type TestPrepCopy = {
  title: string;
  lede: string;
  disclaimer: string;
  marlinsName: string;
  marlinsDesc: string;
  cesName: string;
  cesDesc: string;
  allTopics: string;
  rankTitle: string;
  deck: string;
  engine: string;
  galley: string;
  anyRank: string;
  rankChosen: string;
  sample: string;
  full: string;
  fullLock: string;
  signIn: string;
  subscribe: string;
  answered: string;
  finish: string;
  unanswered: string;
  score: string;
  marks: { excellent: string; good: string; fair: string; weak: string };
  markNote: string;
  right: string;
  wrong: string;
  skipped: string;
  explanation: string;
  /** Listening: the player before a clip's questions. */
  listen: string;
  playsLeft: string;
  noPlays: string;
  transcript: string;
  /** "Report a mistake" under a question. */
  /** Sharing a practice result. */
  share: string;
  shareText: string;
  shareNote: string;
  copyLink: string;
  copied: string;
  /** Progress per topic and the exam timer. */
  progress: string;
  progressNote: string;
  train: string;
  examMode: string;
  timeLeft: string;
  /** Work on mistakes (subscribers). */
  mistakes: string;
  mistakesNote: string;
  mistakesBtn: string;
  mistakesLock: string;
  noMistakes: string;
  report: string;
  reportPlaceholder: string;
  reportSend: string;
  reportThanks: string;
  reportRate: string;
  resultTitle: string;
  passed: string;
  notPassed: string;
  passMark: string;
  correctLbl: string;
  wrongLbl: string;
  skippedLbl: string;
  timeLbl: string;
  byTopic: string;
  teaserTitle: string;
  teaserBody: string;
  again: string;
  history: string;
  empty: string;
  loading: string;
  expired: string;
  failed: string;
};

export const TEST_PREP_COPY: Record<string, TestPrepCopy> = {
  en: {
    title: "Marlins & CES practice tests",
    lede: "Practise for the maritime English test and CES-style knowledge tests that crewing agencies ask for. Answer every question, then press “Check” — your score and mistakes appear at once.",
    disclaimer: "Practice questions written by SeaJobs.pro in the format of the tests. They are not the official Marlins or CES questions, and the mark is a practice mark, not an official result.",
    marlinsName: "Marlins (maritime English)",
    marlinsDesc: "Grammar, maritime vocabulary, reading, listening and radio communication (SMCP).",
    cesName: "CES (professional knowledge)",
    cesDesc: "By rank, from cadet to Master and Chief Engineer, with fitter, electrician and cook: COLREG, navigation, cargo, stability, GMDSS, safety, first aid, MARPOL, ISM/ISPS, engines, electrical, galley.",
    allTopics: "All topics",
    rankTitle: "CES test for your rank",
    deck: "Deck",
    engine: "Engine",
    galley: "Galley",
    anyRank: "No rank chosen: questions for every rank. Choose yours to get the questions an AB, an officer or an engineer is asked.",
    rankChosen: "Test for {rank}: only the questions for this rank.",
    sample: "Free practice — {n} questions",
    full: "Full test — {n} questions",
    fullLock: "The full test, the right answers and the explanations come with a subscription.",
    signIn: "Sign in",
    subscribe: "Subscribe",
    answered: "Answered {a} of {n}",
    finish: "Check my answers",
    unanswered: "Some questions are not answered. Check anyway?",
    score: "{s} of {n} correct",
    marks: { excellent: "Excellent", good: "Good", fair: "Needs practice", weak: "Not ready yet" },
    markNote: "Practice mark: 85%+ excellent, 70%+ good, 50%+ needs practice.",
    right: "Correct",
    wrong: "Wrong",
    skipped: "No answer",
    explanation: "Why",
    listen: "Listen to the recording",
    playsLeft: "plays left: {n}",
    noPlays: "You have heard it twice — answer from memory, as in the real test.",
    transcript: "What was said",
    share: "Share the result",
    shareText: "I scored {p}% on a maritime practice test on SeaJobs.pro. Can you beat it?",
    shareNote: "The link shows a practice score — not an official result.",
    copyLink: "Copy link",
    copied: "Copied",
    progress: "Your progress by topic",
    progressNote: "The share of right answers among the questions you have taken, by your latest answer to each. Weakest first.",
    train: "Practise",
    examMode: "Exam mode: a timer, {s} seconds a question, and the test is checked when time runs out",
    timeLeft: "Time left",
    mistakes: "Work on your mistakes",
    mistakesNote: "A test made only of the questions you last answered wrong in your recent tests — until you get them right.",
    mistakesBtn: "Start",
    mistakesLock: "Comes with a subscription.",
    noMistakes: "No mistakes to work on — every question you took was answered right the last time.",
    report: "Report a mistake",
    reportPlaceholder: "What is wrong with this question or its answer?",
    reportSend: "Send",
    reportThanks: "Thank you — we will check this question.",
    reportRate: "Too many reports from you this hour. Please try later.",
    resultTitle: "Test result",
    passed: "PASSED",
    notPassed: "NOT PASSED",
    passMark: "Practice pass mark: {p}%",
    correctLbl: "Correct",
    wrongLbl: "Wrong",
    skippedLbl: "Skipped",
    timeLbl: "Time",
    byTopic: "Result by topic",
    teaserTitle: "See the right answers and why",
    teaserBody: "With a subscription every question shows the correct answer and a short explanation, and the full 30-question tests open.",
    again: "Take another test",
    history: "Your last results",
    empty: "Questions for this topic are being prepared. Try another topic.",
    loading: "Loading…",
    expired: "This test expired. Start a new one.",
    failed: "Something went wrong. Try again.",
  },
  ru: {
    title: "Тесты Marlins и CES — тренажёр",
    lede: "Подготовка к тесту по морскому английскому и тестам на знания в формате CES, которые требуют крюинги. Ответьте на все вопросы и нажмите «Проверить» — оценка и ошибки появятся сразу.",
    disclaimer: "Тренировочные вопросы составлены SeaJobs.pro в формате тестов. Это не официальные вопросы Marlins или CES, а оценка — тренировочная, не официальный результат.",
    marlinsName: "Marlins (морской английский)",
    marlinsDesc: "Грамматика, морская лексика, чтение, аудирование и радиосвязь (SMCP).",
    cesName: "CES (профессиональные знания)",
    cesDesc: "По должностям — от Deck Cadet и Engine Cadet до Master и Chief Engineer, а также Fitter, Electrician и Cook: МППСС, навигация, груз, остойчивость, ГМССБ, безопасность, медпомощь, MARPOL, ISM/ISPS, двигатели, электрика, камбуз.",
    allTopics: "Все темы",
    rankTitle: "Тест CES по вашей должности",
    deck: "Палуба",
    engine: "Машина",
    galley: "Камбуз",
    anyRank: "Должность не выбрана: вопросы для всех должностей. Выберите свою — у AB и у Chief Officer вопросы разные.",
    rankChosen: "Тест для должности «{rank}»: только вопросы для неё.",
    sample: "Бесплатная тренировка — {n} вопросов",
    full: "Полный тест — {n} вопросов",
    fullLock: "Полный тест, правильные ответы и объяснения — с подпиской.",
    signIn: "Войти",
    subscribe: "Оформить подписку",
    answered: "Отвечено {a} из {n}",
    finish: "Проверить ответы",
    unanswered: "Не на все вопросы есть ответ. Всё равно проверить?",
    score: "{s} из {n} правильно",
    marks: { excellent: "Отлично", good: "Хорошо", fair: "Нужно потренироваться", weak: "Пока не готовы" },
    markNote: "Тренировочная оценка: от 85% — отлично, от 70% — хорошо, от 50% — нужно потренироваться.",
    right: "Верно",
    wrong: "Неверно",
    skipped: "Нет ответа",
    explanation: "Почему",
    listen: "Прослушайте запись",
    playsLeft: "осталось прослушиваний: {n}",
    noPlays: "Запись прослушана дважды — отвечайте по памяти, как на настоящем тесте.",
    transcript: "Что звучало",
    share: "Поделиться результатом",
    shareText: "Я набрал {p}% в морском тренировочном тесте на SeaJobs.pro. Сможешь лучше?",
    shareNote: "По ссылке видно тренировочный результат — не официальный.",
    copyLink: "Скопировать ссылку",
    copied: "Скопировано",
    progress: "Ваш прогресс по темам",
    progressNote: "Доля верных ответов среди пройденных вопросов — по последнему ответу на каждый. Слабые темы сверху.",
    train: "Тренировать",
    examMode: "Режим экзамена: таймер, {s} секунд на вопрос, по окончании времени тест проверяется сам",
    timeLeft: "Осталось времени",
    mistakes: "Работа над ошибками",
    mistakesNote: "Тест только из тех вопросов, на которые вы в последний раз ответили неверно, — пока не ответите правильно.",
    mistakesBtn: "Начать",
    mistakesLock: "Доступно с подпиской.",
    noMistakes: "Ошибок для работы нет — на все пройденные вопросы последний ответ был верным.",
    report: "Сообщить об ошибке",
    reportPlaceholder: "Что не так с вопросом или ответом?",
    reportSend: "Отправить",
    reportThanks: "Спасибо — мы проверим этот вопрос.",
    reportRate: "Слишком много сообщений за час. Попробуйте позже.",
    resultTitle: "Результат теста",
    passed: "СДАН",
    notPassed: "НЕ СДАН",
    passMark: "Проходной балл тренировки: {p}%",
    correctLbl: "Верно",
    wrongLbl: "Неверно",
    skippedLbl: "Пропущено",
    timeLbl: "Время",
    byTopic: "Результат по темам",
    teaserTitle: "Посмотреть правильные ответы и объяснения",
    teaserBody: "С подпиской у каждого вопроса видно правильный ответ и короткое объяснение, и открываются полные тесты на 30 вопросов.",
    again: "Пройти ещё тест",
    history: "Ваши последние результаты",
    empty: "Вопросы по этой теме готовятся. Выберите другую тему.",
    loading: "Загрузка…",
    expired: "Время теста истекло. Начните новый.",
    failed: "Что-то пошло не так. Попробуйте ещё раз.",
  },
  ua: {
    title: "Тести Marlins і CES — тренажер",
    lede: "Підготовка до тесту з морської англійської та тестів на знання у форматі CES, яких вимагають крюїнги. Дайте відповідь на всі питання й натисніть «Перевірити» — оцінка та помилки з’являться одразу.",
    disclaimer: "Тренувальні питання складені SeaJobs.pro у форматі тестів. Це не офіційні питання Marlins або CES, а оцінка — тренувальна, не офіційний результат.",
    marlinsName: "Marlins (морська англійська)",
    marlinsDesc: "Граматика, морська лексика, читання, аудіювання та радіозв’язок (SMCP).",
    cesName: "CES (професійні знання)",
    cesDesc: "За посадами — від Deck Cadet і Engine Cadet до Master і Chief Engineer, а також Fitter, Electrician і Cook: МППЗС, навігація, вантаж, остійність, ГМЗЛБ, безпека, медична допомога, MARPOL, ISM/ISPS, двигуни, електрика, камбуз.",
    allTopics: "Усі теми",
    rankTitle: "Тест CES за вашою посадою",
    deck: "Палуба",
    engine: "Машина",
    galley: "Камбуз",
    anyRank: "Посаду не обрано: питання для всіх посад. Оберіть свою — у AB і Chief Officer питання різні.",
    rankChosen: "Тест для посади «{rank}»: лише питання для неї.",
    sample: "Безкоштовне тренування — {n} питань",
    full: "Повний тест — {n} питань",
    fullLock: "Повний тест, правильні відповіді та пояснення — з підпискою.",
    signIn: "Увійти",
    subscribe: "Оформити підписку",
    answered: "Відповідено {a} з {n}",
    finish: "Перевірити відповіді",
    unanswered: "Не на всі питання є відповідь. Все одно перевірити?",
    score: "{s} з {n} правильно",
    marks: { excellent: "Відмінно", good: "Добре", fair: "Треба потренуватися", weak: "Поки не готові" },
    markNote: "Тренувальна оцінка: від 85% — відмінно, від 70% — добре, від 50% — треба потренуватися.",
    right: "Правильно",
    wrong: "Неправильно",
    skipped: "Немає відповіді",
    explanation: "Чому",
    listen: "Прослухайте запис",
    playsLeft: "залишилось прослуховувань: {n}",
    noPlays: "Запис прослухано двічі — відповідайте з пам'яті, як на справжньому тесті.",
    transcript: "Що звучало",
    share: "Поділитися результатом",
    shareText: "Я набрав {p}% у морському тренувальному тесті на SeaJobs.pro. Зможеш краще?",
    shareNote: "За посиланням видно тренувальний результат — не офіційний.",
    copyLink: "Скопіювати посилання",
    copied: "Скопійовано",
    progress: "Ваш прогрес за темами",
    progressNote: "Частка правильних відповідей серед пройдених питань — за останньою відповіддю на кожне. Слабкі теми зверху.",
    train: "Тренувати",
    examMode: "Режим іспиту: таймер, {s} секунд на питання, після закінчення часу тест перевіряється сам",
    timeLeft: "Залишилось часу",
    mistakes: "Робота над помилками",
    mistakesNote: "Тест лише з тих питань, на які ви востаннє відповіли неправильно, — доки не відповісте правильно.",
    mistakesBtn: "Почати",
    mistakesLock: "Доступно з підпискою.",
    noMistakes: "Помилок для роботи немає — на всі пройдені питання остання відповідь була правильною.",
    report: "Повідомити про помилку",
    reportPlaceholder: "Що не так із питанням або відповіддю?",
    reportSend: "Надіслати",
    reportThanks: "Дякуємо — ми перевіримо це питання.",
    reportRate: "Забагато повідомлень за годину. Спробуйте пізніше.",
    resultTitle: "Результат тесту",
    passed: "СКЛАДЕНО",
    notPassed: "НЕ СКЛАДЕНО",
    passMark: "Прохідний бал тренування: {p}%",
    correctLbl: "Правильно",
    wrongLbl: "Неправильно",
    skippedLbl: "Пропущено",
    timeLbl: "Час",
    byTopic: "Результат за темами",
    teaserTitle: "Побачити правильні відповіді та пояснення",
    teaserBody: "З підпискою в кожного питання видно правильну відповідь і коротке пояснення, а також відкриваються повні тести на 30 питань.",
    again: "Пройти ще тест",
    history: "Ваші останні результати",
    empty: "Питання з цієї теми готуються. Оберіть іншу тему.",
    loading: "Завантаження…",
    expired: "Час тесту минув. Почніть новий.",
    failed: "Щось пішло не так. Спробуйте ще раз.",
  },
  pl: {
    title: "Testy Marlins i CES — trening",
    lede: "Przygotowanie do testu z angielskiego morskiego i testów wiedzy w formacie CES, których wymagają crewingi. Odpowiedz na wszystkie pytania i naciśnij „Sprawdź” — wynik i błędy pojawią się od razu.",
    disclaimer: "Pytania treningowe przygotowane przez SeaJobs.pro w formacie testów. To nie są oficjalne pytania Marlins ani CES, a ocena jest treningowa, nie oficjalnym wynikiem.",
    marlinsName: "Marlins (angielski morski)",
    marlinsDesc: "Gramatyka, słownictwo morskie, czytanie, słuchanie i łączność radiowa (SMCP).",
    cesName: "CES (wiedza zawodowa)",
    cesDesc: "Według stanowisk — od Deck Cadet i Engine Cadet po Master i Chief Engineer, także Fitter, Electrician i Cook: MPDM, nawigacja, ładunek, stateczność, GMDSS, bezpieczeństwo, pierwsza pomoc, MARPOL, ISM/ISPS, silniki, elektryka, kuchnia.",
    allTopics: "Wszystkie tematy",
    rankTitle: "Test CES dla twojego stanowiska",
    deck: "Pokład",
    engine: "Maszyna",
    galley: "Kuchnia",
    anyRank: "Nie wybrano stanowiska: pytania dla wszystkich. Wybierz swoje — AB i starszy oficer dostają inne pytania.",
    rankChosen: "Test dla stanowiska „{rank}”: tylko pytania dla niego.",
    sample: "Darmowy trening — {n} pytań",
    full: "Pełny test — {n} pytań",
    fullLock: "Pełny test, poprawne odpowiedzi i wyjaśnienia — z subskrypcją.",
    signIn: "Zaloguj się",
    subscribe: "Wykup subskrypcję",
    answered: "Odpowiedziano {a} z {n}",
    finish: "Sprawdź odpowiedzi",
    unanswered: "Nie na wszystkie pytania jest odpowiedź. Sprawdzić mimo to?",
    score: "{s} z {n} poprawnie",
    marks: { excellent: "Świetnie", good: "Dobrze", fair: "Potrzeba treningu", weak: "Jeszcze nie gotowy" },
    markNote: "Ocena treningowa: od 85% świetnie, od 70% dobrze, od 50% potrzeba treningu.",
    right: "Dobrze",
    wrong: "Źle",
    skipped: "Brak odpowiedzi",
    explanation: "Dlaczego",
    listen: "Posłuchaj nagrania",
    playsLeft: "pozostało odtworzeń: {n}",
    noPlays: "Nagranie odtworzono dwa razy — odpowiadaj z pamięci, jak na prawdziwym teście.",
    transcript: "Co było powiedziane",
    share: "Udostępnij wynik",
    shareText: "Mam {p}% w morskim teście treningowym na SeaJobs.pro. Pobijesz to?",
    shareNote: "Link pokazuje wynik treningowy — nie oficjalny.",
    copyLink: "Kopiuj link",
    copied: "Skopiowano",
    progress: "Twój postęp według tematów",
    progressNote: "Odsetek poprawnych odpowiedzi wśród rozwiązanych pytań — według ostatniej odpowiedzi na każde. Najsłabsze tematy na górze.",
    train: "Ćwicz",
    examMode: "Tryb egzaminu: zegar, {s} sekund na pytanie, po upływie czasu test sprawdza się sam",
    timeLeft: "Pozostały czas",
    mistakes: "Praca nad błędami",
    mistakesNote: "Test tylko z pytań, na które ostatnio odpowiedziałeś źle — aż odpowiesz dobrze.",
    mistakesBtn: "Zacznij",
    mistakesLock: "Dostępne z subskrypcją.",
    noMistakes: "Brak błędów do poprawy — ostatnia odpowiedź na każde pytanie była poprawna.",
    report: "Zgłoś błąd",
    reportPlaceholder: "Co jest nie tak z pytaniem lub odpowiedzią?",
    reportSend: "Wyślij",
    reportThanks: "Dziękujemy — sprawdzimy to pytanie.",
    reportRate: "Zbyt wiele zgłoszeń w tej godzinie. Spróbuj później.",
    resultTitle: "Wynik testu",
    passed: "ZALICZONY",
    notPassed: "NIEZALICZONY",
    passMark: "Próg zaliczenia treningu: {p}%",
    correctLbl: "Dobrze",
    wrongLbl: "Źle",
    skippedLbl: "Pominięte",
    timeLbl: "Czas",
    byTopic: "Wynik według tematów",
    teaserTitle: "Zobacz poprawne odpowiedzi i wyjaśnienia",
    teaserBody: "Z subskrypcją każde pytanie pokazuje poprawną odpowiedź i krótkie wyjaśnienie, a pełne testy z 30 pytaniami są otwarte.",
    again: "Zrób kolejny test",
    history: "Twoje ostatnie wyniki",
    empty: "Pytania z tego tematu są w przygotowaniu. Wybierz inny temat.",
    loading: "Ładowanie…",
    expired: "Czas testu minął. Zacznij nowy.",
    failed: "Coś poszło nie tak. Spróbuj ponownie.",
  },
  ro: {
    title: "Teste Marlins și CES — antrenament",
    lede: "Pregătire pentru testul de engleză maritimă și testele de cunoștințe în format CES cerute de agențiile de crewing. Răspunde la toate întrebările și apasă „Verifică” — nota și greșelile apar imediat.",
    disclaimer: "Întrebări de antrenament scrise de SeaJobs.pro în formatul testelor. Nu sunt întrebările oficiale Marlins sau CES, iar nota este de antrenament, nu un rezultat oficial.",
    marlinsName: "Marlins (engleză maritimă)",
    marlinsDesc: "Gramatică, vocabular maritim, citire, ascultare și comunicații radio (SMCP).",
    cesName: "CES (cunoștințe profesionale)",
    cesDesc: "Pe funcții — de la Deck Cadet și Engine Cadet la Master și Chief Engineer, plus Fitter, Electrician și Cook: COLREG, navigație, marfă, stabilitate, GMDSS, siguranță, prim ajutor, MARPOL, ISM/ISPS, motoare, electrică, bucătărie.",
    allTopics: "Toate temele",
    rankTitle: "Test CES pentru funcția ta",
    deck: "Punte",
    engine: "Mașini",
    galley: "Bucătărie",
    anyRank: "Nicio funcție aleasă: întrebări pentru toate funcțiile. Alege-o pe a ta — un AB și un ofițer șef primesc întrebări diferite.",
    rankChosen: "Test pentru funcția „{rank}”: doar întrebările pentru ea.",
    sample: "Antrenament gratuit — {n} întrebări",
    full: "Test complet — {n} întrebări",
    fullLock: "Testul complet, răspunsurile corecte și explicațiile vin cu abonamentul.",
    signIn: "Autentificare",
    subscribe: "Abonează-te",
    answered: "Răspuns la {a} din {n}",
    finish: "Verifică răspunsurile",
    unanswered: "Nu ai răspuns la toate întrebările. Verifici oricum?",
    score: "{s} din {n} corecte",
    marks: { excellent: "Excelent", good: "Bine", fair: "Mai e nevoie de exercițiu", weak: "Încă nu ești pregătit" },
    markNote: "Notă de antrenament: de la 85% excelent, de la 70% bine, de la 50% mai e nevoie de exercițiu.",
    right: "Corect",
    wrong: "Greșit",
    skipped: "Fără răspuns",
    explanation: "De ce",
    listen: "Ascultați înregistrarea",
    playsLeft: "ascultări rămase: {n}",
    noPlays: "Ați ascultat de două ori — răspundeți din memorie, ca la testul real.",
    transcript: "Ce s-a spus",
    share: "Distribuie rezultatul",
    shareText: "Am obținut {p}% la un test maritim de antrenament pe SeaJobs.pro. Poți mai bine?",
    shareNote: "Linkul arată un scor de antrenament — nu un rezultat oficial.",
    copyLink: "Copiază linkul",
    copied: "Copiat",
    progress: "Progresul tău pe teme",
    progressNote: "Procentul răspunsurilor corecte la întrebările rezolvate — după ultimul răspuns la fiecare. Temele slabe primele.",
    train: "Exersează",
    examMode: "Mod examen: cronometru, {s} secunde pe întrebare; la final testul se verifică singur",
    timeLeft: "Timp rămas",
    mistakes: "Lucrul pe greșeli",
    mistakesNote: "Un test doar din întrebările la care ați răspuns greșit ultima dată — până le răspundeți corect.",
    mistakesBtn: "Începe",
    mistakesLock: "Disponibil cu abonament.",
    noMistakes: "Nu sunt greșeli de lucrat — ultimul răspuns la fiecare întrebare a fost corect.",
    report: "Raportează o greșeală",
    reportPlaceholder: "Ce nu este în regulă cu întrebarea sau răspunsul?",
    reportSend: "Trimite",
    reportThanks: "Mulțumim — vom verifica această întrebare.",
    reportRate: "Prea multe raportări în această oră. Încercați mai târziu.",
    resultTitle: "Rezultatul testului",
    passed: "PROMOVAT",
    notPassed: "NEPROMOVAT",
    passMark: "Pragul de promovare la antrenament: {p}%",
    correctLbl: "Corecte",
    wrongLbl: "Greșite",
    skippedLbl: "Sărite",
    timeLbl: "Timp",
    byTopic: "Rezultat pe teme",
    teaserTitle: "Vezi răspunsurile corecte și explicațiile",
    teaserBody: "Cu abonament, fiecare întrebare arată răspunsul corect și o scurtă explicație, iar testele complete de 30 de întrebări sunt deschise.",
    again: "Încă un test",
    history: "Ultimele tale rezultate",
    empty: "Întrebările pentru această temă sunt în pregătire. Alege altă temă.",
    loading: "Se încarcă…",
    expired: "Timpul testului a expirat. Începe unul nou.",
    failed: "Ceva n-a mers. Încearcă din nou.",
  },
};
