// Is this a free public mailbox (Gmail, Ukr.net, Yahoo…)? A company that signs
// up with one is reviewed by an admin before it may search seafarers or write
// to them (see api/company/onboarding); a company on its own domain is not.
//
// FREE_PROVIDERS (lib/companyName.ts) is the shared core; the rest are the
// regional providers crewing companies and seafarers actually use, and the
// country variants of the big three.

import { FREE_PROVIDERS } from "@/lib/companyName";

const MORE = new Set([
  "ukr.net", "i.ua", "meta.ua", "bigmir.net", "email.ua", "online.ua", "yandex.ua", "rambler.ru", "mail.ua",
  "wp.pl", "o2.pl", "interia.pl", "onet.pl", "op.pl", "gazeta.pl", "poczta.fm", "tlen.pl",
  "abv.bg", "mail.bg", "dir.bg", "gmx.de", "web.de", "t-online.de", "freenet.de", "gmx.at", "gmx.ch",
  "seznam.cz", "centrum.cz", "libero.it", "virgilio.it", "laposte.net", "orange.fr", "free.fr", "sfr.fr",
  "rediffmail.com", "tutanota.com", "tuta.io", "mail.com", "inbox.lv", "inbox.lt", "mail.ee",
  "yahoo.co.in", "rocketmail.com", "googlemail.com",
]);

/** Free mailbox: by exact domain, or a yahoo./hotmail./outlook./live. country variant. */
export function isFreeMail(email: string | null | undefined): boolean {
  const domain = (email ?? "").trim().toLowerCase().split("@")[1] ?? "";
  if (!domain) return true;
  if (FREE_PROVIDERS.has(domain) || MORE.has(domain)) return true;
  return /^(yahoo|ymail|hotmail|outlook|live|msn|aol|gmx|yandex|mail|proton|icloud|zoho)\.[a-z.]{2,6}$/.test(domain);
}
