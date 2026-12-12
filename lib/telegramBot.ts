import { slugId } from "@/lib/slug";

// Our Telegram bot: the outbound half of the site's Telegram integration.
// (`lib/telegram.ts` is the unrelated inbound half — it scrapes other people's
// public channels for the vacancy collector, and needs no bot token.)
//
// Thin Telegram Bot API client plus the two message shapes the site sends:
// a job-alert DM to a seafarer and a vacancy post for the public channel.
//
// Everything here is best-effort by design. A vacancy import, a company
// publishing a job, or a cron run must never fail because Telegram was down or
// because the bot token isn't configured — the callers treat a false `ok` as
// "try again next sweep", not as an error.

const API = "https://api.telegram.org";

export const SITE = "https://seajobs.pro";

export type TgResult<T = unknown> = { ok: true; result: T } | { ok: false; error: string; blocked?: boolean };

function token(): string | null {
  return process.env.TELEGRAM_BOT_TOKEN?.trim() || null;
}

export function telegramConfigured(): boolean {
  return !!token();
}

// A 429 carries the exact number of seconds to wait. Waiting it out beats
// failing, but only when it is short: a long cool-down belongs to the hourly
// sweeper, not to a request an admin is sitting in front of.
const MAX_RETRY_AFTER_S = 20;

/** Raw Bot API call. Never throws; a missing token is reported, not fatal. */
export async function tgApi<T = unknown>(
  method: string,
  payload: Record<string, unknown> = {},
  attempt = 0,
): Promise<TgResult<T>> {
  const t = token();
  if (!t) return { ok: false, error: "TELEGRAM_BOT_TOKEN not set" };

  try {
    const res = await fetch(`${API}/bot${t}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const body = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      result?: T;
      description?: string;
      error_code?: number;
      parameters?: { retry_after?: number };
    };
    if (res.ok && body.ok) return { ok: true, result: body.result as T };

    // Flood control. Posting several vacancies in a row — an import batch, or
    // a channel backfill — is exactly what trips it, and the message that trips
    // it is otherwise simply lost.
    const retryAfter = body.parameters?.retry_after;
    if (body.error_code === 429 && attempt === 0 && retryAfter && retryAfter <= MAX_RETRY_AFTER_S) {
      console.warn(`[telegram] ${method} rate-limited, retrying in ${retryAfter}s`);
      await new Promise((r) => setTimeout(r, (retryAfter + 1) * 1000));
      return tgApi<T>(method, payload, attempt + 1);
    }

    const error = `HTTP ${res.status}: ${body.description ?? "unknown error"}`;
    // 403 means the user blocked the bot or deleted the chat. That is not a
    // transient failure — the caller should stop writing to this chat id.
    const blocked = body.error_code === 403;
    if (!blocked) console.error(`[telegram] ${method} failed — ${error}`);
    return { ok: false, error, blocked };
  } catch (e) {
    const error = e instanceof Error ? e.message : "network error";
    console.error(`[telegram] ${method} threw — ${error}`);
    return { ok: false, error };
  }
}

/** Escapes the five characters Telegram's HTML parse mode cares about. */
export function esc(s: string | null | undefined): string {
  return (s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function tgSend(
  chatId: string | number,
  html: string,
  opts: { buttonText?: string; buttonUrl?: string } = {},
): Promise<TgResult<{ message_id: number }>> {
  return tgApi<{ message_id: number }>("sendMessage", {
    chat_id: chatId,
    text: html,
    parse_mode: "HTML",
    link_preview_options: { is_disabled: true },
    ...(opts.buttonText && opts.buttonUrl
      ? { reply_markup: { inline_keyboard: [[{ text: opts.buttonText, url: opts.buttonUrl }]] } }
      : {}),
  });
}

/**
 * Send a file. Cannot go through `tgApi`: sendDocument takes multipart, not
 * JSON, and the Bot API will not fetch a URL that needs credentials — which a
 * seafarer's CV always does, since it lives in a private bucket. Handing the
 * bytes over means the file reaches the operator's chat without a readable URL
 * existing anywhere.
 *
 * The Bot API caps a document at 50 MB; callers cap far lower than that.
 */
export async function tgSendDocument(
  chatId: string | number,
  file: { name: string; type: string; bytes: ArrayBuffer },
  caption?: string,
): Promise<TgResult<{ message_id: number }>> {
  const t = token();
  if (!t) return { ok: false, error: "TELEGRAM_BOT_TOKEN not set" };

  const form = new FormData();
  form.append("chat_id", String(chatId));
  if (caption) {
    form.append("caption", caption.slice(0, 1024)); // Telegram's caption limit
    form.append("parse_mode", "HTML");
  }
  form.append(
    "document",
    new Blob([file.bytes], { type: file.type || "application/octet-stream" }),
    file.name,
  );

  try {
    const res = await fetch(`https://api.telegram.org/bot${t}/sendDocument`, {
      method: "POST",
      body: form,
    });
    const json = (await res.json()) as { ok?: boolean; result?: { message_id: number }; description?: string };
    if (!json.ok || !json.result) return { ok: false, error: String(json.description ?? res.status) };
    return { ok: true, result: json.result };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

/** The bot's @username, needed to build deep links. Cached — it never changes. */
let cachedUsername: string | null = null;
export async function botUsername(): Promise<string | null> {
  const configured = process.env.TELEGRAM_BOT_USERNAME?.trim().replace(/^@/, "");
  if (configured) return configured;
  if (cachedUsername) return cachedUsername;

  const me = await tgApi<{ username?: string }>("getMe");
  if (!me.ok || !me.result.username) return null;
  cachedUsername = me.result.username;
  return cachedUsername;
}

/* ── Copy ───────────────────────────────────────────────────────────────────
   Telegram messages are written per language rather than through lib/i18n's
   `T`: these strings are only ever rendered server-side, and the bot has to
   answer people who have never had a locale on the site (the /start of someone
   who found the channel first). */

export type TgLang = "en" | "ru" | "ua" | "pl" | "ro";

const LANGS: TgLang[] = ["en", "ru", "ua", "pl", "ro"];

/** Maps anything (a site locale, a Telegram `language_code`) onto our five. */
export function tgLang(raw: string | null | undefined): TgLang {
  const s = (raw ?? "").toLowerCase().slice(0, 2);
  if (s === "uk") return "ua"; // Telegram uses the ISO code, our URLs use /ua
  return (LANGS as string[]).includes(s) ? (s as TgLang) : "en";
}

export const TG_COPY: Record<TgLang, {
  linked: string;
  linkedHint: string;
  alreadyLinked: string;
  badCode: string;
  unlinked: string;
  notLinked: string;
  help: string;
  newJob: string;
  view: string;
  why: string;
  rank: string;
  vessel: string;
  salary: string;
  contract: string;
  joining: string;
  asap: string;
  perMonth: string;
  perDay: string;
  from: string;
  upTo: string;
  digest: string;
  allJobs: string;
}> = {
  en: {
    linked: "✅ Telegram connected.",
    linkedHint: "You will get a message here as soon as a vacancy matching your job alert is posted. Send /stop to turn it off.",
    alreadyLinked: "This Telegram account is already connected to a SeaJobs.pro profile.",
    badCode: "That link has expired. Open your SeaJobs.pro dashboard and press “Connect Telegram” again.",
    unlinked: "🔕 Disconnected. You will no longer get job alerts here.",
    notLinked: "This Telegram account is not connected to a SeaJobs.pro profile.",
    help: "I send job alerts from SeaJobs.pro.\n\nTo connect: open your dashboard on seajobs.pro and press “Connect Telegram”.\n/stop — turn alerts off.",
    newJob: "New vacancy for your rank",
    view: "Open vacancy",
    why: "You get this because of your job alert on SeaJobs.pro. /stop to turn it off.",
    rank: "Rank", vessel: "Vessel", salary: "Salary", contract: "Contract", joining: "Joining",
    asap: "ASAP", perMonth: "per month", perDay: "per day", from: "from", upTo: "up to",
    digest: "New vacancies", allJobs: "All vacancies",
  },
  ru: {
    linked: "✅ Telegram подключён.",
    linkedHint: "Как только появится вакансия по вашей подписке, пришлём сообщение сюда. Отключить — команда /stop.",
    alreadyLinked: "Этот аккаунт Telegram уже привязан к профилю на SeaJobs.pro.",
    badCode: "Ссылка устарела. Откройте кабинет на SeaJobs.pro и нажмите «Подключить Telegram» ещё раз.",
    unlinked: "🔕 Отключено. Уведомления о вакансиях сюда больше не придут.",
    notLinked: "Этот аккаунт Telegram не привязан к профилю на SeaJobs.pro.",
    help: "Я присылаю уведомления о вакансиях с SeaJobs.pro.\n\nЧтобы подключить: откройте кабинет на seajobs.pro и нажмите «Подключить Telegram».\n/stop — отключить уведомления.",
    newJob: "Новая вакансия по вашей должности",
    view: "Открыть вакансию",
    why: "Это уведомление по вашей подписке на SeaJobs.pro. Отключить — /stop.",
    rank: "Должность", vessel: "Тип судна", salary: "Зарплата", contract: "Контракт", joining: "Посадка",
    asap: "ASAP", perMonth: "в месяц", perDay: "в сутки", from: "от", upTo: "до",
    digest: "Новые вакансии", allJobs: "Все вакансии",
  },
  ua: {
    linked: "✅ Telegram підключено.",
    linkedHint: "Щойно з’явиться вакансія за вашою підпискою, надішлемо повідомлення сюди. Вимкнути — команда /stop.",
    alreadyLinked: "Цей акаунт Telegram уже прив’язано до профілю на SeaJobs.pro.",
    badCode: "Посилання застаріло. Відкрийте кабінет на SeaJobs.pro і натисніть «Підключити Telegram» ще раз.",
    unlinked: "🔕 Вимкнено. Сповіщення про вакансії сюди більше не надходитимуть.",
    notLinked: "Цей акаунт Telegram не прив’язано до профілю на SeaJobs.pro.",
    help: "Я надсилаю сповіщення про вакансії з SeaJobs.pro.\n\nЩоб підключити: відкрийте кабінет на seajobs.pro і натисніть «Підключити Telegram».\n/stop — вимкнути сповіщення.",
    newJob: "Нова вакансія за вашою посадою",
    view: "Відкрити вакансію",
    why: "Це сповіщення за вашою підпискою на SeaJobs.pro. Вимкнути — /stop.",
    rank: "Посада", vessel: "Тип судна", salary: "Зарплата", contract: "Контракт", joining: "Посадка",
    asap: "ASAP", perMonth: "на місяць", perDay: "на добу", from: "від", upTo: "до",
    digest: "Нові вакансії", allJobs: "Усі вакансії",
  },
  pl: {
    linked: "✅ Telegram połączony.",
    linkedHint: "Gdy pojawi się oferta zgodna z Twoim powiadomieniem, napiszemy tutaj. Wyłączenie — komenda /stop.",
    alreadyLinked: "To konto Telegram jest już połączone z profilem na SeaJobs.pro.",
    badCode: "Link wygasł. Otwórz panel na SeaJobs.pro i naciśnij „Połącz Telegram” ponownie.",
    unlinked: "🔕 Wyłączone. Nie będziesz już tu otrzymywać powiadomień o ofertach.",
    notLinked: "To konto Telegram nie jest połączone z profilem na SeaJobs.pro.",
    help: "Wysyłam powiadomienia o ofertach z SeaJobs.pro.\n\nAby połączyć: otwórz panel na seajobs.pro i naciśnij „Połącz Telegram”.\n/stop — wyłącz powiadomienia.",
    newJob: "Nowa oferta na Twoje stanowisko",
    view: "Otwórz ofertę",
    why: "To powiadomienie z Twojej subskrypcji na SeaJobs.pro. Wyłączenie — /stop.",
    rank: "Stanowisko", vessel: "Typ statku", salary: "Stawka", contract: "Kontrakt", joining: "Zaokrętowanie",
    asap: "ASAP", perMonth: "miesięcznie", perDay: "dziennie", from: "od", upTo: "do",
    digest: "Nowe oferty", allJobs: "Wszystkie oferty",
  },
  ro: {
    linked: "✅ Telegram conectat.",
    linkedHint: "De îndată ce apare un post care se potrivește abonării tale, îți scriem aici. Dezactivare — comanda /stop.",
    alreadyLinked: "Acest cont Telegram este deja conectat la un profil de pe SeaJobs.pro.",
    badCode: "Linkul a expirat. Deschide contul pe SeaJobs.pro și apasă din nou „Conectează Telegram”.",
    unlinked: "🔕 Dezactivat. Nu vei mai primi aici anunțuri de posturi.",
    notLinked: "Acest cont Telegram nu este conectat la un profil de pe SeaJobs.pro.",
    help: "Trimit anunțuri de posturi de pe SeaJobs.pro.\n\nPentru a conecta: deschide contul pe seajobs.pro și apasă „Conectează Telegram”.\n/stop — dezactivează anunțurile.",
    newJob: "Post nou pentru funcția ta",
    view: "Deschide anunțul",
    why: "Primești asta datorită abonării tale pe SeaJobs.pro. Dezactivare — /stop.",
    rank: "Funcție", vessel: "Tip navă", salary: "Salariu", contract: "Contract", joining: "Îmbarcare",
    asap: "ASAP", perMonth: "pe lună", perDay: "pe zi", from: "de la", upTo: "până la",
    digest: "Posturi noi", allJobs: "Toate posturile",
  },
};

/* ── Vacancy rendering ──────────────────────────────────────────────────── */

export type TgVacancy = {
  id: string;
  title: string;
  rank?: string | null;
  vessel_type?: string | null;
  salary_from?: number | null;
  salary_to?: number | null;
  salary_period?: string | null;
  currency?: string | null;
  contract_duration?: string | null;
  joining_date?: string | null;
  companies?: { name?: string | null } | null;
};

/**
 * Links carry the reader's locale. Sending a Russian-speaking channel to the
 * English page would undo the point of writing the post in Russian. English is
 * the unprefixed default (localePrefix: "as-needed"), same as on the site.
 */
export function vacancyUrl(v: Pick<TgVacancy, "id" | "title">, lang: TgLang = "en"): string {
  const prefix = lang === "en" ? "" : `/${lang}`;
  return `${SITE}${prefix}/jobs/${slugId(v.title, v.id)}`;
}

function money(v: TgVacancy, c: (typeof TG_COPY)[TgLang]): string | null {
  const cur = v.currency || "USD";
  const per = v.salary_period === "day" ? c.perDay : c.perMonth;
  const n = (x: number) => x.toLocaleString("en-US").replace(/,/g, " ");
  if (v.salary_from && v.salary_to && v.salary_from !== v.salary_to)
    return `${n(v.salary_from)}–${n(v.salary_to)} ${cur} ${per}`;
  if (v.salary_from && v.salary_from === v.salary_to) return `${n(v.salary_from)} ${cur} ${per}`;
  if (v.salary_from) return `${c.from} ${n(v.salary_from)} ${cur} ${per}`;
  if (v.salary_to) return `${c.upTo} ${n(v.salary_to)} ${cur} ${per}`;
  return null;
}

function joiningDate(iso: string | null | undefined, c: (typeof TG_COPY)[TgLang]): string {
  if (!iso) return c.asap;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return c.asap;
  return d.toISOString().slice(0, 10).split("-").reverse().join(".");
}

/**
 * The body both message shapes share: company, then the facts a seafarer scans
 * for. Every line is optional — an imported posting often has only a title.
 */
function vacancyLines(v: TgVacancy, c: (typeof TG_COPY)[TgLang]): string {
  const rows: string[] = [];
  if (v.rank) rows.push(`${c.rank}: <b>${esc(v.rank)}</b>`);
  if (v.vessel_type) rows.push(`${c.vessel}: <b>${esc(v.vessel_type)}</b>`);
  const m = money(v, c);
  if (m) rows.push(`${c.salary}: <b>${esc(m)}</b>`);
  if (v.contract_duration) rows.push(`${c.contract}: <b>${esc(v.contract_duration)}</b>`);
  rows.push(`${c.joining}: <b>${esc(joiningDate(v.joining_date, c))}</b>`);
  return rows.join("\n");
}

/** A job-alert DM: what matched, why, and one button to the posting. */
export function alertMessage(v: TgVacancy, lang: TgLang): string {
  const c = TG_COPY[lang];
  const company = v.companies?.name?.trim();
  return [
    `🔔 <b>${esc(c.newJob)}</b>`,
    "",
    `<b>${esc(v.title)}</b>`,
    company ? esc(company) : null,
    "",
    vacancyLines(v, c),
    "",
    `<a href="${vacancyUrl(v, lang)}">${esc(c.view)} →</a>`,
    "",
    `<i>${esc(c.why)}</i>`,
  ]
    .filter((l) => l !== null)
    .join("\n");
}

/** A channel post. Same facts, no per-user footer, hashtags for channel search. */
export function channelMessage(v: TgVacancy, lang: TgLang): string {
  const c = TG_COPY[lang];
  const company = v.companies?.name?.trim();
  // Hashtags let people filter a busy channel by rank or fleet, which is how
  // crewing channels are actually browsed.
  const tags = [v.rank, v.vessel_type].filter(Boolean).map((s) => hashtag(s as string));
  return [
    `⚓️ <b>${esc(v.title)}</b>`,
    company ? esc(company) : null,
    "",
    vacancyLines(v, c),
    "",
    `<a href="${vacancyUrl(v, lang)}">${esc(c.view)} →</a>`,
    tags.length ? `\n${tags.join(" ")}` : null,
  ]
    .filter((l) => l !== null)
    .join("\n");
}

/** Hashtag form of a rank or vessel type: letters and digits, the rest as "_". */
function hashtag(s: string): string {
  return `#${s.replace(/[^\p{L}\p{N}]+/gu, "_").replace(/^_+|_+$/g, "")}`;
}

/** Link to the board in the bot's language, for the digest's button. */
export function jobsUrl(lang: TgLang = "en"): string {
  return `${SITE}${lang === "en" ? "" : `/${lang}`}/jobs`;
}

/** Telegram refuses a message over 4,096 characters; leave room for entities. */
export const DIGEST_TEXT_MAX = 3900;

/**
 * One channel post for several vacancies: a numbered list, each title linking
 * to its page, with company, salary and joining date on one line under it, and
 * the ranks and vessel types as hashtags at the end. Returns the text and how
 * many vacancies fitted — a long batch is cut, and the rest waits for the next
 * digest.
 */
export function channelDigest(vs: TgVacancy[], lang: TgLang): { text: string; used: number } {
  const c = TG_COPY[lang];
  const item = (v: TgVacancy, i: number) => {
    const facts = [
      v.companies?.name?.trim() || null,
      v.vessel_type && !v.title.toLowerCase().includes(v.vessel_type.toLowerCase()) ? v.vessel_type : null,
      money(v, c) ? `💰 ${money(v, c)}` : null,
      `🗓 ${joiningDate(v.joining_date, c)}`,
    ].filter(Boolean) as string[];
    return `${i + 1}. <a href="${vacancyUrl(v, lang)}"><b>${esc(v.title)}</b></a>\n${esc(facts.join(" · "))}`;
  };
  const build = (list: TgVacancy[]) => {
    const tags = [...new Set(list.flatMap((v) => [v.rank, v.vessel_type]).filter(Boolean).map((s) => hashtag(s as string)))]
      .slice(0, 12);
    return [
      `⚓️ <b>${esc(c.digest)} · ${list.length}</b>`,
      "",
      list.map(item).join("\n\n"),
      tags.length ? `\n${tags.join(" ")}` : null,
    ]
      .filter((l) => l !== null)
      .join("\n");
  };
  let used = vs.length;
  let text = build(vs);
  while (used > 1 && text.length > DIGEST_TEXT_MAX) {
    used--;
    text = build(vs.slice(0, used));
  }
  return { text, used };
}

/**
 * The one language the bot writes in — channel posts, job-alert DMs and the
 * replies to /start and /stop alike.
 *
 * English by default, and deliberately not per-seafarer. A vacancy's own
 * content (rank, vessel type, contract) is English wherever it came from, so a
 * localised wrapper around it read as a mix rather than as a translation; and
 * English is the working language at sea, which is why the site can afford to
 * speak it here even though the website itself is in five.
 *
 * `TELEGRAM_LANG` overrides it (en | ru | ua | pl | ro) for everything at once.
 */
export function botLang(): TgLang {
  return tgLang(process.env.TELEGRAM_LANG || "en");
}

export function channelId(): string | null {
  return process.env.TELEGRAM_CHANNEL_ID?.trim() || null;
}

/**
 * The chats that get the operator notifications — a new CV-distribution
 * request, a click on the pay button, a payment.
 *
 * `TELEGRAM_ADMIN_CHAT_ID` holds one id or several separated by commas, so a
 * second person is added by editing an environment variable rather than by
 * touching three routes. A group's id works here exactly like a private chat's
 * and is usually the better answer: after that the recipients are managed in
 * Telegram and nothing has to be redeployed.
 *
 * Mind that a group which Telegram promotes to a supergroup changes its id from
 * `-123…` to `-100123…`. Nothing errors when that happens — the notifications
 * simply stop — so re-read the id with the bot's /id command once the group is
 * settled.
 */
export function adminChatIds(): string[] {
  return chatIdList(process.env.TELEGRAM_ADMIN_CHAT_ID);
}

/**
 * The chats told about seafarer subscriptions (and the old Word export): a
 * payment, an unmatched payment, a refund. Nothing in them is work for the
 * people running the CV distribution, so `TELEGRAM_SUBSCRIPTION_CHAT_ID` —
 * one id or several, like the admin list — sends them elsewhere. Unset, they
 * go to the admin chats as before.
 */
export function subscriptionChatIds(): string[] {
  const own = chatIdList(process.env.TELEGRAM_SUBSCRIPTION_CHAT_ID);
  return own.length ? own : adminChatIds();
}

function chatIdList(raw: string | undefined): string[] {
  return (raw ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Send the same message to every operator chat.
 *
 * One recipient failing must not stop the others — a blocked bot or a stale
 * group id is exactly the case this exists for — so each send is awaited
 * separately and its error logged rather than thrown. The caller gets how many
 * actually went out.
 */
export async function tgSendAdmins(
  html: string,
  opts: { buttonText?: string; buttonUrl?: string } = {},
  to: string[] = adminChatIds(),
): Promise<number> {
  let sent = 0;
  for (const chatId of to) {
    const res = await tgSend(chatId, html, opts);
    if (res.ok) sent++;
    else console.error(`[telegram] admin ${chatId}: ${res.error}`);
  }
  return sent;
}

/** The same fan-out for a file. See `tgSendAdmins`. */
export async function tgSendAdminsDocument(
  file: { name: string; type: string; bytes: ArrayBuffer },
  caption?: string,
): Promise<number> {
  let sent = 0;
  for (const chatId of adminChatIds()) {
    const res = await tgSendDocument(chatId, file, caption);
    if (res.ok) sent++;
    else console.error(`[telegram] admin doc ${chatId}: ${res.error}`);
  }
  return sent;
}
