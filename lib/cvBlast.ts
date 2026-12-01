// The CV-distribution service: its catalogue and its copy.
//
// Kept out of `lib/i18n.ts` on purpose. That map reaches the browser through
// `DictProvider` on *every* page, so ~90 strings for one route would be paid
// for by every reader who never opens it. `app/[locale]/cv-distribution/page.tsx`
// is a Server Component: it picks one language out of `CV_BLAST_COPY` and hands
// it to the client as a prop, the same shape `layout.tsx` uses for the site-wide
// dictionary. Same reasoning as `TG_COPY` in lib/telegramBot.ts and `META_COPY`
// in the vacancy page.
//
// Prices are the ones agreed with the partner who runs the mailing, already
// carrying the agreed markup (+10% on the expensive packages, +20% on the cheap
// ones), converted at 1 € = 52 ₴ and 1 $ = 45 ₴ and rounded. Whole units only —
// nobody prices a mailing at $23.60.
//
// **The page quotes `usd`, and only `usd`** — the checkout charges in dollars,
// and a price the reader is shown must be the price they are charged. `eur` is
// kept because `/admin/service-requests` records and reports both, and because
// the day a euro provider is used it is the number to quote.

import type { Lang } from "@/lib/langs";

export type PackageGroup = "fleet" | "general" | "monthly" | "extra";

export type BlastPackage = {
  code: string;
  /** Product names that read the same in every language stay here; the rest are
   *  looked up per language in `CvBlastCopy.packages`. */
  name?: string;
  group: PackageGroup;
  eur: number;
  usd: number;
  /** Size of the address base. Null for items that are not a mailing. */
  addresses: number | null;
  /** How many times the CV goes out to that base. */
  sends: number;
  /** Whether the price is one-off or monthly. */
  recurring?: boolean;
  /** Fleet tags, English throughout the site (vessel types are stored in English). */
  tags: string;
  /**
   * The checkout link for this package — a Stripe Payment Link or whatever the
   * provider gives. Paste it here and the page changes behaviour on its own:
   * the "nothing is on sale yet" banner disappears and the form's success panel
   * turns into a pay step. While every package is empty the page stays a request
   * collector, which is what it was built as.
   *
   * The request is saved *before* the reader is sent to pay, on purpose: someone
   * who abandons the checkout is still a lead, and their CV is already in hand.
   * Match a payment to its request by the email address.
   */
  payUrl?: string;
};

/** The checkout for every monthly package — they cost the same. */
const MONTHLY_PAY_URL = "https://buymeacoffee.com/seajobs.pro/e/588425";

export const BLAST_PACKAGES: BlastPackage[] = [
  // Narrow bases: fewer addresses, but every one of them hires this fleet.
  { code: "offshore",   name: "Offshore MAX",                      group: "fleet", eur: 30, usd: 35, addresses: 5400, sends: 1, tags: "Offshore · Merchant", payUrl: "https://buymeacoffee.com/Seajobs.pro/e/577095" },
  { code: "offshore2",  name: "Offshore MAX ×2",                   group: "fleet", eur: 43, usd: 50, addresses: 4900, sends: 2, tags: "Offshore · Merchant", payUrl: "https://buymeacoffee.com/seajobs.pro/e/577118" },
  { code: "tanker_gas", name: "Tanker + GAS Fleet",                group: "fleet", eur: 34, usd: 40, addresses: 2400, sends: 3, tags: "Tanker · GAS · Merchant", payUrl: "https://buymeacoffee.com/seajobs.pro/e/580665" },
  { code: "bulk",       name: "Bulk Carrier MAX",                  group: "fleet", eur: 26, usd: 30, addresses: 1060, sends: 3, tags: "Bulker · Merchant", payUrl: "https://buymeacoffee.com/seajobs.pro/e/580668" },
  { code: "container",  name: "Container MAX",                     group: "fleet", eur: 22, usd: 25, addresses: 740,  sends: 3, tags: "Container · Merchant", payUrl: "https://buymeacoffee.com/seajobs.pro/e/580670" },
  { code: "roro",       name: "RO-RO · Ferry · Passenger · Yacht", group: "fleet", eur: 26, usd: 30, addresses: 810,  sends: 3, tags: "RO-RO · Merchant", payUrl: "https://buymeacoffee.com/seajobs.pro/e/580673" },

  { code: "gen_max_ua", group: "general", eur: 43, usd: 50, addresses: 14000, sends: 1, tags: "all fleets", payUrl: "https://buymeacoffee.com/seajobs.pro/e/580677" },
  { code: "gen_mid",    group: "general", eur: 37, usd: 43, addresses: 11000, sends: 1, tags: "all fleets", payUrl: "https://buymeacoffee.com/seajobs.pro/e/580679" },
  { code: "gen_std",    group: "general", eur: 31, usd: 36, addresses: 9600,  sends: 1, tags: "all fleets", payUrl: "https://buymeacoffee.com/seajobs.pro/e/580675" },
  { code: "gen_eco",    group: "general", eur: 26, usd: 30, addresses: 7100,  sends: 1, tags: "all fleets", payUrl: "https://buymeacoffee.com/seajobs.pro/e/580674" },
  { code: "ua_crewing", group: "general", eur: 22, usd: 25, addresses: 700,   sends: 3, tags: "all fleets", payUrl: "https://buymeacoffee.com/seajobs.pro/e/580681" },
  { code: "crew_sites", group: "general", eur: 26, usd: 30, addresses: 1600,  sends: 3, tags: "Maritime Zone · Crewell · Crewdate · Ukrcrewing", payUrl: "https://buymeacoffee.com/seajobs.pro/e/580682" },

  // One price, different cadence: the narrower the base, the more often it can
  // be mailed without burning it out. One price also means one checkout: the
  // five share MONTHLY_PAY_URL, and which package was bought comes from the
  // request the payment is matched to by e-mail, not from the product.
  { code: "full_offshore",  name: "Full Offshore",  group: "monthly", eur: 99, usd: 115, addresses: null, sends: 5,  recurring: true, tags: "Offshore · Merchant", payUrl: MONTHLY_PAY_URL },
  { code: "full_tanker",    name: "Full Tanker",    group: "monthly", eur: 99, usd: 115, addresses: null, sends: 11, recurring: true, tags: "Tanker · Merchant", payUrl: MONTHLY_PAY_URL },
  { code: "full_bulk",      name: "Full Bulk",      group: "monthly", eur: 99, usd: 115, addresses: null, sends: 16, recurring: true, tags: "Bulker · Merchant", payUrl: MONTHLY_PAY_URL },
  { code: "full_container", name: "Full Container", group: "monthly", eur: 99, usd: 115, addresses: null, sends: 16, recurring: true, tags: "Container · Merchant", payUrl: MONTHLY_PAY_URL },
  { code: "full_general",   name: "Full General",   group: "monthly", eur: 99, usd: 115, addresses: null, sends: 4,  recurring: true, tags: "all fleets", payUrl: MONTHLY_PAY_URL },

  { code: "application_form", group: "extra", eur: 17, usd: 20, addresses: null, sends: 0, tags: "PDF · Word" },
];

export type CvBlastCopy = {
  pill: string;
  title: string;
  lede: string;
  /** The whole point of this build: say plainly that nothing is on sale yet. */
  soon: string;

  howTitle: string;
  howSub: string;
  steps: { h: string; p: string }[];
  stepWord: string;

  packagesTitle: string;
  packagesSub: string;
  groups: Record<PackageGroup, { title: string; note: string }>;
  /** A paragraph per group, shown in the package dialog — what this family of
   *  bases actually is, which the one-line `note` has no room for. */
  groupDetail: Record<PackageGroup, string>;
  openDetails: string;
  /** Replaces openDetails on a package that has a checkout link, so the list
   *  itself shows which packages can be bought today. */
  buyCta: string;
  modalIncluded: string;
  modalHow: string;
  modalNote: string;
  close: string;
  /** Names for the packages that have no fixed Latin name. */
  packages: Record<string, string>;
  chipAddresses: string;
  chipSends: string;
  once: string;
  perMonth: string;
  choose: string;

  formTitle: string;
  /** Shown for a package with no checkout link. The service itself is running,
   *  so this line must not read as "not launched yet" — what is missing is a
   *  way to pay for *this* package on the site, and the answer is a link sent
   *  by hand. */
  formSub: string;
  /** Replaces formSub once a checkout link exists: the pre-sale line promises
   *  that nothing has to be paid, which would sit directly above a pay button. */
  formSubPaid: string;
  formChosen: string;
  fName: string;
  fEmail: string;
  fPhone: string;
  fRank: string;
  fFleet: string;
  fNote: string;
  fAny: string;
  /** The empty option of the package select. It stays in the list — dropping it
   *  would silently pre-select the first package — but it cannot be submitted. */
  fPick: string;
  fCv: string;
  fCvHint: string;
  fCvNote: string;
  fCvRemove: string;
  fCvRequiredTag: string;
  errCvType: string;
  errCvSize: string;
  errCvRequired: string;
  errPackage: string;
  payTitle: string;
  payBody: string;
  payCta: string;
  payNote: string;
  submit: string;
  sending: string;
  okTitle: string;
  okBody: string;
  another: string;
  errEmail: string;
  errFail: string;

  notTitle: string;
  notBody: string[];

  faqTitle: string;
  faq: { q: string; a: string }[];
};

export const CV_BLAST_COPY: Record<Lang, CvBlastCopy> = {
  ua: {
    pill: "Послуга порталу",
    title: "Розсилка резюме по крюїнгових компаніях",
    lede: "Ваша анкета йде напряму у відділи кадрів судноплавних компаній і крюїнгів — по тій базі, що відповідає вашому флоту.",
    soon: "Послуга готується до запуску. Зараз ми збираємо заявки: залиште свою — повідомимо першими і зробимо знижку. Оплата поки не приймається.",

    howTitle: "Як це працюватиме",
    howSub: "Від заявки до перших відповідей зазвичай минає від кількох днів до пари тижнів.",
    stepWord: "КРОК",
    steps: [
      { h: "Обираєте пакет", p: "За типом флоту або по загальній базі. Видно, скільки адрес і скільки відправок входить." },
      { h: "Перевіряємо анкету", p: "Дивимось CV на повноту й оформлення. Чогось бракує — скажемо до відправки." },
      { h: "Відправляємо", p: "Лист іде з вашим CV у вкладенні та вашою адресою для відповіді." },
      { h: "Відповіді йдуть вам", p: "Компанії відповідають напряму на вашу пошту. Ми в листування не втручаємось." },
    ],

    packagesTitle: "Пакети",
    packagesSub: "Ціна вказана за пакет цілком. «Відправок: 3» означає три відправки по цій базі з інтервалом.",
    groups: {
      fleet:   { title: "За типом флоту", note: "вужча база — вищий відгук" },
      general: { title: "Загальні бази", note: "максимальне охоплення по всіх типах суден" },
      monthly: { title: "Місячні пакети", note: "кілька відправок протягом місяця — для активного пошуку" },
      extra:   { title: "Додатково", note: "можна замовити окремо від розсилки" },
    },
    groupDetail: {
      fleet: "Вузька база: лише компанії та крюїнги, які набирають на цей тип флоту. Листів іде менше, але кожен — за адресою, тому відгук вищий, ніж із загальної бази.",
      general: "Максимальне охоплення одразу по всіх типах суден. Беруть, коли готові йти на будь-який флот або коли посада потрібна скрізь.",
      monthly: "Кілька відправок протягом місяця за одну ціну. Для активного пошуку, коли треба потрапити в кілька хвиль набору, а не в одну.",
      extra: "Окрема послуга, не розсилка. Можна замовити саму по собі.",
    },
    openDetails: "Детальніше і замовити",
    buyCta: "Купити",
    modalIncluded: "Що входить",
    modalHow: "Як це працює",
    modalNote: "Гарантії контракту немає: розсилка збільшує кількість компаній, які побачать анкету. Рішення про найм ухвалює компанія.",
    close: "Закрити",
    packages: {
      gen_max_ua: "Загальна MAX + UA Base",
      gen_mid: "Загальна Середня",
      gen_std: "Загальна Стандарт",
      gen_eco: "Загальна Економ",
      ua_crewing: "Усі українські крюїнги + Одеса",
      crew_sites: "Крюїнгові сайти — на вибір",
      application_form: "Складання Application Form",
    },
    chipAddresses: "адрес",
    chipSends: "відправок",
    once: "разово",
    perMonth: "на місяць",
    choose: "Залишити заявку",

    formTitle: "Заявка на розсилку",
    formSub: "Цей пакет поки не можна оплатити на сайті. Залиште заявку з CV — надішлемо посилання на оплату, і беремо в роботу.",
    formSubPaid: "Заповніть анкету і прикріпіть CV. Далі — оплата, і беремо в роботу.",
    formChosen: "Обраний пакет",
    fName: "Ім'я",
    fEmail: "Email",
    fPhone: "Телефон або Telegram (не обов'язково)",
    fRank: "Посада",
    fFleet: "Тип флоту",
    fNote: "Коментар (не обов'язково)",
    fAny: "Не вказано",
    fPick: "— оберіть пакет —",
    fCv: "Прикріпити CV",
    fCvHint: "PDF або Word, до 8 МБ",
    fCvNote: "Саме цей файл ми перевіряємо і розсилаємо. Зберігається закрито, нікуди більше не потрапляє.",
    fCvRemove: "Прибрати",
    fCvRequiredTag: "обов'язково",
    errCvType: "Підійде PDF або Word (.doc, .docx)",
    errCvSize: "Файл завеликий — до 8 МБ",
    errCvRequired: "Прикріпіть CV — без нього розсилку не зробити",
    errPackage: "Оберіть пакет — без нього незрозуміло, куди і скільки надсилати",
    payTitle: "Залишився останній крок — оплата",
    payBody: "Анкету отримали. Після оплати беремо пакет у роботу й напишемо, коли розсилка піде.",
    payCta: "Оплатити",
    payNote: "Закрили сторінку до оплати? Напишіть нам — надішлемо посилання ще раз.",
    submit: "Залишити заявку",
    sending: "Надсилаємо…",
    okTitle: "Заявку прийнято",
    okBody: "Надішлемо посилання на оплату на вказану пошту. Після оплати беремо розсилку в роботу.",
    another: "Залишити ще одну",
    errEmail: "Перевірте адресу пошти",
    errFail: "Не вдалося надіслати. Спробуйте ще раз.",

    notTitle: "Чим це не є",
    notBody: [
      "Це не плата за працевлаштування. Ми не беремо грошей за контракт, місце на судні, медкомісію, сертифікати чи візи — і ніколи не братимемо. Якщо у вас просять гроші за роботу, це шахрайство, від кого б воно не йшло.",
      "Оплачується робота з документом: підготовка анкети та її розсилка по базі адрес. Це послуга оформлення, а не посередництво в наймі.",
      "Вакансії, профіль і збірка CV на порталі безкоштовні; відгуки й контакти крюїнгів — за підпискою порталу.",
      "SeaJobs.pro — інформаційний сервіс, а не кадрове агентство: ми не наймаємо, не працевлаштовуємо і не гарантуємо роботу.",
    ],

    faqTitle: "Часті питання",
    faq: [
      { q: "Кому йде лист?", a: "У відділи кадрів судноплавних компаній і крюїнгових агенцій по обраній базі. Список формується за типом флоту." },
      { q: "Куди прийдуть відповіді?", a: "Напряму на вашу пошту — вона вказана в листі як адреса для відповіді." },
      { q: "Гарантуєте контракт?", a: "Ні. Розсилка збільшує кількість компаній, які побачать вашу анкету. Рішення про найм ухвалює компанія." },
      { q: "Що з моїми даними?", a: "Відправляємо лише те, що ви вказали в анкеті. Паспортні дані в розсилку не потрапляють." },
    ],
  },

  ru: {
    pill: "Услуга портала",
    title: "Рассылка резюме по крюинговым компаниям",
    lede: "Ваша анкета уходит напрямую в отделы кадров судоходных компаний и крюингов — по той базе, которая соответствует вашему флоту.",
    soon: "Услуга готовится к запуску. Сейчас мы собираем заявки: оставьте свою — сообщим первыми и сделаем скидку. Оплата пока не принимается.",

    howTitle: "Как это будет работать",
    howSub: "От заявки до первых ответов обычно проходит от нескольких дней до пары недель.",
    stepWord: "ШАГ",
    steps: [
      { h: "Выбираете пакет", p: "По типу флота или по общей базе. Видно, сколько адресов и сколько отправок входит." },
      { h: "Проверяем анкету", p: "Смотрим CV на полноту и оформление. Чего-то не хватает — скажем до отправки." },
      { h: "Отправляем", p: "Письмо уходит с вашим CV в приложении и вашим адресом для ответа." },
      { h: "Ответы идут вам", p: "Компании отвечают напрямую на вашу почту. Мы в переписку не вмешиваемся." },
    ],

    packagesTitle: "Пакеты",
    packagesSub: "Цена указана за пакет целиком. «Отправок: 3» означает три отправки по этой базе с интервалом.",
    groups: {
      fleet:   { title: "По типу флота", note: "узкая база — выше отклик" },
      general: { title: "Общие базы", note: "максимальный охват по всем типам судов" },
      monthly: { title: "Месячные пакеты", note: "несколько отправок в течение месяца — для активного поиска" },
      extra:   { title: "Дополнительно", note: "можно заказать отдельно от рассылки" },
    },
    groupDetail: {
      fleet: "Узкая база: только компании и крюинги, которые набирают на этот тип флота. Писем уходит меньше, но каждое — по адресу, поэтому отклик выше, чем с общей базы.",
      general: "Максимальный охват сразу по всем типам судов. Берут, когда готовы идти на любой флот или когда должность нужна везде.",
      monthly: "Несколько отправок в течение месяца по одной цене. Для активного поиска, когда надо попасть в несколько волн набора, а не в одну.",
      extra: "Отдельная услуга, не рассылка. Можно заказать саму по себе.",
    },
    openDetails: "Подробнее и заказать",
    buyCta: "Купить",
    modalIncluded: "Что входит",
    modalHow: "Как это работает",
    modalNote: "Гарантии контракта нет: рассылка увеличивает число компаний, которые увидят анкету. Решение о найме принимает компания.",
    close: "Закрыть",
    packages: {
      gen_max_ua: "Общая MAX + UA Base",
      gen_mid: "Общая Средняя",
      gen_std: "Общая Стандарт",
      gen_eco: "Общая Эконом",
      ua_crewing: "Все украинские крюинги + Одесса",
      crew_sites: "Крюинговые сайты — на выбор",
      application_form: "Составление Application Form",
    },
    chipAddresses: "адресов",
    chipSends: "отправок",
    once: "разово",
    perMonth: "в месяц",
    choose: "Оставить заявку",

    formTitle: "Заявка на рассылку",
    formSub: "Этот пакет пока нельзя оплатить на сайте. Оставьте заявку с CV — пришлём ссылку на оплату, и берём в работу.",
    formSubPaid: "Заполните анкету и приложите CV. Дальше — оплата, и берём в работу.",
    formChosen: "Выбранный пакет",
    fName: "Имя",
    fEmail: "Email",
    fPhone: "Телефон или Telegram (необязательно)",
    fRank: "Должность",
    fFleet: "Тип флота",
    fNote: "Комментарий (необязательно)",
    fAny: "Не указано",
    fPick: "— выберите пакет —",
    fCv: "Прикрепить CV",
    fCvHint: "PDF или Word, до 8 МБ",
    fCvNote: "Именно этот файл мы проверяем и рассылаем. Хранится закрыто, больше никуда не попадает.",
    fCvRemove: "Убрать",
    fCvRequiredTag: "обязательно",
    errCvType: "Подойдёт PDF или Word (.doc, .docx)",
    errCvSize: "Файл слишком большой — до 8 МБ",
    errCvRequired: "Прикрепите CV — без него рассылку не сделать",
    errPackage: "Выберите пакет — без него непонятно, куда и сколько отправлять",
    payTitle: "Остался последний шаг — оплата",
    payBody: "Анкету получили. После оплаты берём пакет в работу и напишем, когда рассылка уйдёт.",
    payCta: "Оплатить",
    payNote: "Закрыли страницу до оплаты? Напишите нам — пришлём ссылку ещё раз.",
    submit: "Оставить заявку",
    sending: "Отправляем…",
    okTitle: "Заявка принята",
    okBody: "Пришлём ссылку на оплату на указанную почту. После оплаты берём рассылку в работу.",
    another: "Оставить ещё одну",
    errEmail: "Проверьте адрес почты",
    errFail: "Не удалось отправить. Попробуйте ещё раз.",

    notTitle: "Чем это не является",
    notBody: [
      "Это не плата за трудоустройство. Мы не берём денег за контракт, место на судне, медкомиссию, сертификаты или визы — и никогда не будем. Если у вас просят деньги за работу, это развод, от кого бы он ни исходил.",
      "Оплачивается работа с документом: подготовка анкеты и её рассылка по базе адресов. Это услуга оформления, а не посредничество в найме.",
      "Вакансии, профиль и сборка CV на портале бесплатны; отклики и контакты крюингов — по подписке портала.",
      "SeaJobs.pro — информационный сервис, а не кадровое агентство: мы не нанимаем, не трудоустраиваем и не гарантируем работу.",
    ],

    faqTitle: "Частые вопросы",
    faq: [
      { q: "Кому уходит письмо?", a: "В отделы кадров судоходных компаний и крюинговых агентств по выбранной базе. Список формируется по типу флота." },
      { q: "Куда придут ответы?", a: "Напрямую на вашу почту — она указана в письме как адрес для ответа." },
      { q: "Гарантируете контракт?", a: "Нет. Рассылка увеличивает число компаний, которые увидят вашу анкету. Решение о найме принимает компания." },
      { q: "Что с моими данными?", a: "Отправляем только то, что вы указали в анкете. Паспортные данные в рассылку не включаются." },
    ],
  },

  pl: {
    pill: "Usługa portalu",
    title: "Wysyłka CV do firm crewingowych",
    lede: "Twoja aplikacja trafia bezpośrednio do działów kadr armatorów i agencji crewingowych — do bazy dopasowanej do Twojej floty.",
    soon: "Usługa jest w przygotowaniu. Zbieramy zgłoszenia: zostaw swoje — powiadomimy Cię jako pierwszego i damy zniżkę. Płatności jeszcze nie przyjmujemy.",

    howTitle: "Jak to będzie działać",
    howSub: "Od zgłoszenia do pierwszych odpowiedzi mija zwykle od kilku dni do dwóch tygodni.",
    stepWord: "KROK",
    steps: [
      { h: "Wybierasz pakiet", p: "Według typu floty albo z bazy ogólnej. Widać, ile adresów i ile wysyłek obejmuje." },
      { h: "Sprawdzamy CV", p: "Patrzymy na kompletność i formę. Jeśli czegoś brakuje — powiemy przed wysyłką." },
      { h: "Wysyłamy", p: "List idzie z Twoim CV w załączniku i Twoim adresem do odpowiedzi." },
      { h: "Odpowiedzi trafiają do Ciebie", p: "Firmy odpisują bezpośrednio na Twoją pocztę. Nie wtrącamy się w korespondencję." },
    ],

    packagesTitle: "Pakiety",
    packagesSub: "Cena za cały pakiet. „Wysyłek: 3” oznacza trzy wysyłki do tej bazy w odstępach.",
    groups: {
      fleet:   { title: "Według typu floty", note: "węższa baza — wyższa odpowiedź" },
      general: { title: "Bazy ogólne", note: "maksymalny zasięg, wszystkie typy statków" },
      monthly: { title: "Pakiety miesięczne", note: "kilka wysyłek w miesiącu — do aktywnego szukania" },
      extra:   { title: "Dodatkowo", note: "można zamówić osobno" },
    },
    groupDetail: {
      fleet: "Wąska baza: tylko armatorzy i agencje rekrutujące na ten typ floty. Listów idzie mniej, ale każdy pod właściwy adres, więc odpowiedzi jest więcej niż z bazy ogólnej.",
      general: "Maksymalny zasięg od razu na wszystkie typy statków. Wybierany, gdy jesteś gotów na dowolną flotę albo gdy Twoje stanowisko jest potrzebne wszędzie.",
      monthly: "Kilka wysyłek w ciągu miesiąca w jednej cenie. Do aktywnego szukania, gdy chcesz trafić w kilka fal rekrutacji, a nie w jedną.",
      extra: "Osobna usługa, nie wysyłka. Można zamówić samodzielnie.",
    },
    openDetails: "Szczegóły i zamówienie",
    buyCta: "Kup",
    modalIncluded: "Co obejmuje",
    modalHow: "Jak to działa",
    modalNote: "Nie ma gwarancji kontraktu: wysyłka zwiększa liczbę firm, które zobaczą Twoją aplikację. Decyzję o zatrudnieniu podejmuje firma.",
    close: "Zamknij",
    packages: {
      gen_max_ua: "Ogólna MAX + UA Base",
      gen_mid: "Ogólna Średnia",
      gen_std: "Ogólna Standard",
      gen_eco: "Ogólna Ekonomiczna",
      ua_crewing: "Wszystkie ukraińskie crewingi + Odessa",
      crew_sites: "Portale crewingowe — do wyboru",
      application_form: "Przygotowanie Application Form",
    },
    chipAddresses: "adresów",
    chipSends: "wysyłek",
    once: "jednorazowo",
    perMonth: "miesięcznie",
    choose: "Zostaw zgłoszenie",

    formTitle: "Zgłoszenie na wysyłkę",
    formSub: "Tego pakietu nie da się na razie opłacić na stronie. Zostaw zgłoszenie z CV — wyślemy link do płatności i bierzemy do realizacji.",
    formSubPaid: "Wypełnij formularz i dołącz CV. Dalej płatność — i bierzemy do realizacji.",
    formChosen: "Wybrany pakiet",
    fName: "Imię",
    fEmail: "Email",
    fPhone: "Telefon lub Telegram (opcjonalnie)",
    fRank: "Stanowisko",
    fFleet: "Typ floty",
    fNote: "Komentarz (opcjonalnie)",
    fAny: "Nie podano",
    fPick: "— wybierz pakiet —",
    fCv: "Dołącz CV",
    fCvHint: "PDF lub Word, do 8 MB",
    fCvNote: "To właśnie ten plik sprawdzamy i wysyłamy. Przechowywany prywatnie, nigdzie indziej nie trafia.",
    fCvRemove: "Usuń",
    fCvRequiredTag: "wymagane",
    errCvType: "Przyjmujemy PDF lub Word (.doc, .docx)",
    errCvSize: "Plik za duży — do 8 MB",
    errCvRequired: "Dołącz CV — bez niego nie ma czego wysyłać",
    errPackage: "Wybierz pakiet — bez niego nie wiadomo, gdzie i ile wysłać",
    payTitle: "Został ostatni krok — płatność",
    payBody: "Aplikację mamy. Po opłaceniu bierzemy pakiet do realizacji i napiszemy, gdy wysyłka ruszy.",
    payCta: "Zapłać",
    payNote: "Zamknąłeś stronę przed płatnością? Napisz do nas — wyślemy link ponownie.",
    submit: "Zostaw zgłoszenie",
    sending: "Wysyłamy…",
    okTitle: "Zgłoszenie przyjęte",
    okBody: "Wyślemy link do płatności na podany adres. Po opłaceniu bierzemy wysyłkę do realizacji.",
    another: "Zostaw kolejne",
    errEmail: "Sprawdź adres e-mail",
    errFail: "Nie udało się wysłać. Spróbuj ponownie.",

    notTitle: "Czym to nie jest",
    notBody: [
      "To nie jest opłata za zatrudnienie. Nie bierzemy pieniędzy za kontrakt, miejsce na statku, badania, certyfikaty ani wizy — i nigdy nie będziemy. Jeśli ktoś żąda zapłaty za pracę, to oszustwo, kimkolwiek by nie był.",
      "Płacisz za pracę z dokumentem: przygotowanie aplikacji i jej wysyłkę do bazy adresów. To usługa opracowania, nie pośrednictwo w zatrudnieniu.",
      "Oferty, profil i tworzenie CV na portalu są bezpłatne; aplikowanie i kontakty agencji są w subskrypcji portalu.",
      "SeaJobs.pro to serwis informacyjny, a nie agencja zatrudnienia: nie zatrudniamy, nie pośredniczymy w zatrudnieniu i nie gwarantujemy pracy.",
    ],

    faqTitle: "Częste pytania",
    faq: [
      { q: "Do kogo trafia list?", a: "Do działów kadr armatorów i agencji crewingowych z wybranej bazy. Lista powstaje według typu floty." },
      { q: "Gdzie przyjdą odpowiedzi?", a: "Bezpośrednio na Twoją pocztę — jest wskazana w liście jako adres do odpowiedzi." },
      { q: "Gwarantujecie kontrakt?", a: "Nie. Wysyłka zwiększa liczbę firm, które zobaczą Twoją aplikację. Decyzję o zatrudnieniu podejmuje firma." },
      { q: "Co z moimi danymi?", a: "Wysyłamy tylko to, co podałeś w aplikacji. Dane paszportowe nie trafiają do wysyłki." },
    ],
  },

  en: {
    pill: "Portal service",
    title: "CV distribution to crewing companies",
    lede: "Your application goes straight to the HR desks of shipping companies and crewing agencies — to the base that matches your fleet.",
    soon: "The service is being prepared. We are collecting requests: leave yours and you will be told first, at a discount. No payment is taken yet.",

    howTitle: "How it will work",
    howSub: "From request to the first replies usually takes a few days to a couple of weeks.",
    stepWord: "STEP",
    steps: [
      { h: "You pick a package", p: "By fleet type or from the general base. The address count and the number of sends are shown." },
      { h: "We check the CV", p: "We look at completeness and formatting. If something is missing, we say so before sending." },
      { h: "We send", p: "The letter goes out with your CV attached and your address for replies." },
      { h: "Replies come to you", p: "Companies answer straight to your mailbox. We stay out of the correspondence." },
    ],

    packagesTitle: "Packages",
    packagesSub: "The price is for the whole package. “Sends: 3” means three mailings to that base, spaced out.",
    groups: {
      fleet:   { title: "By fleet type", note: "a narrower base answers more often" },
      general: { title: "General bases", note: "widest reach, every vessel type" },
      monthly: { title: "Monthly packages", note: "several sends across a month — for an active search" },
      extra:   { title: "Extras", note: "can be ordered on its own" },
    },
    groupDetail: {
      fleet: "A narrow base: only the owners and agencies that crew this fleet. Fewer letters go out, but each one lands where it belongs, so more of them are answered than from a general base.",
      general: "The widest reach, every vessel type at once. Chosen when you will take any fleet, or when your rank is wanted everywhere.",
      monthly: "Several sends across one month for a single price. For an active search, when you want to catch more than one hiring wave.",
      extra: "A service in its own right, not a mailing. Can be ordered on its own.",
    },
    openDetails: "Details and order",
    buyCta: "Buy",
    modalIncluded: "What is included",
    modalHow: "How it works",
    modalNote: "No contract is guaranteed: the mailing increases how many companies see your application. Hiring is the company's decision.",
    close: "Close",
    packages: {
      gen_max_ua: "General MAX + UA Base",
      gen_mid: "General Medium",
      gen_std: "General Standard",
      gen_eco: "General Economy",
      ua_crewing: "All Ukrainian crewing agencies + Odesa",
      crew_sites: "Crewing portals — your pick",
      application_form: "Application Form preparation",
    },
    chipAddresses: "addresses",
    chipSends: "sends",
    once: "one-off",
    perMonth: "per month",
    choose: "Request it",

    formTitle: "Request the mailing",
    formSub: "This package cannot be paid for on the site yet. Leave a request with your CV and we will send you a payment link, then start.",
    formSubPaid: "Fill in the form and attach your CV. Payment comes next, then we start.",
    formChosen: "Chosen package",
    fName: "Name",
    fEmail: "Email",
    fPhone: "Phone or Telegram (optional)",
    fRank: "Rank",
    fFleet: "Fleet",
    fNote: "Comment (optional)",
    fAny: "Not specified",
    fPick: "— choose a package —",
    fCv: "Attach your CV",
    fCvHint: "PDF or Word, up to 8 MB",
    fCvNote: "This file is the one we check and send. It is stored privately and goes nowhere else.",
    fCvRemove: "Remove",
    fCvRequiredTag: "required",
    errCvType: "PDF or Word (.doc, .docx), please",
    errCvSize: "That file is too large — 8 MB max",
    errCvRequired: "Attach your CV — there is nothing to send without it",
    errPackage: "Choose a package — without one we do not know where or how much to send",
    payTitle: "One step left — payment",
    payBody: "We have your application. Once it is paid we start on the package and write to you when the mailing goes out.",
    payCta: "Pay",
    payNote: "Closed the page before paying? Write to us and we will send the link again.",
    submit: "Send the request",
    sending: "Sending…",
    okTitle: "Request received",
    okBody: "We will send a payment link to that address. Once it is paid we start on the mailing.",
    another: "Send another",
    errEmail: "Check the email address",
    errFail: "Could not send. Please try again.",

    notTitle: "What this is not",
    notBody: [
      "This is not a fee for employment. We take no money for a contract, a place on board, a medical, certificates or visas — and never will. If anyone asks you to pay for a job, it is a scam, whoever they are.",
      "What is paid for is document work: preparing the application and mailing it to a list of addresses. It is a preparation service, not placement.",
      "Vacancies, the profile and building a CV on the portal are free; applying and agencies' contacts come with the portal's subscription.",
      "SeaJobs.pro is an information service, not an employment agency: we do not hire, do not place seafarers and do not guarantee a job.",
    ],

    faqTitle: "Common questions",
    faq: [
      { q: "Who receives the letter?", a: "HR desks at shipping companies and crewing agencies in the chosen base. The list is built by fleet type." },
      { q: "Where do replies go?", a: "Straight to your mailbox — it is set as the reply address in the letter." },
      { q: "Do you guarantee a contract?", a: "No. The mailing increases how many companies see your application. Hiring is the company's decision." },
      { q: "What about my data?", a: "We send only what you put in your application. Passport details are never included." },
    ],
  },

  ro: {
    pill: "Serviciu al portalului",
    title: "Distribuirea CV-ului către companiile de crewing",
    lede: "Dosarul tău ajunge direct la departamentele de personal ale armatorilor și agențiilor de crewing — pe baza potrivită flotei tale.",
    soon: "Serviciul este în pregătire. Strângem cereri: lasă-o pe a ta — te anunțăm primul și îți facem reducere. Deocamdată nu încasăm plăți.",

    howTitle: "Cum va funcționa",
    howSub: "De la cerere până la primele răspunsuri trec de obicei câteva zile până la două săptămâni.",
    stepWord: "PASUL",
    steps: [
      { h: "Alegi pachetul", p: "După tipul flotei sau din baza generală. Se vede câte adrese și câte trimiteri include." },
      { h: "Verificăm CV-ul", p: "Ne uităm la completitudine și formatare. Dacă lipsește ceva, îți spunem înainte de trimitere." },
      { h: "Trimitem", p: "Scrisoarea pleacă cu CV-ul atașat și cu adresa ta pentru răspuns." },
      { h: "Răspunsurile vin la tine", p: "Companiile răspund direct pe e-mailul tău. Nu intervenim în corespondență." },
    ],

    packagesTitle: "Pachete",
    packagesSub: "Prețul este pentru tot pachetul. „Trimiteri: 3” înseamnă trei trimiteri către acea bază, la interval.",
    groups: {
      fleet:   { title: "După tipul flotei", note: "o bază mai îngustă răspunde mai des" },
      general: { title: "Baze generale", note: "acoperire maximă, toate tipurile de nave" },
      monthly: { title: "Pachete lunare", note: "mai multe trimiteri într-o lună — pentru căutare activă" },
      extra:   { title: "Suplimentar", note: "se poate comanda separat" },
    },
    groupDetail: {
      fleet: "O bază îngustă: doar armatorii și agențiile care recrutează pentru acest tip de flotă. Pleacă mai puține scrisori, dar fiecare la adresa potrivită, deci răspund mai mulți decât dintr-o bază generală.",
      general: "Acoperire maximă, toate tipurile de nave deodată. Se alege când accepți orice flotă sau când funcția ta este căutată peste tot.",
      monthly: "Mai multe trimiteri într-o singură lună, la un singur preț. Pentru căutare activă, când vrei să prinzi mai multe valuri de recrutare.",
      extra: "Un serviciu de sine stătător, nu o distribuire. Se poate comanda separat.",
    },
    openDetails: "Detalii și comandă",
    buyCta: "Cumpără",
    modalIncluded: "Ce include",
    modalHow: "Cum funcționează",
    modalNote: "Nu se garantează niciun contract: distribuirea crește numărul companiilor care îți văd dosarul. Angajarea o decide compania.",
    close: "Închide",
    packages: {
      gen_max_ua: "Generală MAX + UA Base",
      gen_mid: "Generală Medie",
      gen_std: "Generală Standard",
      gen_eco: "Generală Economy",
      ua_crewing: "Toate agențiile ucrainene + Odesa",
      crew_sites: "Portaluri de crewing — la alegere",
      application_form: "Întocmirea Application Form",
    },
    chipAddresses: "adrese",
    chipSends: "trimiteri",
    once: "o singură dată",
    perMonth: "pe lună",
    choose: "Trimite cererea",

    formTitle: "Cerere pentru distribuire",
    formSub: "Acest pachet nu poate fi plătit încă pe site. Lasă cererea cu CV-ul — îți trimitem linkul de plată și începem.",
    formSubPaid: "Completează formularul și atașează CV-ul. Urmează plata, apoi începem.",
    formChosen: "Pachet ales",
    fName: "Nume",
    fEmail: "Email",
    fPhone: "Telefon sau Telegram (opțional)",
    fRank: "Funcție",
    fFleet: "Tipul flotei",
    fNote: "Comentariu (opțional)",
    fAny: "Nespecificat",
    fPick: "— alege un pachet —",
    fCv: "Atașează CV-ul",
    fCvHint: "PDF sau Word, până la 8 MB",
    fCvNote: "Exact acest fișier îl verificăm și îl trimitem. Se păstrează privat și nu ajunge nicăieri altundeva.",
    fCvRemove: "Elimină",
    fCvRequiredTag: "obligatoriu",
    errCvType: "Acceptăm PDF sau Word (.doc, .docx)",
    errCvSize: "Fișier prea mare — maximum 8 MB",
    errCvRequired: "Atașează CV-ul — fără el nu avem ce trimite",
    errPackage: "Alege un pachet — altfel nu știm unde și cât trimitem",
    payTitle: "A mai rămas un pas — plata",
    payBody: "Dosarul a ajuns la noi. După plată punem pachetul în lucru și îți scriem când pleacă distribuirea.",
    payCta: "Plătește",
    payNote: "Ai închis pagina înainte de plată? Scrie-ne și îți trimitem linkul din nou.",
    submit: "Trimite cererea",
    sending: "Se trimite…",
    okTitle: "Cerere primită",
    okBody: "Îți trimitem linkul de plată pe adresa indicată. După plată punem distribuirea în lucru.",
    another: "Mai trimite una",
    errEmail: "Verifică adresa de e-mail",
    errFail: "Trimiterea a eșuat. Încearcă din nou.",

    notTitle: "Ce nu este acest serviciu",
    notBody: [
      "Nu este o taxă pentru angajare. Nu luăm bani pentru contract, pentru un loc la bord, pentru vizita medicală, certificate sau vize — și nu vom lua niciodată. Dacă cineva îți cere bani pentru un loc de muncă, este o înșelătorie, oricine ar fi.",
      "Se plătește munca la document: pregătirea dosarului și trimiterea lui către o listă de adrese. Este un serviciu de întocmire, nu intermediere la angajare.",
      "Posturile, profilul și crearea CV-ului pe portal sunt gratuite; aplicările și contactele agențiilor vin cu abonamentul portalului.",
      "SeaJobs.pro este un serviciu informativ, nu o agenție de ocupare: nu angajăm, nu plasăm navigatori și nu garantăm un loc de muncă.",
    ],

    faqTitle: "Întrebări frecvente",
    faq: [
      { q: "Cine primește scrisoarea?", a: "Departamentele de personal ale armatorilor și agențiilor de crewing din baza aleasă. Lista se face după tipul flotei." },
      { q: "Unde ajung răspunsurile?", a: "Direct pe e-mailul tău — este trecut în scrisoare ca adresă de răspuns." },
      { q: "Garantați un contract?", a: "Nu. Distribuirea crește numărul companiilor care îți văd dosarul. Angajarea o decide compania." },
      { q: "Ce se întâmplă cu datele mele?", a: "Trimitem doar ce ai completat în dosar. Datele de pașaport nu sunt incluse niciodată." },
    ],
  },
};

/** The name shown for a package in one language. */
export function packageName(pkg: BlastPackage, copy: CvBlastCopy): string {
  return pkg.name ?? copy.packages[pkg.code] ?? pkg.code;
}
