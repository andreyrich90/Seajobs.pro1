import type { Lang } from "@/lib/langs";

// Copy for /english-course and its lessons, one language picked per page on
// the server. Lesson content itself lives in course_lessons (lib/course.ts).

export type CourseCopy = {
  metaTitle: string;
  metaDesc: string;
  h1: string;
  lede: string;
  inside: { t: string; d: string }[];
  trialBadge: string;
  startTrial: string;
  minutes: string;
  planTitle: string;
  module: string;
  soon: string;
  free: string;
  note: string;
  // lesson
  back: string;
  steps: [string, string, string, string, string];
  next: string;
  prev: string;
  goalsTitle: string;
  tapHint: string;
  example: string;
  listenAll: string;
  scene: string;
  playDialogue: string;
  slower: string;
  normal: string;
  showText: string;
  hideText: string;
  questions: string;
  right: string;
  wrong: string;
  examples: string;
  practiceIntro: string;
  listenPrompt: string;
  orderPrompt: string;
  reset: string;
  check: string;
  testIntro: string;
  checkTest: string;
  unanswered: string;
  resultTitle: string;
  score: string;
  great: string;
  good: string;
  more: string;
  wantMore: string;
  thanks: string;
  subLine: string;
  subBtn: string;
  marlinsBtn: string;
  again: string;
  noAudio: string;
  browserVoice: string;
  back5: string;
  fwd5: string;
  seek: string;
  trShow: string;
  trHide: string;
};

export const COURSE_COPY: Record<Lang, CourseCopy> = {
  en: {
    metaTitle: "Maritime English course with audio — free trial lesson | SeaJobs.pro",
    metaDesc: "Maritime English for seafarers: words with pronunciation, listening with real accents, the grammar the Marlins test checks and a short test. Try the first lesson free.",
    h1: "Maritime English course",
    lede: "Short lessons built around life on board: words you hear, conversations with real accents, the grammar the Marlins test checks, and a test at the end. 20 minutes a lesson.",
    inside: [
      { t: "Words with sound", d: "Tap any word to hear it and see how it is read." },
      { t: "Listening", d: "Scenes on board with Filipino, Indian, British and Eastern European voices." },
      { t: "Grammar for Marlins", d: "One rule a lesson, explained in your language, with examples." },
      { t: "Practice and a test", d: "Listen-and-choose, fill the gap, build the sentence, then a mini-test." },
    ],
    trialBadge: "Free trial lesson",
    startTrial: "Start the trial lesson",
    minutes: "≈ 20 min",
    planTitle: "Course plan",
    module: "Module",
    soon: "in preparation",
    free: "free",
    note: "A SeaJobs.pro study course. It is not the official Marlins test or a Marlins product, and it gives no certificate.",
    back: "Course",
    steps: ["Words", "Listening", "Grammar", "Practice", "Test"],
    next: "Next",
    prev: "Back",
    goalsTitle: "In this lesson you will",
    tapHint: "Tap any English word to hear it.",
    example: "Example",
    listenAll: "Listen",
    scene: "The scene",
    playDialogue: "Play the conversation",
    slower: "Slower",
    normal: "Normal speed",
    showText: "Show the text",
    hideText: "Hide the text",
    questions: "Questions",
    right: "Right",
    wrong: "Not quite",
    examples: "Examples — tap to listen",
    practiceIntro: "Answer each task; you see at once whether it is right.",
    listenPrompt: "Listen and choose what you heard",
    orderPrompt: "Tap the words in the right order",
    reset: "Start again",
    check: "Check",
    testIntro: "Answer every question, then check. This is how the Marlins test asks.",
    checkTest: "Check my answers",
    unanswered: "Answer all the questions first.",
    resultTitle: "Lesson complete",
    score: "{n} of {m} in the test",
    great: "Excellent — you are ready for the next lesson.",
    good: "Good. Look again at the questions you missed.",
    more: "Worth a second go: repeat the words and the grammar step.",
    wantMore: "I want the next lessons",
    thanks: "Thank you — the next lessons are being prepared.",
    subLine: "The full course will be part of the SeaJobs.pro subscription.",
    subBtn: "About the subscription",
    marlinsBtn: "Try a Marlins-style test",
    again: "Repeat the lesson",
    noAudio: "The sound for this lesson is being recorded; your browser's voice reads it meanwhile.",
    browserVoice: "browser voice",
    back5: "Back 5 seconds",
    fwd5: "Forward 5 seconds",
    seek: "Position in the recording",
    trShow: "Show translation",
    trHide: "Hide translation",
  },
  ru: {
    metaTitle: "Курс морского английского с аудио — бесплатный пробный урок | SeaJobs.pro",
    metaDesc: "Морской английский для моряков: слова с произношением, аудирование с реальными акцентами, грамматика из теста Marlins и мини-тест. Первый урок бесплатно.",
    h1: "Курс морского английского",
    lede: "Короткие уроки о жизни на борту: слова, которые вы слышите каждый день, разговоры с реальными акцентами, грамматика, которую проверяет Marlins, и тест в конце. 20 минут на урок.",
    inside: [
      { t: "Слова со звуком", d: "Нажмите на любое слово — услышите, как оно звучит, и увидите, как читается." },
      { t: "Аудирование", d: "Сцены на борту с филиппинским, индийским, британским и восточноевропейским акцентом." },
      { t: "Грамматика для Marlins", d: "Одно правило за урок, объяснение на русском, примеры со звуком." },
      { t: "Практика и тест", d: "Услышь и выбери, вставь слово, собери фразу, затем мини-тест." },
    ],
    trialBadge: "Бесплатный пробный урок",
    startTrial: "Начать пробный урок",
    minutes: "≈ 20 мин",
    planTitle: "План курса",
    module: "Модуль",
    soon: "готовится",
    free: "бесплатно",
    note: "Учебный курс SeaJobs.pro. Это не официальный тест Marlins и не продукт Marlins, сертификата он не даёт.",
    back: "Курс",
    steps: ["Слова", "Аудирование", "Грамматика", "Практика", "Тест"],
    next: "Дальше",
    prev: "Назад",
    goalsTitle: "На этом уроке вы",
    tapHint: "Нажмите на любое английское слово — услышите его.",
    example: "Пример",
    listenAll: "Слушать",
    scene: "Ситуация",
    playDialogue: "Слушать разговор",
    slower: "Медленнее",
    normal: "Обычная скорость",
    showText: "Показать текст",
    hideText: "Скрыть текст",
    questions: "Вопросы",
    right: "Верно",
    wrong: "Не совсем",
    examples: "Примеры — нажмите, чтобы послушать",
    practiceIntro: "Отвечайте на каждое задание — сразу видно, верно или нет.",
    listenPrompt: "Послушайте и выберите, что прозвучало",
    orderPrompt: "Нажимайте слова в правильном порядке",
    reset: "Сначала",
    check: "Проверить",
    testIntro: "Ответьте на все вопросы и проверьте. Так спрашивает тест Marlins.",
    checkTest: "Проверить ответы",
    unanswered: "Сначала ответьте на все вопросы.",
    resultTitle: "Урок пройден",
    score: "{n} из {m} в тесте",
    great: "Отлично — можно переходить к следующему уроку.",
    good: "Хорошо. Посмотрите ещё раз вопросы с ошибками.",
    more: "Стоит пройти ещё раз: повторите слова и грамматику.",
    wantMore: "Хочу следующие уроки",
    thanks: "Спасибо — следующие уроки уже готовятся.",
    subLine: "Полный курс будет входить в подписку SeaJobs.pro.",
    subBtn: "О подписке",
    marlinsBtn: "Пройти тест в формате Marlins",
    again: "Пройти урок ещё раз",
    noAudio: "Звук для этого урока ещё записывается; пока читает голос вашего браузера.",
    browserVoice: "голос браузера",
    back5: "Назад на 5 секунд",
    fwd5: "Вперёд на 5 секунд",
    seek: "Место в записи",
    trShow: "Показать перевод",
    trHide: "Скрыть перевод",
  },
  ua: {
    metaTitle: "Курс морської англійської з аудіо — безкоштовний пробний урок | SeaJobs.pro",
    metaDesc: "Морська англійська для моряків: слова з вимовою, аудіювання з реальними акцентами, граматика з тесту Marlins і міні-тест. Перший урок безкоштовно.",
    h1: "Курс морської англійської",
    lede: "Короткі уроки про життя на борту: слова, які ви чуєте щодня, розмови з реальними акцентами, граматика, яку перевіряє Marlins, і тест наприкінці. 20 хвилин на урок.",
    inside: [
      { t: "Слова зі звуком", d: "Натисніть на будь-яке слово — почуєте, як воно звучить, і побачите, як читається." },
      { t: "Аудіювання", d: "Сцени на борту з філіппінським, індійським, британським і східноєвропейським акцентом." },
      { t: "Граматика для Marlins", d: "Одне правило за урок, пояснення українською, приклади зі звуком." },
      { t: "Практика й тест", d: "Почуй і вибери, встав слово, збери фразу, потім міні-тест." },
    ],
    trialBadge: "Безкоштовний пробний урок",
    startTrial: "Почати пробний урок",
    minutes: "≈ 20 хв",
    planTitle: "План курсу",
    module: "Модуль",
    soon: "готується",
    free: "безкоштовно",
    note: "Навчальний курс SeaJobs.pro. Це не офіційний тест Marlins і не продукт Marlins, сертифіката він не дає.",
    back: "Курс",
    steps: ["Слова", "Аудіювання", "Граматика", "Практика", "Тест"],
    next: "Далі",
    prev: "Назад",
    goalsTitle: "На цьому уроці ви",
    tapHint: "Натисніть на будь-яке англійське слово — почуєте його.",
    example: "Приклад",
    listenAll: "Слухати",
    scene: "Ситуація",
    playDialogue: "Слухати розмову",
    slower: "Повільніше",
    normal: "Звичайна швидкість",
    showText: "Показати текст",
    hideText: "Сховати текст",
    questions: "Питання",
    right: "Правильно",
    wrong: "Не зовсім",
    examples: "Приклади — натисніть, щоб послухати",
    practiceIntro: "Відповідайте на кожне завдання — одразу видно, правильно чи ні.",
    listenPrompt: "Послухайте й виберіть, що прозвучало",
    orderPrompt: "Натискайте слова в правильному порядку",
    reset: "Спочатку",
    check: "Перевірити",
    testIntro: "Дайте відповідь на всі питання й перевірте. Так питає тест Marlins.",
    checkTest: "Перевірити відповіді",
    unanswered: "Спершу дайте відповідь на всі питання.",
    resultTitle: "Урок пройдено",
    score: "{n} з {m} у тесті",
    great: "Чудово — можна переходити до наступного уроку.",
    good: "Добре. Перегляньте ще раз питання з помилками.",
    more: "Варто пройти ще раз: повторіть слова й граматику.",
    wantMore: "Хочу наступні уроки",
    thanks: "Дякуємо — наступні уроки вже готуються.",
    subLine: "Повний курс входитиме в підписку SeaJobs.pro.",
    subBtn: "Про підписку",
    marlinsBtn: "Пройти тест у форматі Marlins",
    again: "Пройти урок ще раз",
    noAudio: "Звук для цього уроку ще записується; поки читає голос вашого браузера.",
    browserVoice: "голос браузера",
    back5: "Назад на 5 секунд",
    fwd5: "Вперед на 5 секунд",
    seek: "Місце в записі",
    trShow: "Показати переклад",
    trHide: "Сховати переклад",
  },
  pl: {
    metaTitle: "Kurs angielskiego morskiego z audio — darmowa lekcja próbna | SeaJobs.pro",
    metaDesc: "Angielski morski dla marynarzy: słowa z wymową, słuchanie z prawdziwymi akcentami, gramatyka z testu Marlins i mini-test. Pierwsza lekcja za darmo.",
    h1: "Kurs angielskiego morskiego",
    lede: "Krótkie lekcje o życiu na statku: słowa, które słyszysz na co dzień, rozmowy z prawdziwymi akcentami, gramatyka, którą sprawdza Marlins, i test na końcu. 20 minut na lekcję.",
    inside: [
      { t: "Słowa z dźwiękiem", d: "Dotknij dowolnego słowa — usłyszysz je i zobaczysz, jak się czyta." },
      { t: "Słuchanie", d: "Sceny na statku z akcentem filipińskim, indyjskim, brytyjskim i wschodnioeuropejskim." },
      { t: "Gramatyka do Marlins", d: "Jedna reguła na lekcję, wyjaśniona po polsku, z przykładami." },
      { t: "Ćwiczenia i test", d: "Posłuchaj i wybierz, uzupełnij lukę, ułóż zdanie, potem mini-test." },
    ],
    trialBadge: "Darmowa lekcja próbna",
    startTrial: "Zacznij lekcję próbną",
    minutes: "≈ 20 min",
    planTitle: "Plan kursu",
    module: "Moduł",
    soon: "w przygotowaniu",
    free: "za darmo",
    note: "Kurs SeaJobs.pro do nauki. To nie jest oficjalny test Marlins ani produkt Marlins i nie daje certyfikatu.",
    back: "Kurs",
    steps: ["Słowa", "Słuchanie", "Gramatyka", "Ćwiczenia", "Test"],
    next: "Dalej",
    prev: "Wstecz",
    goalsTitle: "Na tej lekcji",
    tapHint: "Dotknij dowolnego angielskiego słowa, aby je usłyszeć.",
    example: "Przykład",
    listenAll: "Słuchaj",
    scene: "Sytuacja",
    playDialogue: "Odtwórz rozmowę",
    slower: "Wolniej",
    normal: "Normalna prędkość",
    showText: "Pokaż tekst",
    hideText: "Ukryj tekst",
    questions: "Pytania",
    right: "Dobrze",
    wrong: "Nie całkiem",
    examples: "Przykłady — dotknij, aby posłuchać",
    practiceIntro: "Odpowiadaj na każde zadanie — od razu widać, czy dobrze.",
    listenPrompt: "Posłuchaj i wybierz, co usłyszałeś",
    orderPrompt: "Dotykaj słów we właściwej kolejności",
    reset: "Od nowa",
    check: "Sprawdź",
    testIntro: "Odpowiedz na wszystkie pytania i sprawdź. Tak pyta test Marlins.",
    checkTest: "Sprawdź odpowiedzi",
    unanswered: "Najpierw odpowiedz na wszystkie pytania.",
    resultTitle: "Lekcja ukończona",
    score: "{n} z {m} w teście",
    great: "Świetnie — możesz przejść do następnej lekcji.",
    good: "Dobrze. Przejrzyj jeszcze raz pytania z błędami.",
    more: "Warto powtórzyć: wróć do słów i gramatyki.",
    wantMore: "Chcę kolejnych lekcji",
    thanks: "Dziękujemy — kolejne lekcje są w przygotowaniu.",
    subLine: "Pełny kurs będzie częścią subskrypcji SeaJobs.pro.",
    subBtn: "O subskrypcji",
    marlinsBtn: "Test w formacie Marlins",
    again: "Powtórz lekcję",
    noAudio: "Dźwięk do tej lekcji jest nagrywany; na razie czyta głos przeglądarki.",
    browserVoice: "głos przeglądarki",
    back5: "5 sekund wstecz",
    fwd5: "5 sekund do przodu",
    seek: "Miejsce w nagraniu",
    trShow: "Pokaż tłumaczenie",
    trHide: "Ukryj tłumaczenie",
  },
  ro: {
    metaTitle: "Curs de engleză maritimă cu audio — lecție de probă gratuită | SeaJobs.pro",
    metaDesc: "Engleză maritimă pentru marinari: cuvinte cu pronunție, ascultare cu accente reale, gramatica din testul Marlins și un mini-test. Prima lecție gratuit.",
    h1: "Curs de engleză maritimă",
    lede: "Lecții scurte despre viața la bord: cuvintele pe care le auziți zilnic, conversații cu accente reale, gramatica verificată de Marlins și un test la final. 20 de minute pe lecție.",
    inside: [
      { t: "Cuvinte cu sunet", d: "Atingeți orice cuvânt ca să-l auziți și să vedeți cum se citește." },
      { t: "Ascultare", d: "Scene la bord cu accent filipinez, indian, britanic și est-european." },
      { t: "Gramatică pentru Marlins", d: "O regulă pe lecție, explicată în română, cu exemple." },
      { t: "Exerciții și test", d: "Ascultă și alege, completează, construiește propoziția, apoi un mini-test." },
    ],
    trialBadge: "Lecție de probă gratuită",
    startTrial: "Începeți lecția de probă",
    minutes: "≈ 20 min",
    planTitle: "Planul cursului",
    module: "Modulul",
    soon: "în pregătire",
    free: "gratuit",
    note: "Un curs de studiu SeaJobs.pro. Nu este testul oficial Marlins și nici un produs Marlins și nu oferă certificat.",
    back: "Curs",
    steps: ["Cuvinte", "Ascultare", "Gramatică", "Exerciții", "Test"],
    next: "Înainte",
    prev: "Înapoi",
    goalsTitle: "În această lecție veți",
    tapHint: "Atingeți orice cuvânt englezesc ca să-l auziți.",
    example: "Exemplu",
    listenAll: "Ascultă",
    scene: "Situația",
    playDialogue: "Ascultă conversația",
    slower: "Mai rar",
    normal: "Viteză normală",
    showText: "Arată textul",
    hideText: "Ascunde textul",
    questions: "Întrebări",
    right: "Corect",
    wrong: "Nu chiar",
    examples: "Exemple — atingeți pentru a asculta",
    practiceIntro: "Răspundeți la fiecare sarcină; vedeți imediat dacă e corect.",
    listenPrompt: "Ascultați și alegeți ce ați auzit",
    orderPrompt: "Atingeți cuvintele în ordinea corectă",
    reset: "De la capăt",
    check: "Verifică",
    testIntro: "Răspundeți la toate întrebările, apoi verificați. Așa întreabă testul Marlins.",
    checkTest: "Verifică răspunsurile",
    unanswered: "Răspundeți mai întâi la toate întrebările.",
    resultTitle: "Lecție încheiată",
    score: "{n} din {m} la test",
    great: "Excelent — puteți trece la lecția următoare.",
    good: "Bine. Mai priviți o dată întrebările greșite.",
    more: "Merită reluată: repetați cuvintele și gramatica.",
    wantMore: "Vreau lecțiile următoare",
    thanks: "Mulțumim — lecțiile următoare sunt în pregătire.",
    subLine: "Cursul complet va face parte din abonamentul SeaJobs.pro.",
    subBtn: "Despre abonament",
    marlinsBtn: "Test în formatul Marlins",
    again: "Reluați lecția",
    noAudio: "Sunetul pentru această lecție se înregistrează; până atunci citește vocea browserului.",
    browserVoice: "vocea browserului",
    back5: "Înapoi 5 secunde",
    fwd5: "Înainte 5 secunde",
    seek: "Poziția în înregistrare",
    trShow: "Arată traducerea",
    trHide: "Ascunde traducerea",
  },
};
