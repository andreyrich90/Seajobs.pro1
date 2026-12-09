"use client";

import { useState } from "react";
import { Link } from "@/i18n/navigation";
import { TrendingUp, ArrowRight } from "lucide-react";
import type { Lang } from "@/lib/langs";
import type { RankSummary, SalaryStats } from "@/lib/salaryStats";

// The salary block in the home page's right column, under the CV tile. The
// full comparison (rank × fleet) is too wide for that column and lives on
// /salaries; here each rank gets one line — the lowest, the median and the
// highest monthly figure among live postings (`SalaryStats.summary`, built in
// lib/salaryStats.ts). Nothing is averaged away: the "up to" column is a real
// offer on the board. The stats already ride in the page, so nothing extra is
// fetched or cached.

const L: Record<string, Record<Lang, string>> = {
  title: { en: "Salaries on the board", ru: "Зарплаты на портале", ua: "Зарплати на порталі", pl: "Płace na portalu", ro: "Salarii pe portal" },
  live: { en: "Live", ru: "Обновляется", ua: "Оновлюється", pl: "Na żywo", ro: "În timp real" },
  sub: {
    en: "Per month, from live vacancies; offshore day rates are on the full table",
    ru: "В месяц, по действующим вакансиям; дневные ставки офшора — в полной таблице",
    ua: "На місяць, за чинними вакансіями; денні ставки офшору — у повній таблиці",
    pl: "Miesięcznie, z aktualnych ofert; stawki dzienne offshore są w pełnej tabeli",
    ro: "Pe lună, din joburile active; tarifele zilnice offshore sunt în tabelul complet",
  },
  officers: { en: "Officers", ru: "Офицеры", ua: "Офіцери", pl: "Oficerowie", ro: "Ofițeri" },
  ratings: { en: "Ratings", ru: "Рядовые", ua: "Рядовий склад", pl: "Załoga", ro: "Nebrevetați" },
  rank: { en: "Rank", ru: "Должность", ua: "Посада", pl: "Stanowisko", ro: "Funcție" },
  from: { en: "from", ru: "от", ua: "від", pl: "od", ro: "de la" },
  typical: { en: "typical", ru: "обычно", ua: "зазвичай", pl: "zwykle", ro: "tipic" },
  upto: { en: "up to", ru: "до", ua: "до", pl: "do", ro: "până la" },
};

function vacancies(n: number, lang: Lang): string {
  const d = n % 10, h = n % 100;
  const form = d === 1 && h !== 11 ? 0 : d >= 2 && d <= 4 && (h < 12 || h > 14) ? 1 : 2;
  switch (lang) {
    case "ru": return `${n} ${["вакансия", "вакансии", "вакансий"][form]}`;
    case "ua": return `${n} ${["вакансія", "вакансії", "вакансій"][form]}`;
    case "pl": return `${n} ${n === 1 ? "oferta" : form === 1 ? "oferty" : "ofert"}`;
    case "ro": return n === 1 ? "1 post" : `${n} ${n % 100 >= 20 || n === 0 ? "de posturi" : "posturi"}`;
    default: return `${n} ${n === 1 ? "vacancy" : "vacancies"}`;
  }
}

// The stats are EUR per month at USD 0.92 (lib/salaryStats TO_EUR); the $ view
// is its exact inverse, so a $24,850 posting reads as $24,850 again.
const EUR_TO_USD = 1 / 0.92;

function fmt(n: number): string {
  if (n >= 1000) {
    const k = n / 1000;
    return (Math.round(k * 10) / 10).toString() + "k";
  }
  return String(n);
}

export default function HomeSalaries({ stats, lang, moreLabel }: { stats: SalaryStats; lang: Lang; moreLabel: string }) {
  const [tab, setTab] = useState<"officers" | "ratings">("officers");
  // Dollars first: most postings on the board are quoted in USD, so the
  // figures match what a seafarer sees on the vacancies themselves.
  const [cur, setCur] = useState<"USD" | "EUR">("USD");
  const t = (k: string) => L[k][lang] ?? L[k].en;

  const summary = stats.summary;
  if (!summary || (!summary.officers.length && !summary.ratings.length)) return null;
  const rows: RankSummary[] = summary[tab].length ? summary[tab] : summary[tab === "officers" ? "ratings" : "officers"];

  const symbol = cur === "EUR" ? "€" : "$";
  const money = (eur: number) => {
    const v = cur === "USD" ? eur * EUR_TO_USD : eur;
    return `${symbol}${fmt(v < 1000 ? Math.round(v / 10) * 10 : Math.round(v / 50) * 50)}`;
  };

  return (
    <div className="rounded-2xl border border-white/10 bg-card p-5 shadow-xl">
      <div className="flex items-center gap-2">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brass/15 text-brassInk">
          <TrendingUp size={17} />
        </span>
        <h3 className="flex-1 font-display text-lg font-bold text-white">{t("title")}</h3>
        <span className="inline-flex items-center gap-1 rounded-full bg-teal/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-teal">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-teal" /> {t("live")}
        </span>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-mist">{t("sub")}</p>

      <div className="mt-4 flex items-center justify-between gap-2">
        <div className="inline-flex rounded-lg border border-white/10 bg-navy/40 p-0.5 text-xs font-semibold">
          {(["officers", "ratings"] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              className={`rounded-md px-3 py-1.5 transition ${tab === k ? "bg-brass text-[#061523]" : "text-mist hover:text-white"}`}
            >
              {t(k)}
            </button>
          ))}
        </div>
        <div className="inline-flex rounded-lg border border-white/10 bg-navy/40 p-0.5 text-xs font-semibold">
          {(["USD", "EUR"] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCur(c)}
              className={`rounded-md px-2.5 py-1.5 transition ${cur === c ? "bg-brass text-[#061523]" : "text-mist hover:text-white"}`}
            >
              {c === "EUR" ? "€" : "$"}
            </button>
          ))}
        </div>
      </div>

      <table className="mt-4 w-full border-collapse text-sm">
        <thead>
          <tr className="text-[11px] uppercase tracking-wide text-mist">
            <th className="pb-2 text-left font-semibold">{t("rank")}</th>
            <th className="pb-2 text-right font-semibold">{t("from")}</th>
            <th className="pb-2 text-right font-semibold">{t("typical")}</th>
            <th className="pb-2 text-right font-semibold">{t("upto")}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.slug} className="border-t border-white/5">
              <td className="py-2.5 pr-2">
                <Link href={`/jobs/rank/${r.slug}`} className="font-semibold text-white transition hover:text-brassInk">
                  {r.names[lang] ?? r.names.en}
                </Link>
                <span className="block text-[11px] text-mist">{vacancies(r.count, lang)}</span>
              </td>
              <td className="py-2.5 pl-2 text-right tabular-nums text-mist">{money(r.min)}</td>
              <td className="py-2.5 pl-2 text-right font-semibold tabular-nums text-white">{money(r.median)}</td>
              <td className="py-2.5 pl-2 text-right font-bold tabular-nums text-brassInk">{money(r.max)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <Link
        href="/salaries"
        className="mt-4 flex items-center justify-between gap-2 border-t border-white/10 pt-4 text-sm font-bold text-brassInk transition hover:gap-3"
      >
        {moreLabel}
        <ArrowRight size={15} />
      </Link>
    </div>
  );
}
