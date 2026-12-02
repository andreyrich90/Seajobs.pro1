// Where a crewing company is, for the flag on /admin/users.
//
// `companies.location` is free text, and companies write it every way there
// is: "Gdynia, Poland", a full street address, "UK", or just "Szczecin". So:
//
//  1. the country named in the text, through the same normaliser the seafarers'
//     nationalities use — after dropping every token with a digit in it, since
//     street addresses carry things like "19/1UA" that read as Ukraine;
//  2. failing that, a port or city the board's companies actually write alone
//     (the list was taken from the live table in December 2026, not guessed);
//  3. failing that, the country domain of the account's e-mail (".pl", ".ua",
//     ".co.uk") — a ".com" address says nothing and stays unknown.
//
// "International", "Europe", "North Sea" and the like are left unknown on
// purpose: a flag there would be a guess dressed as a fact.

import { normalizeNationality, countryOf, type Country } from "@/lib/nationality";

const CITIES: Record<string, string> = {
  gdynia: "PL", szczecin: "PL", gdansk: "PL", "gdańsk": "PL", warszawa: "PL", warsaw: "PL",
  "świnoujście": "PL", swinoujscie: "PL", sopot: "PL", "kołobrzeg": "PL", kolobrzeg: "PL",
  szemud: "PL", szemod: "PL",
  odessa: "UA", odesa: "UA", "одесса": "UA", "одеса": "UA", kherson: "UA", "херсон": "UA",
  mykolaiv: "UA", nikolaev: "UA", "николаев": "UA", "миколаїв": "UA", izmail: "UA", "измаил": "UA",
  dubai: "AE", "abu dhabi": "AE", sharjah: "AE", fujairah: "AE",
  jeddah: "SA", riyadh: "SA", dammam: "SA",
  mumbai: "IN", kolkata: "IN", chennai: "IN", kochi: "IN",
  constanta: "RO", "constanța": "RO", "constanţa": "RO", bucuresti: "RO", "bucurești": "RO", bucharest: "RO", galati: "RO",
  aberdeen: "GB", hull: "GB", liverpool: "GB", london: "GB", southampton: "GB", bath: "GB", blyth: "GB",
  svendborg: "DK", esbjerg: "DK", copenhagen: "DK",
  "lübeck": "DE", lubeck: "DE", hamburg: "DE", bremen: "DE", rostock: "DE",
  "las palmas": "ES", riga: "LV", klaipeda: "LT", "klaipėda": "LT", tallinn: "EE",
  varna: "BG", burgas: "BG", limassol: "CY", piraeus: "GR", athens: "GR", istanbul: "TR",
  rotterdam: "NL", manila: "PH", makati: "PH", singapore: "SG", novorossiysk: "RU",
};

// Country-code domains that are a country, not a generic suffix (".co", ".me"
// and ".tv" are sold to anyone, so they are not on the list).
const TLD: Record<string, string> = {
  ua: "UA", pl: "PL", ro: "RO", ru: "RU", by: "BY", md: "MD", ge: "GE", bg: "BG", hr: "HR",
  lv: "LV", lt: "LT", ee: "EE", gr: "GR", cy: "CY", mt: "MT", tr: "TR", de: "DE", nl: "NL",
  be: "BE", dk: "DK", no: "NO", se: "SE", fi: "FI", fr: "FR", es: "ES", pt: "PT", it: "IT",
  uk: "GB", ie: "IE", ph: "PH", in: "IN", id: "ID", sg: "SG", ae: "AE", sa: "SA", qa: "QA",
  eg: "EG", za: "ZA", ng: "NG", gh: "GH", jp: "JP", kr: "KR", cn: "CN", tw: "TW", ca: "CA",
};

function fromText(raw: string): string | null {
  const text = raw
    .split(/[\s,;/\\]+/)
    .filter((w) => w && !/\d/.test(w))
    .join(" ");
  const code = normalizeNationality(text);
  if (code) return code;
  const s = text.toLowerCase().replace(/[.()]+/g, " ").replace(/\s+/g, " ").trim();
  if (!s) return null;
  if (CITIES[s]) return CITIES[s];
  for (const [city, c] of Object.entries(CITIES)) {
    if (new RegExp(`(?<![\\p{L}\\p{M}])${city}(?![\\p{L}\\p{M}])`, "u").test(s)) return c;
  }
  return null;
}

/** The company's country, or null when neither the address nor the e-mail says. */
export function companyCountry(location: string | null | undefined, email: string | null | undefined): Country | null {
  const byText = location ? fromText(location) : null;
  if (byText) return countryOf(byText);
  const tld = (email ?? "").toLowerCase().trim().split(".").pop() ?? "";
  const byMail = TLD[tld];
  return byMail ? countryOf(byMail) : null;
}
