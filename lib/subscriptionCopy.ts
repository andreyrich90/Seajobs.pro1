// The words on /seafarer/subscription, in five languages.
//
// Kept apart from lib/subscription.ts on purpose: that file is imported by the
// vacancy, company and CV pages for their lock lines, and this map — about 10 KB
// — would otherwise ride along on every vacancy anybody opens.

import type { AnyPlanId } from "@/lib/subscription";

export type SubCopy = {
  title: string;
  lede: string;
  perks: string[];
  free: string;
  plan: Record<AnyPlanId, string>;
  /** The currency switch. */
  currency: string;
  uahHint: string;
  /** Under the switch when paying in hryvnias. `{rate}`, `{date}`. */
  rateNote: string;
  /** Checkout can't be opened now (no token, or the bank refused). */
  unavailable: string;
  /** The bank refused this currency: pay in another one. */
  ccyOff: string;
  /** The old-price week. `{date}` is its last day. */
  offerTitle: string;
  offerBody: string;
  /** `{price}` is that plan's price per month, rounded. */
  perMonth: string;
  best: string;
  buy: string;
  extend: string;
  /** `{date}` is the last day of access. */
  activeUntil: string;
  inactive: string;
  waiting: string;
  trouble: string;
  soon: string;
  noRenew: string;
  payNote: string;
  legal: string;
  back: string;
  backCv: string;
  /** The public /subscription page, for a reader who is not signed in. */
  guestNote: string;
  guestBuy: string;
  guestLogin: string;
};

export const SUB_COPY: Record<string, SubCopy> = {
  en: {
    title: "SeaJobs subscription",
    lede: "Without a subscription, one vacancy a week (its contacts and applying) and one crewing company's contacts a week are free. A subscription removes the limit:",
    perks: [
      "Applying through the portal — you send your CV to the agency yourself, in one click",
      "Crewing agencies' e-mails and phones on every vacancy",
      "Writing to the agency from your own mailbox — the letter is ready, just attach your CV",
      "Contact people of crewing companies on their pages",
      "Your CV as PDF, image and editable Word, in every fleet template",
      "Marlins and CES practice tests: full 30-question tests, the right answers and explanations",
      "The maritime English course: lessons with audio, listening and tests (the first lesson is free)",
    ],
    free: "Free without a subscription: vacancies, your profile, building and editing your CV, 10-question practice tests, the first lesson of the maritime English course, one vacancy a week with its contacts and applying, and one crewing company's contacts a week.",
    plan: { "1m": "1 month", "3m": "3 months", "6m": "6 months", "12m": "12 months" },
    currency: "Currency",
    uahHint: "for Ukrainian cards",
    rateNote: "At monobank's rate: €1 = {rate} UAH (updated {date}, checked weekly).",
    unavailable: "Payment is temporarily unavailable. Please try again in a few minutes or write to partners@seajobs.pro.",
    ccyOff: "Payment in this currency is not available yet — please choose another currency.",
    offerTitle: "Your old prices — until {date}",
    offerBody: "You started a payment earlier, so for one week the old plans are kept for you: 3 months for the price of one, 6 months and a year. After {date} the regular prices apply.",

    perMonth: "≈ {price} a month",
    best: "Best value",
    buy: "Subscribe",
    extend: "Add",
    activeUntil: "Your subscription is active until {date}",
    inactive: "No active subscription",
    waiting: "Waiting for the payment to arrive. It usually takes a few seconds; this page unlocks by itself.",
    trouble: "Paid and still locked? Write to partners@seajobs.pro — we will open it by hand.",
    soon: "Subscriptions open in a few days.",
    noRenew: "One payment, no auto-renewal. Paying again before it ends adds the months on top.",
    payNote: "You pay on monobank's secure page — by card, Apple Pay or Google Pay. The subscription opens by itself once the payment goes through.",
    legal: "We never take money for a contract, a place on board, a medical, certificates or visas. The subscription pays for the portal's tools — applying through the portal, contacts and CV files — and does not guarantee a contract. SeaJobs.pro is an information service, not an employment agency: we do not hire, do not place seafarers and do not guarantee a job. Payment does not depend on whether you are hired and is not a reward for employment.",
    back: "Back to the vacancy",
    backCv: "Back to my CV",
    guestNote: "Register for free or sign in — then choose a plan and pay in a minute.",
    guestBuy: "Register and subscribe",
    guestLogin: "I have an account — sign in",
  },
  ru: {
    title: "Подписка SeaJobs",
    lede: "Без подписки бесплатно одна вакансия в неделю (контакты и отклик) и контакты одной крюинговой компании в неделю. Подписка снимает лимит:",
    perks: [
      "Отклик через портал — вы сами отправляете своё CV в крюинг в один клик",
      "E-mail и телефоны крюингов в каждой вакансии",
      "Письмо крюингу со своей почты — готовое, останется прикрепить CV",
      "Контактные лица крюинговых компаний на их страницах",
      "Ваше CV в PDF, картинкой и редактируемым Word во всех шаблонах флота",
      "Подготовка к тестам Marlins и CES: полные тесты на 30 вопросов, правильные ответы и объяснения",
      "Курс морского английского: уроки со звуком, аудирование и тесты (первый урок бесплатно)",
    ],
    free: "Бесплатно и без подписки: вакансии, профиль, сборка и редактирование CV, тренировочные тесты на 10 вопросов, первый урок курса морского английского, одна вакансия в неделю с контактами и откликом и контакты одной крюинговой компании в неделю.",
    plan: { "1m": "1 месяц", "3m": "3 месяца", "6m": "6 месяцев", "12m": "12 месяцев" },
    currency: "Валюта",
    uahHint: "для украинских карт",
    rateNote: "По курсу monobank: 1 € = {rate} грн (обновлено {date}, проверяем раз в неделю).",
    unavailable: "Оплата временно недоступна. Попробуйте через несколько минут или напишите на partners@seajobs.pro.",
    ccyOff: "Оплата в этой валюте пока недоступна — выберите другую валюту.",
    offerTitle: "Ваши старые цены — до {date}",
    offerBody: "Вы уже начинали оплату, поэтому на одну неделю мы сохранили для вас старые тарифы: 3 месяца по цене одного, полгода и год. После {date} действуют обычные цены.",

    perMonth: "≈ {price} в месяц",
    best: "Выгоднее всего",
    buy: "Оформить",
    extend: "Добавить",
    activeUntil: "Подписка активна до {date}",
    inactive: "Подписки нет",
    waiting: "Ждём подтверждения оплаты. Обычно это несколько секунд, страница откроется сама.",
    trouble: "Оплатили, а доступа нет? Напишите на partners@seajobs.pro — откроем вручную.",
    soon: "Подписка откроется через несколько дней.",
    noRenew: "Один платёж, без автопродления. Если оплатить ещё раз до окончания, месяцы добавятся сверху.",
    payNote: "Оплата на защищённой странице monobank — картой, Apple Pay или Google Pay. Подписка откроется сама, как только платёж пройдёт.",
    legal: "Мы никогда не берём денег за контракт, место на судне, медкомиссию, сертификаты или визы. Подписка — это оплата инструментов портала: отклика через портал, контактов и файлов CV. Контракт она не гарантирует. SeaJobs.pro — информационный сервис, а не кадровое агентство: мы не нанимаем, не трудоустраиваем и не гарантируем работу. Оплата не зависит от факта трудоустройства и не является вознаграждением за трудоустройство.",
    back: "Вернуться к вакансии",
    backCv: "Вернуться к моему CV",
    guestNote: "Зарегистрируйтесь бесплатно или войдите — затем выберите тариф и оплатите за минуту.",
    guestBuy: "Зарегистрироваться и оформить",
    guestLogin: "У меня есть аккаунт — войти",
  },
  ua: {
    title: "Підписка SeaJobs",
    lede: "Без підписки безкоштовно одна вакансія на тиждень (контакти й відгук) і контакти однієї крюїнгової компанії на тиждень. Підписка знімає ліміт:",
    perks: [
      "Відгук через портал — ви самі надсилаєте своє CV у крюїнг в один клік",
      "E-mail і телефони крюїнгів у кожній вакансії",
      "Лист крюїнгу зі своєї пошти — готовий, залишиться прикріпити CV",
      "Контактні особи крюїнгових компаній на їхніх сторінках",
      "Ваше CV у PDF, картинкою та редагованим Word у всіх шаблонах флоту",
      "Підготовка до тестів Marlins і CES: повні тести на 30 питань, правильні відповіді та пояснення",
      "Курс морської англійської: уроки зі звуком, аудіювання й тести (перший урок безкоштовно)",
    ],
    free: "Безкоштовно і без підписки: вакансії, профіль, збірка й редагування CV, тренувальні тести на 10 питань, перший урок курсу морської англійської, одна вакансія на тиждень із контактами й відгуком і контакти однієї крюїнгової компанії на тиждень.",
    plan: { "1m": "1 місяць", "3m": "3 місяці", "6m": "6 місяців", "12m": "12 місяців" },
    currency: "Валюта",
    uahHint: "для українських карток",
    rateNote: "За курсом monobank: 1 € = {rate} грн (оновлено {date}, перевіряємо щотижня).",
    unavailable: "Оплата тимчасово недоступна. Спробуйте за кілька хвилин або напишіть на partners@seajobs.pro.",
    ccyOff: "Оплата в цій валюті поки недоступна — оберіть іншу валюту.",
    offerTitle: "Ваші старі ціни — до {date}",
    offerBody: "Ви вже починали оплату, тому на один тиждень ми зберегли для вас старі тарифи: 3 місяці за ціною одного, пів року і рік. Після {date} діють звичайні ціни.",

    perMonth: "≈ {price} на місяць",
    best: "Найвигідніше",
    buy: "Оформити",
    extend: "Додати",
    activeUntil: "Підписка активна до {date}",
    inactive: "Підписки немає",
    waiting: "Чекаємо підтвердження оплати. Зазвичай це кілька секунд, сторінка відкриється сама.",
    trouble: "Оплатили, а доступу немає? Напишіть на partners@seajobs.pro — відкриємо вручну.",
    soon: "Підписка відкриється за кілька днів.",
    noRenew: "Один платіж, без автопродовження. Якщо оплатити ще раз до кінця, місяці додадуться зверху.",
    payNote: "Оплата на захищеній сторінці monobank — карткою, Apple Pay або Google Pay. Підписка відкриється сама, щойно платіж пройде.",
    legal: "Ми ніколи не беремо грошей за контракт, місце на судні, медкомісію, сертифікати чи візи. Підписка — це оплата інструментів порталу: відгуку через портал, контактів і файлів CV. Контракт вона не гарантує. SeaJobs.pro — інформаційний сервіс, а не кадрове агентство: ми не наймаємо, не працевлаштовуємо і не гарантуємо роботу. Оплата не залежить від факту працевлаштування і не є винагородою за працевлаштування.",
    back: "Повернутися до вакансії",
    backCv: "Повернутися до мого CV",
    guestNote: "Зареєструйтеся безкоштовно або увійдіть — потім оберіть тариф і сплатіть за хвилину.",
    guestBuy: "Зареєструватися й оформити",
    guestLogin: "У мене є акаунт — увійти",
  },
  pl: {
    title: "Subskrypcja SeaJobs",
    lede: "Bez subskrypcji darmowa jest jedna oferta tygodniowo (kontakty i aplikowanie) oraz kontakty jednej agencji crewingowej tygodniowo. Subskrypcja znosi limit:",
    perks: [
      "Aplikowanie przez portal — sam wysyłasz swoje CV do agencji jednym kliknięciem",
      "E-maile i telefony agencji crewingowych w każdej ofercie",
      "List do agencji z własnej skrzynki — gotowy, wystarczy dołączyć CV",
      "Osoby kontaktowe firm crewingowych na ich stronach",
      "Twoje CV jako PDF, obraz i edytowalny Word, we wszystkich szablonach floty",
      "Przygotowanie do testów Marlins i CES: pełne testy z 30 pytaniami, poprawne odpowiedzi i wyjaśnienia",
      "Kurs angielskiego morskiego: lekcje z dźwiękiem, słuchanie i testy (pierwsza lekcja za darmo)",
    ],
    free: "Za darmo, bez subskrypcji: oferty, profil, tworzenie i edycja CV, testy treningowe z 10 pytaniami, pierwsza lekcja kursu angielskiego morskiego, jedna oferta tygodniowo z kontaktami i aplikowaniem oraz kontakty jednej agencji crewingowej tygodniowo.",
    plan: { "1m": "1 miesiąc", "3m": "3 miesiące", "6m": "6 miesięcy", "12m": "12 miesięcy" },
    currency: "Waluta",
    uahHint: "dla kart ukraińskich",
    rateNote: "Po kursie monobank: 1 € = {rate} UAH (aktualizacja {date}, sprawdzamy co tydzień).",
    unavailable: "Płatność jest chwilowo niedostępna. Spróbuj za kilka minut lub napisz na partners@seajobs.pro.",
    ccyOff: "Płatność w tej walucie nie jest jeszcze dostępna — wybierz inną walutę.",
    offerTitle: "Twoje stare ceny — do {date}",
    offerBody: "Zacząłeś już wcześniej płatność, więc przez tydzień zachowujemy dla Ciebie stare plany: 3 miesiące w cenie jednego, pół roku i rok. Po {date} obowiązują zwykłe ceny.",

    perMonth: "≈ {price} miesięcznie",
    best: "Najkorzystniej",
    buy: "Wykup",
    extend: "Dodaj",
    activeUntil: "Subskrypcja aktywna do {date}",
    inactive: "Brak aktywnej subskrypcji",
    waiting: "Czekamy na potwierdzenie płatności. Zwykle kilka sekund, strona odblokuje się sama.",
    trouble: "Zapłacone, a nadal zablokowane? Napisz na partners@seajobs.pro — otworzymy ręcznie.",
    soon: "Subskrypcja ruszy za kilka dni.",
    noRenew: "Jedna płatność, bez automatycznego odnawiania. Zapłata przed końcem dodaje miesiące na wierzch.",
    payNote: "Płacisz na bezpiecznej stronie monobank — kartą, Apple Pay lub Google Pay. Subskrypcja otworzy się sama, gdy płatność przejdzie.",
    legal: "Nigdy nie bierzemy pieniędzy za kontrakt, miejsce na statku, badania, certyfikaty ani wizy. Subskrypcja to opłata za narzędzia portalu — aplikowanie przez portal, kontakty i pliki CV — i nie gwarantuje kontraktu. SeaJobs.pro to serwis informacyjny, a nie agencja zatrudnienia: nie zatrudniamy, nie pośredniczymy w zatrudnieniu i nie gwarantujemy pracy. Opłata nie zależy od zatrudnienia i nie jest wynagrodzeniem za zatrudnienie.",
    back: "Wróć do oferty",
    backCv: "Wróć do mojego CV",
    guestNote: "Zarejestruj się za darmo lub zaloguj — potem wybierz plan i zapłać w minutę.",
    guestBuy: "Zarejestruj się i wykup",
    guestLogin: "Mam konto — zaloguj się",
  },
  ro: {
    title: "Abonament SeaJobs",
    lede: "Fără abonament sunt gratuite un post pe săptămână (contacte și aplicare) și contactele unei agenții de crewing pe săptămână. Abonamentul ridică limita:",
    perks: [
      "Aplicarea prin portal — îți trimiți singur CV-ul agenției, cu un clic",
      "E-mailurile și telefoanele agențiilor de crewing la fiecare post",
      "Scrisoare către agenție din propriul e-mail — gata scrisă, atașezi doar CV-ul",
      "Persoanele de contact ale companiilor de crewing pe paginile lor",
      "CV-ul tău ca PDF, imagine și Word editabil, în toate șabloanele de flotă",
      "Pregătire pentru testele Marlins și CES: teste complete de 30 de întrebări, răspunsurile corecte și explicații",
      "Cursul de engleză maritimă: lecții cu sunet, ascultare și teste (prima lecție gratuit)",
    ],
    free: "Gratuit, fără abonament: posturile, profilul, crearea și editarea CV-ului, teste de antrenament de 10 întrebări, prima lecție a cursului de engleză maritimă, un post pe săptămână cu contacte și aplicare și contactele unei agenții de crewing pe săptămână.",
    plan: { "1m": "1 lună", "3m": "3 luni", "6m": "6 luni", "12m": "12 luni" },
    currency: "Moneda",
    uahHint: "pentru carduri ucrainene",
    rateNote: "La cursul monobank: 1 € = {rate} UAH (actualizat {date}, verificat săptămânal).",
    unavailable: "Plata este temporar indisponibilă. Încearcă din nou peste câteva minute sau scrie la partners@seajobs.pro.",
    ccyOff: "Plata în această monedă nu este încă disponibilă — alege altă monedă.",
    offerTitle: "Prețurile tale vechi — până pe {date}",
    offerBody: "Ai început deja o plată, așa că timp de o săptămână păstrăm pentru tine planurile vechi: 3 luni la prețul uneia, jumătate de an și un an. După {date} se aplică prețurile obișnuite.",

    perMonth: "≈ {price} pe lună",
    best: "Cel mai avantajos",
    buy: "Abonează-te",
    extend: "Adaugă",
    activeUntil: "Abonamentul este activ până la {date}",
    inactive: "Niciun abonament activ",
    waiting: "Așteptăm confirmarea plății. De obicei durează câteva secunde, pagina se deblochează singură.",
    trouble: "Ai plătit și tot e blocat? Scrie la partners@seajobs.pro — îl deschidem manual.",
    soon: "Abonamentul se deschide în câteva zile.",
    noRenew: "O singură plată, fără reînnoire automată. Dacă plătești din nou înainte de final, lunile se adaugă peste.",
    payNote: "Plătești pe pagina securizată monobank — cu cardul, Apple Pay sau Google Pay. Abonamentul se deschide singur imediat ce plata trece.",
    legal: "Nu luăm niciodată bani pentru un contract, un loc la bord, vizita medicală, certificate sau vize. Abonamentul plătește uneltele portalului — aplicarea prin portal, contacte și fișiere CV — și nu garantează un contract. SeaJobs.pro este un serviciu informativ, nu o agenție de ocupare: nu angajăm, nu plasăm navigatori și nu garantăm un loc de muncă. Plata nu depinde de angajare și nu este o remunerație pentru angajare.",
    back: "Înapoi la post",
    backCv: "Înapoi la CV-ul meu",
    guestNote: "Înregistrează-te gratuit sau autentifică-te — apoi alege planul și plătește într-un minut.",
    guestBuy: "Înregistrează-te și abonează-te",
    guestLogin: "Am cont — autentificare",
  },
};

/** `SUB_COPY[lang]`, English when the language is missing. `perMonth` is filled per plan by the page. */
export function subCopy(lang: string): SubCopy {
  const c = SUB_COPY[lang] ?? SUB_COPY.en;
  return c;
}
