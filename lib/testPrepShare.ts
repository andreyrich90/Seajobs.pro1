import { createHmac, timingSafeEqual } from "crypto";
import type { Lang } from "@/lib/langs";
import { RANKS } from "@/lib/testPrepTopics";

// A shareable practice result (/test-prep/r/<token>, 13 December 2026): the
// score, the test and the rank, signed on the server when the test is graded,
// so a link cannot be edited to read 100%. The page and its social card say on
// their face that this is a practice score, not an official Marlins or CES
// result. Server only (crypto).

export type Shared = { pct: number; test: "marlins" | "ces"; rank: string | null; day: string };

function secret(): string {
  const s = process.env.CRON_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!s) throw new Error("No secret to sign results with");
  return `test-share:${s}`;
}
const sig = (payload: string) => createHmac("sha256", secret()).update(payload).digest("base64url").slice(0, 16);

/** "85.marlins.-.20261213.<sig>" — short enough for a URL anyone can paste. */
export function signShare(r: Omit<Shared, "day">, now = new Date()): string {
  const day = now.toISOString().slice(0, 10).replace(/-/g, "");
  const payload = `${Math.max(0, Math.min(100, Math.round(r.pct)))}.${r.test}.${r.rank ?? "-"}.${day}`;
  return `${payload}.${sig(payload)}`;
}

/** The result a token names, or null when it is forged or malformed. */
export function readShare(token: string): Shared | null {
  const parts = decodeURIComponent(token ?? "").split(".");
  if (parts.length !== 5) return null;
  const [p, test, rank, day, s] = parts;
  const payload = `${p}.${test}.${rank}.${day}`;
  const want = Buffer.from(sig(payload));
  const got = Buffer.from(s);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  const pct = Number(p);
  if (!Number.isInteger(pct) || pct < 0 || pct > 100) return null;
  if (test !== "marlins" && test !== "ces") return null;
  if (!/^\d{8}$/.test(day)) return null;
  return { pct, test, rank: rank === "-" ? null : rank, day };
}

export const testName = (r: Shared, lang: Lang) => {
  if (r.test === "marlins") return "Marlins";
  const rk = r.rank ? RANKS.find((x) => x.key === r.rank) : null;
  return rk ? `CES · ${rk.label[lang] ?? rk.label.en}` : "CES";
};
export const testNameEn = (r: Shared) => testName(r, "en");
export const dayText = (day: string) => `${day.slice(6, 8)}.${day.slice(4, 6)}.${day.slice(0, 4)}`;

export const SHARE_COPY: Record<Lang, {
  title: string; h1: string; practice: string; cta: string; ctaNote: string; date: string;
}> = {
  en: {
    title: "{p}% on the {test} practice test | SeaJobs.pro",
    h1: "{p}% on the {test} practice test",
    practice: "A practice score on SeaJobs.pro. It is not an official Marlins or CES result and is not a certificate.",
    cta: "Try the free practice test", ctaNote: "10 questions, the answers are checked at the end.", date: "Taken on",
  },
  ru: {
    title: "{p}% в тренировочном тесте {test} | SeaJobs.pro",
    h1: "{p}% в тренировочном тесте {test}",
    practice: "Тренировочный результат на SeaJobs.pro. Это не официальный результат Marlins или CES и не сертификат.",
    cta: "Пройти бесплатный тест", ctaNote: "10 вопросов, ответы проверяются в конце.", date: "Пройден",
  },
  ua: {
    title: "{p}% у тренувальному тесті {test} | SeaJobs.pro",
    h1: "{p}% у тренувальному тесті {test}",
    practice: "Тренувальний результат на SeaJobs.pro. Це не офіційний результат Marlins чи CES і не сертифікат.",
    cta: "Пройти безкоштовний тест", ctaNote: "10 питань, відповіді перевіряються в кінці.", date: "Пройдено",
  },
  pl: {
    title: "{p}% w teście treningowym {test} | SeaJobs.pro",
    h1: "{p}% w teście treningowym {test}",
    practice: "Wynik treningowy na SeaJobs.pro. To nie jest oficjalny wynik Marlins ani CES i nie jest certyfikatem.",
    cta: "Zrób darmowy test", ctaNote: "10 pytań, odpowiedzi sprawdzane na końcu.", date: "Data",
  },
  ro: {
    title: "{p}% la testul de antrenament {test} | SeaJobs.pro",
    h1: "{p}% la testul de antrenament {test}",
    practice: "Un scor de antrenament pe SeaJobs.pro. Nu este un rezultat oficial Marlins sau CES și nu este un certificat.",
    cta: "Fă testul gratuit", ctaNote: "10 întrebări, răspunsurile se verifică la final.", date: "Data",
  },
};
