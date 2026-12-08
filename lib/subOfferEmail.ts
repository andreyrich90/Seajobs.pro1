// "Your old prices, for one more week" — the letter to seafarers who opened a
// subscription checkout at Buy Me a Coffee and never paid, sent once when the
// checkout moved to monobank (api/admin/subscription, action "offer"), from the
// Brevo sender (news@), replies to partners@. Logged as SUB_OFFER_KIND.
//
// The prices it quotes are OFFER_PLANS and SUB_PLANS, read here, so the letter
// cannot promise a figure the page will not charge. The week itself is the
// seafarer's subscription_offers row, written when the letter goes.

import { OFFER_PLANS, SUB_PLANS, formatMoney, type Currency } from "@/lib/subscription";

export const SUB_OFFER_KIND = "brevo_sub_offer";

type Copy = {
  subject: string;
  preheader: string;
  hello: string;
  title: string;
  p1: string;
  p2: string;
  oldHead: string;
  newHead: string;
  months: (n: number) => string;
  also: string;
  cta: string;
  after: string;
  legal: string;
  footer: string;
  dateLocale: string;
};

const COPY: Record<string, Copy> = {
  en: {
    subject: "SeaJobs subscription: your old prices for one more week",
    preheader: "Until {date}: 3 months for the price of one. Card, Apple Pay or Google Pay.",
    hello: "Hello,",
    title: "Your old prices — until {date}",
    p1: "You started paying for a SeaJobs.pro subscription, but the payment did not go through. We have moved to a new, simpler payment: monobank's secure page — by card, Apple Pay or Google Pay, in euro, dollars or hryvnias.",
    p2: "For one week, until <b>{date}</b>, we keep the old prices for you:",
    oldHead: "Your prices until {date}",
    newHead: "Regular prices after that",
    months: (n) => (n === 1 ? "1 month" : `${n} months`),
    also: "Also payable in dollars and hryvnias.",
    cta: "Subscribe at the old price",
    after: "The subscription opens by itself as soon as the payment goes through: agencies' e-mails and phones, applying without the weekly limit and your CV as PDF and Word.",
    legal: "We never take money for a job, a contract or a place on board — the subscription pays for the portal's tools only.",
    footer: "You get this e-mail because you started a payment on SeaJobs.pro. Don't want such e-mails? Reply “unsubscribe”.",
    dateLocale: "en-GB",
  },
  ru: {
    subject: "Подписка SeaJobs: ваши старые цены ещё неделю",
    preheader: "До {date}: 3 месяца по цене одного. Картой, Apple Pay или Google Pay.",
    hello: "Здравствуйте!",
    title: "Ваши старые цены — до {date}",
    p1: "Вы начинали оплату подписки SeaJobs.pro, но платёж не прошёл. Мы перешли на новую, более простую оплату — защищённую страницу monobank: картой, Apple Pay или Google Pay, в евро, долларах или гривнах.",
    p2: "На одну неделю, до <b>{date}</b>, мы сохранили для вас старые цены:",
    oldHead: "Ваши цены до {date}",
    newHead: "Обычные цены после",
    months: (n) => (n === 1 ? "1 месяц" : n < 5 ? `${n} месяца` : `${n} месяцев`),
    also: "Можно оплатить и в долларах или гривнах.",
    cta: "Оформить по старой цене",
    after: "Подписка откроется сама, как только платёж пройдёт: e-mail и телефоны крюингов, отклики без недельного лимита и ваше CV в PDF и Word.",
    legal: "Мы никогда не берём денег за работу, контракт или место на судне — подписка оплачивает только инструменты портала.",
    footer: "Вы получили это письмо, потому что начинали оплату на SeaJobs.pro. Не хотите таких писем? Ответьте «unsubscribe».",
    dateLocale: "ru-RU",
  },
  ua: {
    subject: "Підписка SeaJobs: ваші старі ціни ще тиждень",
    preheader: "До {date}: 3 місяці за ціною одного. Карткою, Apple Pay або Google Pay.",
    hello: "Вітаємо!",
    title: "Ваші старі ціни — до {date}",
    p1: "Ви починали оплату підписки SeaJobs.pro, але платіж не пройшов. Ми перейшли на нову, простішу оплату — захищену сторінку monobank: карткою, Apple Pay або Google Pay, у євро, доларах чи гривнях.",
    p2: "На один тиждень, до <b>{date}</b>, ми зберегли для вас старі ціни:",
    oldHead: "Ваші ціни до {date}",
    newHead: "Звичайні ціни після",
    months: (n) => (n === 1 ? "1 місяць" : n < 5 ? `${n} місяці` : `${n} місяців`),
    also: "Можна оплатити й у доларах або гривнях.",
    cta: "Оформити за старою ціною",
    after: "Підписка відкриється сама, щойно платіж пройде: e-mail і телефони крюїнгів, відгуки без тижневого ліміту і ваше CV у PDF та Word.",
    legal: "Ми ніколи не беремо грошей за роботу, контракт чи місце на судні — підписка оплачує лише інструменти порталу.",
    footer: "Ви отримали цей лист, бо починали оплату на SeaJobs.pro. Не хочете таких листів? Дайте відповідь «unsubscribe».",
    dateLocale: "uk-UA",
  },
  pl: {
    subject: "Subskrypcja SeaJobs: Twoje stare ceny jeszcze przez tydzień",
    preheader: "Do {date}: 3 miesiące w cenie jednego. Kartą, Apple Pay lub Google Pay.",
    hello: "Dzień dobry,",
    title: "Twoje stare ceny — do {date}",
    p1: "Zacząłeś płatność za subskrypcję SeaJobs.pro, ale nie została zakończona. Przeszliśmy na nową, prostszą płatność — bezpieczną stronę monobank: kartą, Apple Pay lub Google Pay, w euro, dolarach lub hrywnach.",
    p2: "Przez tydzień, do <b>{date}</b>, zachowujemy dla Ciebie stare ceny:",
    oldHead: "Twoje ceny do {date}",
    newHead: "Zwykłe ceny potem",
    months: (n) => (n === 1 ? "1 miesiąc" : n < 5 ? `${n} miesiące` : `${n} miesięcy`),
    also: "Można też zapłacić w dolarach lub hrywnach.",
    cta: "Wykup w starej cenie",
    after: "Subskrypcja otworzy się sama, gdy płatność przejdzie: e-maile i telefony agencji, aplikowanie bez tygodniowego limitu i Twoje CV w PDF i Word.",
    legal: "Nigdy nie bierzemy pieniędzy za pracę, kontrakt ani miejsce na statku — subskrypcja opłaca tylko narzędzia portalu.",
    footer: "Otrzymujesz ten e-mail, bo rozpocząłeś płatność w SeaJobs.pro. Nie chcesz takich wiadomości? Odpowiedz „unsubscribe”.",
    dateLocale: "pl-PL",
  },
  ro: {
    subject: "Abonament SeaJobs: prețurile tale vechi încă o săptămână",
    preheader: "Până pe {date}: 3 luni la prețul uneia. Cu cardul, Apple Pay sau Google Pay.",
    hello: "Bună ziua,",
    title: "Prețurile tale vechi — până pe {date}",
    p1: "Ai început plata unui abonament SeaJobs.pro, dar plata nu s-a finalizat. Am trecut la o plată nouă, mai simplă — pagina securizată monobank: cu cardul, Apple Pay sau Google Pay, în euro, dolari sau grivne.",
    p2: "Timp de o săptămână, până pe <b>{date}</b>, păstrăm pentru tine prețurile vechi:",
    oldHead: "Prețurile tale până pe {date}",
    newHead: "Prețurile obișnuite după",
    months: (n) => (n === 1 ? "1 lună" : `${n} luni`),
    also: "Se poate plăti și în dolari sau grivne.",
    cta: "Abonează-te la prețul vechi",
    after: "Abonamentul se deschide singur imediat ce plata trece: e-mailurile și telefoanele agențiilor, aplicări fără limita săptămânală și CV-ul tău în PDF și Word.",
    legal: "Nu luăm niciodată bani pentru un loc de muncă, un contract sau un loc la bord — abonamentul plătește doar uneltele portalului.",
    footer: "Primești acest e-mail pentru că ai început o plată pe SeaJobs.pro. Nu vrei astfel de e-mailuri? Răspunde „unsubscribe”.",
    dateLocale: "ro-RO",
  },
};

export const OFFER_LANGS = Object.keys(COPY);

function priceRows(c: Copy, lang: string, plans: { months: number; price: Record<Currency, number> }[], highlight: boolean) {
  return plans.map((p) => `<tr>
<td style="padding:8px 12px;border-top:1px solid #e3e7ec;color:#0d1f33;font-size:14px;">${c.months(p.months)}</td>
<td align="right" style="padding:8px 12px;border-top:1px solid #e3e7ec;font-size:${highlight ? 18 : 14}px;font-weight:bold;color:${highlight ? "#b08d1b" : "#3d4b5c"};">${formatMoney(p.price.EUR, "EUR", lang)}</td>
</tr>`).join("");
}

export function subOfferEmail(lang: string, expiresAt: Date): { subject: string; html: string } {
  const l = COPY[lang] ? lang : "en";
  const c = COPY[l];
  const date = expiresAt.toLocaleDateString(c.dateLocale, { timeZone: "Europe/Kyiv", day: "numeric", month: "long" });
  const fill = (s: string) => s.split("{date}").join(date);
  const prefix = l === "en" ? "" : `/${l}`;
  const url = `https://seajobs.pro${prefix}/seafarer/subscription?utm_source=brevo&amp;utm_campaign=sub_offer`;

  const table = (head: string, rows: string, gold: boolean) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid ${gold ? "#ecdfb6" : "#e3e7ec"};border-radius:10px;border-collapse:separate;background:${gold ? "#f7f3e6" : "#ffffff"};margin-bottom:12px;">
<tr><td colspan="2" style="padding:10px 12px;font-size:12px;font-weight:bold;letter-spacing:1px;text-transform:uppercase;color:${gold ? "#b08d1b" : "#6b7785"};">${head}</td></tr>
${rows}
</table>`;

  const html = `<!DOCTYPE html>
<html lang="${l === "ua" ? "uk" : l}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background-color:#f0f2f5;font-family:Arial,Helvetica,sans-serif;">
<div style="display:none;max-height:0;overflow:hidden;">${fill(c.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f0f2f5;padding:24px 0;">
<tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(13,31,51,.12);">
<tr><td style="background:#0d1f33;padding:26px 32px;text-align:center;">
<div style="font-size:26px;font-weight:bold;color:#ffffff;letter-spacing:.5px;">Sea<span style="color:#f2b134;">Jobs</span>.pro</div>
</td></tr>
<tr><td style="padding:30px 32px 6px 32px;">
<p style="margin:0 0 14px 0;font-size:15px;line-height:1.6;color:#3d4b5c;">${c.hello}</p>
<h1 style="margin:0 0 12px 0;font-size:22px;line-height:1.3;color:#0d1f33;">${fill(c.title)}</h1>
<p style="margin:0 0 12px 0;font-size:15px;line-height:1.6;color:#3d4b5c;">${c.p1}</p>
<p style="margin:0;font-size:15px;line-height:1.6;color:#3d4b5c;">${fill(c.p2)}</p>
</td></tr>
<tr><td style="padding:16px 32px 0 32px;">
${table(fill(c.oldHead), priceRows(c, l, Object.values(OFFER_PLANS), true), true)}
${table(c.newHead, priceRows(c, l, Object.values(SUB_PLANS), false), false)}
<p style="margin:0;font-size:12px;color:#6b7785;">${c.also}</p>
</td></tr>
<tr><td style="padding:24px 32px 8px 32px;text-align:center;">
<a href="${url}" style="display:inline-block;background:#f2b134;color:#0d1f33;font-size:16px;font-weight:bold;text-decoration:none;padding:14px 36px;border-radius:8px;">${c.cta}</a>
</td></tr>
<tr><td style="padding:14px 32px 24px 32px;">
<p style="margin:0 0 12px 0;font-size:14px;line-height:1.6;color:#3d4b5c;">${c.after}</p>
<p style="margin:0;font-size:13px;line-height:1.6;color:#6b7785;">${c.legal}</p>
</td></tr>
<tr><td style="background:#0d1f33;padding:18px 32px;text-align:center;">
<p style="margin:0;font-size:12px;color:#aebccb;line-height:1.6;">${c.footer}<br>
<a href="mailto:partners@seajobs.pro" style="color:#7fd1c8;text-decoration:none;">partners@seajobs.pro</a> &nbsp;•&nbsp;
<a href="https://seajobs.pro" style="color:#7fd1c8;text-decoration:none;">seajobs.pro</a></p>
</td></tr>
</table>
</td></tr></table>
</body></html>`;

  return { subject: c.subject, html };
}
