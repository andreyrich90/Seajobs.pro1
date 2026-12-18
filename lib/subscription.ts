/**
 * The seafarer subscription: plans, prices, checkout links and the copy around
 * them. Shared by the browser and the server, so nothing here touches the
 * database — the access checks live in lib/subscriptionAccess.ts.
 *
 * What it opens, and what it deliberately does not:
 *
 *   - **Free for everyone signed in:** searching, the profile, and building
 *     and editing the CV.
 *   - **With a subscription:** applying through the portal (the seafarer sends
 *     their CV in one click), a vacancy's e-mail and phone, the "write from my own
 *     mailbox" route, a company's contact people, and the CV files (PDF, image,
 *     Word in every fleet template).
 *
 * What is never paid for is a job: the subscription buys the portal's tools,
 * and every paid page says so in the same breath (MLC 2006 A1.4(5)(b), and
 * the site's own "never pay for a job" notice). While it is on sale the
 * vacancy pages stop claiming `directApply` to Google, since applying needs it.
 *
 * Paid through monobank acquiring (lib/monobank.ts) since December 2026: the
 * site opens an invoice in the currency the seafarer picked — euro by default,
 * dollars, or hryvnias for Ukrainian cards — at the price written here, and
 * the bank's webhook settles it by the invoice id. Nothing is matched by
 * e-mail or by time any more. The amounts are ours, not the provider's, so the
 * figure on the button is the figure charged.
 *
 * One payment, no auto-renewal. Paying again before the window ends adds the
 * months on top of it (see `windowFor`), so renewing early loses nothing.
 */

/** The plans on sale. */
export type PlanId = "1m" | "3m" | "12m";
/** Every plan a stored row may name: "6m" was sold through Buy Me a Coffee until December 2026. */
export type AnyPlanId = PlanId | "6m";

export const PLAN_IDS: PlanId[] = ["1m", "3m", "12m"];

export type Currency = "EUR" | "USD" | "UAH";
/** In the order the page offers them; the first is the default. */
export const CURRENCIES: Currency[] = ["EUR", "USD", "UAH"];
/** ISO 4217 numeric codes, as monobank's `ccy` takes them. */
export const CCY_CODE: Record<Currency, number> = { EUR: 978, USD: 840, UAH: 980 };
export const DEFAULT_CURRENCY: Currency = "EUR";

export function isCurrency(v: unknown): v is Currency {
  return v === "EUR" || v === "USD" || v === "UAH";
}

/** Whole units; the invoice is in cents (`price * 100`). */
export const SUB_PLANS: Record<PlanId, { months: 1 | 3 | 12; price: Record<Currency, number> }> = {
  "1m": { months: 1, price: { EUR: 5, USD: 5, UAH: 230 } },
  "3m": { months: 3, price: { EUR: 8, USD: 8, UAH: 370 } },
  "12m": { months: 12, price: { EUR: 12, USD: 12, UAH: 550 } },
};

export function isPlanId(v: unknown): v is PlanId {
  return v === "1m" || v === "3m" || v === "12m";
}

/**
 * The old prices, for one week: a seafarer who opened a checkout before the
 * switch to monobank and never paid is sent a reminder (api/admin/subscription,
 * action "offer"), and until `subscription_offers.expires_at` the page offers
 * these plans instead of SUB_PLANS. The server decides which table applies —
 * the browser only says which plan.
 */
export type OfferPlanId = "3m" | "6m" | "12m";
export const OFFER_PLAN_IDS: OfferPlanId[] = ["3m", "6m", "12m"];
export const OFFER_PLANS: Record<OfferPlanId, { months: 3 | 6 | 12; price: Record<Currency, number> }> = {
  "3m": { months: 3, price: { EUR: 5, USD: 5, UAH: 230 } },
  "6m": { months: 6, price: { EUR: 8, USD: 8, UAH: 370 } },
  "12m": { months: 12, price: { EUR: 12, USD: 12, UAH: 550 } },
};
export const OFFER_DAYS = 7;

export function isOfferPlanId(v: unknown): v is OfferPlanId {
  return v === "3m" || v === "6m" || v === "12m";
}

/**
 * A plan's price in a currency. Hryvnias follow monobank's EUR/UAH rate when
 * one is known (lib/fxRate.ts: the euro price times the rate, rounded up to a
 * whole hryvnia); the fixed UAH figure above is only the fallback. Euro and
 * dollars are the figures written here.
 */
export function planPrice(price: Record<Currency, number>, currency: Currency, eurUah?: number | null): number {
  if (currency === "UAH" && eurUah && eurUah > 0) return Math.ceil(price.EUR * eurUah);
  return price[currency];
}

/**
 * The Buy Me a Coffee products sold before monobank (3, 6 and 12 months at
 * $5, $8 and $12). No longer offered; kept so api/billing/buymeacoffee still
 * recognises a late payment or a refund for one, and so isForeignProduct()
 * does not take them for the Romana app's. Hide them in Buy Me a Coffee.
 */
export const LEGACY_BMC_PLANS: Record<"3m" | "6m" | "12m", { months: 3 | 6 | 12; usd: number; payUrl: string }> = {
  "3m": { months: 3, usd: 5, payUrl: "https://buymeacoffee.com/seajobs.pro/e/591416" },
  "6m": { months: 6, usd: 8, payUrl: "https://buymeacoffee.com/seajobs.pro/e/591418" },
  "12m": { months: 12, usd: 12, payUrl: "https://buymeacoffee.com/seajobs.pro/e/591420" },
};
export type LegacyPlanId = keyof typeof LEGACY_BMC_PLANS;
const LEGACY_IDS = Object.keys(LEGACY_BMC_PLANS) as LegacyPlanId[];

/**
 * The free tier: vacancies a seafarer without a subscription may open each
 * week (Monday 00:00 Kyiv), each showing its contacts and taking an
 * application. Server side in lib/freeUnlocks.ts; here so pages can say it.
 * Three until 14 December 2026, then one (the owner's decision).
 */
export const FREE_UNLOCKS_PER_WEEK = 1;

/**
 * The other half of the free tier since 14 December 2026: the contacts on one
 * crewing company's page a week (lib/freeUnlocks.ts, api/company-contacts).
 */
export const FREE_COMPANY_UNLOCKS_PER_WEEK = 1;

/**
 * The subscription is on sale, so the locks are on (lib/subscriptionAccess.ts
 * opens everything while this is false). Whether a checkout can be opened at
 * this moment is a separate, server-side question: `monoConfigured()`.
 */
export const SUB_SELLING = true;

/**
 * The provider's own id for a plan, read off its checkout link — the number
 * Buy Me a Coffee also sends as `data.extras[].id` in the payment body. Derived
 * rather than written twice, as for the Word export: a link and an id that
 * disagree would be a bug nobody notices until a payment lands on nothing.
 */
export function planExtraId(plan: LegacyPlanId): number | null {
  const m = /\/e\/(\d+)/.exec(LEGACY_BMC_PLANS[plan].payUrl);
  return m ? Number(m[1]) : null;
}

/**
 * Which plan a payment body names, from the extra ids it carries.
 *
 * `undefined` — the body names no product at all; `null` — it names one, and
 * it is not a subscription. The webhook treats those apart: a subscription is
 * only ever recognised by its id, never guessed from the amount, because $5,
 * $8 and $12 sit right beside the Word export's price.
 */
export function planForExtraIds(ids: number[]): LegacyPlanId | null | undefined {
  if (ids.length === 0) return undefined;
  for (const p of LEGACY_IDS) {
    const id = planExtraId(p);
    if (id !== null && ids.includes(id)) return p;
  }
  return null;
}

/** `n` calendar months after `d`, the day clamped to the target month's length (31 Jan + 1 → 28/29 Feb). */
export function addMonths(d: Date, n: number): Date {
  const y = d.getUTCFullYear();
  const m = d.getUTCMonth() + n;
  const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m, Math.min(d.getUTCDate(), last), d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds()));
}

/**
 * The window a new payment buys: from now, or from the end of the window the
 * seafarer already has, whichever is later. Pure, so the money path can be
 * checked without a database.
 */
export function windowFor(now: Date, currentUntil: Date | null, months: number): { starts: Date; until: Date } {
  const starts = currentUntil && currentUntil > now ? currentUntil : now;
  return { starts, until: addMonths(starts, months) };
}

/**
 * An amount as a reader sees it: "€5", "$5", or "5 €" / "5 $" where the
 * language writes the symbol after the number; hryvnias as "230 грн" in
 * Ukrainian and Russian, "230 UAH" elsewhere. Whole amounts print without
 * decimals — "€5.00" reads like a receipt, not an offer.
 */
export function formatMoney(amount: number, currency: Currency, lang?: string): string {
  const after = lang === "pl" || lang === "ro";
  const n = Number.isInteger(amount) ? String(amount) : amount.toFixed(2).replace(".", after || lang === "ru" || lang === "ua" ? "," : ".");
  if (currency === "UAH") return lang === "ru" || lang === "ua" ? `${n} грн` : `${n} UAH`;
  const sym = currency === "EUR" ? "€" : "$";
  return after ? `${n} ${sym}` : `${sym}${n}`;
}

/** A plan's price in a currency (euro unless said otherwise). */
export function subPrice(plan: PlanId, lang?: string, currency: Currency = DEFAULT_CURRENCY): string {
  return formatMoney(SUB_PLANS[plan].price[currency], currency, lang);
}

/** The cheapest plan's price — what "from {price}" quotes. */
export const SUB_FROM: PlanId = "1m";

/**
 * Fill every `{price}` in a copy object — strings, arrays, nested objects —
 * with the cheapest plan's price in euro, as `lang` writes it. The CV pages carry the
 * token, never the figure, so a price change cannot leave one of them behind.
 */
export function withSubPrice<T>(node: T, lang?: string): T {
  const price = subPrice(SUB_FROM, lang);
  const fill = (n: unknown): unknown => {
    if (typeof n === "string") return n.split("{price}").join(price);
    if (Array.isArray(n)) return n.map(fill);
    if (n && typeof n === "object") {
      return Object.fromEntries(Object.entries(n as Record<string, unknown>).map(([k, v]) => [k, fill(v)]));
    }
    return n;
  };
  return fill(node) as T;
}

/** The lines on a lock — applying, a vacancy's contacts, a company's, the CV files —
 *  and its button. `{price}` in `cta` is the cheapest plan. The full page copy
 *  is in lib/subscriptionCopy.ts, which only the subscription page loads. */
export type SubLock = {
  lockContacts: string;
  /** Under the free-tier box: what the subscription adds on top of it. */
  lockApply: string;
  lockCompany: string;
  lockCv: string;
  cta: string;
  /** The free tier: one vacancy and one company a week (written for one —
   *  reword these if FREE_UNLOCKS_PER_WEEK or FREE_COMPANY_UNLOCKS_PER_WEEK
   *  change). `{date}` is the next Monday, filled by the page. */
  freeTitle: string;
  freeBody: string;
  freeBtn: string;
  /** Under an opened vacancy, while this week's free one is still unspent. */
  freeLeft: string;
  /** Under an opened vacancy once this week's free one is spent. */
  freeLeftNone: string;
  freeUsed: string;
  /** A free open needs a profile that names a person (lib/profileGate.ts). */
  freeNeedProfile: string;
  /** A free open refused: another account used one this week from this device or network. */
  freeShared: string;
  freeProfileBtn: string;
  /** The same for a crewing company's contacts on its page. */
  compTitle: string;
  compBody: string;
  compBtn: string;
  compOpen: string;
  compUsed: string;
  /** On the subscription page: what is left of the week's free tier. */
  weekStatus: string;
};

const SUB_LOCK: Record<string, SubLock> = {
  en: {
    lockContacts: "The agency's e-mail and phone open with a subscription.",
    lockApply: "With a subscription there is no weekly limit: every vacancy, writing from your own mailbox and your CV files.",
    lockCompany: "The company's contacts open with a subscription.",
    lockCv: "Downloading your CV (PDF, image, Word) comes with a subscription. Building and editing it stay free.",
    cta: "Subscribe — from {price}",
    freeTitle: "One vacancy a week — free",
    freeBody: "Open this vacancy's contacts — the agency's e-mail and phone — and apply to it. This week's free vacancy is still yours.",
    freeBtn: "Open contacts — free",
    freeLeft: "This vacancy stays open for you. This week's free vacancy is still unused.",
    freeLeftNone: "This vacancy stays open for you. Your next free vacancy comes on {date}.",
    freeUsed: "This week's free vacancy is used. The next one comes on {date}.",
    freeNeedProfile: "Before the free vacancy, tell us who you are: first name, last name, phone and rank. It takes a minute — the agency should know who is writing.",
    freeShared: "This week's free view has already been used by another account on this device or network. The free view is one per person; beyond it — the subscription.",
    freeProfileBtn: "Fill in the profile",
    compTitle: "One company's contacts a week — free",
    compBody: "Open this company's phones, e-mails and contact people. This week's free company is still yours.",
    compBtn: "Open the contacts — free",
    compOpen: "This company's contacts stay open for you.",
    compUsed: "This week's free company is used. The next one comes on {date}.",
    weekStatus: "Free vacancies left this week: {vac} of {vacLimit}.",
  },
  ru: {
    lockContacts: "E-mail и телефон крюинга открываются с подпиской.",
    lockApply: "С подпиской без недельного лимита: все вакансии, письмо со своей почты и файлы CV.",
    lockCompany: "Контакты компании открываются с подпиской.",
    lockCv: "Скачать CV (PDF, картинка, Word) можно с подпиской. Собирать и редактировать его — бесплатно.",
    cta: "Оформить подписку — от {price}",
    freeTitle: "Одна вакансия в неделю — бесплатно",
    freeBody: "Откройте контакты этой вакансии — e-mail и телефон крюинга — и откликнитесь. Бесплатная вакансия этой недели ещё ваша.",
    freeBtn: "Открыть контакты — бесплатно",
    freeLeft: "Эта вакансия остаётся открытой для вас. Бесплатная вакансия этой недели ещё не использована.",
    freeLeftNone: "Эта вакансия остаётся открытой для вас. Следующая бесплатная — {date}.",
    freeUsed: "Бесплатная вакансия этой недели использована. Следующая — {date}.",
    freeNeedProfile: "Перед бесплатной вакансией расскажите, кто вы: имя, фамилия, телефон и должность. Это минута — крюинг должен знать, кто ему пишет.",
    freeShared: "Бесплатный просмотр этой недели уже использован другим аккаунтом с этого устройства или из этой сети. Бесплатный просмотр — один на человека; дальше — по подписке.",
    freeProfileBtn: "Заполнить профиль",
    compTitle: "Контакты одной компании в неделю — бесплатно",
    compBody: "Откройте телефоны, e-mail и контактных лиц этой компании. Бесплатная компания этой недели ещё ваша.",
    compBtn: "Открыть контакты — бесплатно",
    compOpen: "Контакты этой компании остаются открытыми для вас.",
    compUsed: "Бесплатная компания этой недели использована. Следующая — {date}.",
    weekStatus: "Бесплатных вакансий на этой неделе осталось: {vac} из {vacLimit}.",
  },
  ua: {
    lockContacts: "E-mail і телефон крюїнгу відкриваються з підпискою.",
    lockApply: "З підпискою без тижневого ліміту: усі вакансії, лист зі своєї пошти та файли CV.",
    lockCompany: "Контакти компанії відкриваються з підпискою.",
    lockCv: "Завантажити CV (PDF, картинка, Word) можна з підпискою. Збирати й редагувати його — безкоштовно.",
    cta: "Оформити підписку — від {price}",
    freeTitle: "Одна вакансія на тиждень — безкоштовно",
    freeBody: "Відкрийте контакти цієї вакансії — e-mail і телефон крюїнгу — і відгукніться. Безкоштовна вакансія цього тижня ще ваша.",
    freeBtn: "Відкрити контакти — безкоштовно",
    freeLeft: "Ця вакансія лишається відкритою для вас. Безкоштовна вакансія цього тижня ще не використана.",
    freeLeftNone: "Ця вакансія лишається відкритою для вас. Наступна безкоштовна — {date}.",
    freeUsed: "Безкоштовну вакансію цього тижня використано. Наступна — {date}.",
    freeNeedProfile: "Перед безкоштовною вакансією розкажіть, хто ви: ім'я, прізвище, телефон і посада. Це хвилина — крюїнг має знати, хто йому пише.",
    freeShared: "Безкоштовний перегляд цього тижня вже використав інший акаунт із цього пристрою або з цієї мережі. Безкоштовний перегляд — один на людину; далі — за підпискою.",
    freeProfileBtn: "Заповнити профіль",
    compTitle: "Контакти однієї компанії на тиждень — безкоштовно",
    compBody: "Відкрийте телефони, e-mail і контактних осіб цієї компанії. Безкоштовна компанія цього тижня ще ваша.",
    compBtn: "Відкрити контакти — безкоштовно",
    compOpen: "Контакти цієї компанії лишаються відкритими для вас.",
    compUsed: "Безкоштовну компанію цього тижня використано. Наступна — {date}.",
    weekStatus: "Безкоштовних вакансій цього тижня залишилось: {vac} з {vacLimit}.",
  },
  pl: {
    lockContacts: "E-mail i telefon agencji otwiera subskrypcja.",
    lockApply: "Z subskrypcją bez tygodniowego limitu: wszystkie oferty, list z własnej skrzynki i pliki CV.",
    lockCompany: "Kontakty firmy otwiera subskrypcja.",
    lockCv: "Pobranie CV (PDF, obraz, Word) jest w subskrypcji. Tworzenie i edycja pozostają darmowe.",
    cta: "Wykup subskrypcję — od {price}",
    freeTitle: "Jedna oferta tygodniowo — za darmo",
    freeBody: "Odkryj kontakty tej oferty — e-mail i telefon agencji — i aplikuj. Darmowa oferta tego tygodnia wciąż na ciebie czeka.",
    freeBtn: "Pokaż kontakty — za darmo",
    freeLeft: "Ta oferta pozostaje dla ciebie otwarta. Darmowa oferta tego tygodnia nie została jeszcze wykorzystana.",
    freeLeftNone: "Ta oferta pozostaje dla ciebie otwarta. Kolejna darmowa — {date}.",
    freeUsed: "Darmowa oferta tego tygodnia została wykorzystana. Kolejna — {date}.",
    freeNeedProfile: "Przed darmową ofertą powiedz, kim jesteś: imię, nazwisko, telefon i stanowisko. To minuta — agencja powinna wiedzieć, kto pisze.",
    freeShared: "Darmowy podgląd w tym tygodniu został już wykorzystany przez inne konto z tego urządzenia lub tej sieci. Darmowy podgląd przysługuje jednej osobie; dalej — w subskrypcji.",
    freeProfileBtn: "Uzupełnij profil",
    compTitle: "Kontakty jednej firmy tygodniowo — za darmo",
    compBody: "Odkryj telefony, e-maile i osoby kontaktowe tej firmy. Darmowa firma tego tygodnia wciąż na ciebie czeka.",
    compBtn: "Pokaż kontakty — za darmo",
    compOpen: "Kontakty tej firmy pozostają dla ciebie otwarte.",
    compUsed: "Darmowa firma tego tygodnia została wykorzystana. Kolejna — {date}.",
    weekStatus: "Darmowych ofert w tym tygodniu zostało: {vac} z {vacLimit}.",
  },
  ro: {
    lockContacts: "E-mailul și telefonul agenției se deschid cu abonament.",
    lockApply: "Cu abonament nu ai limită săptămânală: toate posturile, scrisoarea din propriul e-mail și fișierele CV.",
    lockCompany: "Contactele companiei se deschid cu abonament.",
    lockCv: "Descărcarea CV-ului (PDF, imagine, Word) vine cu abonamentul. Construirea și editarea rămân gratuite.",
    cta: "Abonează-te — de la {price}",
    freeTitle: "Un post pe săptămână — gratuit",
    freeBody: "Deschide contactele acestui post — e-mailul și telefonul agenției — și aplică. Postul gratuit al acestei săptămâni este încă al tău.",
    freeBtn: "Deschide contactele — gratuit",
    freeLeft: "Acest post rămâne deschis pentru tine. Postul gratuit al acestei săptămâni nu a fost încă folosit.",
    freeLeftNone: "Acest post rămâne deschis pentru tine. Următorul gratuit — {date}.",
    freeUsed: "Postul gratuit al acestei săptămâni a fost folosit. Următorul — {date}.",
    freeNeedProfile: "Înainte de postul gratuit, spune-ne cine ești: prenume, nume, telefon și funcție. Durează un minut — agenția trebuie să știe cine îi scrie.",
    freeShared: "Vizualizarea gratuită a acestei săptămâni a fost deja folosită de alt cont de pe acest dispozitiv sau din această rețea. Vizualizarea gratuită este una de persoană; mai departe — cu abonament.",
    freeProfileBtn: "Completează profilul",
    compTitle: "Contactele unei companii pe săptămână — gratuit",
    compBody: "Deschide telefoanele, e-mailurile și persoanele de contact ale acestei companii. Compania gratuită a acestei săptămâni este încă a ta.",
    compBtn: "Deschide contactele — gratuit",
    compOpen: "Contactele acestei companii rămân deschise pentru tine.",
    compUsed: "Compania gratuită a acestei săptămâni a fost folosită. Următoarea — {date}.",
    weekStatus: "Posturi gratuite rămase săptămâna aceasta: {vac} din {vacLimit}.",
  },
};

export function subLock(lang: string): SubLock {
  return withSubPrice(SUB_LOCK[lang] ?? SUB_LOCK.en, lang);
}
