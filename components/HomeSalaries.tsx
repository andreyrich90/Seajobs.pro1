"use client";

import { useMemo, useState } from "react";
import { Link } from "@/i18n/navigation";
import { TrendingUp, ArrowRight } from "lucide-react";
import type { Lang } from "@/lib/langs";
import type { SalaryStats, StatRow } from "@/lib/salaryStats";

// The salary block in the home page's right column, under the CV tile. The
// full comparison (rank × fleet) is too wide for that column and lives on
// /salaries; here each rank gets one typical monthly range across the fleets,
// drawn as a bar on a shared scale, from the same `SalaryStats` the page
// already embeds — nothing extra is fetched or cached.

const L: Record<string, Record<Lang, string>> = {
  title: { en: "Salaries on the board", ru: "Зарплаты на портале", ua: "Зарплати на порталі", pl: "Płace na portalu", ro: "Salarii pe portal" },
  live: { en: "Live", ru: "Обновляется", ua: "Оновлюється", pl: "Na żywo", ro: "În timp real" },
  sub: {
    en: "Typical range per month in current vacancies, all fleets except offshore",
    ru: "Типичный диапазон в месяц по текущим вакансиям, все флоты, кроме офшора",
    ua: "Типовий діапазон на місяць за поточними вакансіями, усі флоти, крім офшору",
    pl: "Typowe widełki miesięczne w aktualnych ofertach, wszystkie floty poza offshore",
    ro: "Interval tipic pe lună din joburile curente, toate flotele în afară de offshore",
  },
  officers: { en: "Officers", ru: "Офицеры", ua: "Офіцери", pl: "Oficerowie", ro: "Ofițeri" },
  ratings: { en: "Ratings", ru: "Рядовые", ua: "Рядовий склад", pl: "Załoga", ro: "Nebrevetați" },
};

// Aggregation is in EUR/month (lib/salaryStats); the $ view uses the same
// rough inverse rate as the /salaries widget, so the two never disagree.
const EUR_TO_USD = 1.09;

function fmt(n: number): string {
  if (n >= 1000) {
    const k = n / 1000;
    return (Number.isInteger(k) ? k.toString() : k.toFixed(1).replace(/\.0$/, "")) + "k";
  }
  return String(n);
}

type Line = { slug: string; name: string; lo: number; hi: number; count: number };

/** One range per rank: the count-weighted mean of the fleets' from and to, offshore left out (it is per day). */
function lines(rows: StatRow[], lang: Lang): Line[] {
  const out: Line[] = [];
  for (const r of rows) {
    let n = 0, from = 0, to = 0;
    for (const [key, cell] of Object.entries(r.cells)) {
      if (!cell || key === "offshore") continue;
      n += cell.count;
      from += Math.min(cell.from, cell.to) * cell.count;
      to += Math.max(cell.from, cell.to) * cell.count;
    }
    if (!n) continue;
    out.push({ slug: r.slug, name: r.names[lang] ?? r.names.en, lo: from / n, hi: to / n, count: n });
  }
  return out;
}

export default function HomeSalaries({ stats, lang, moreLabel }: { stats: SalaryStats; lang: Lang; moreLabel: string }) {
  const [tab, setTab] = useState<"officers" | "ratings">("officers");
  const [cur, setCur] = useState<"EUR" | "USD">("EUR");
  const t = (k: string) => L[k][lang] ?? L[k].en;

  const data = useMemo(() => lines(tab === "officers" ? stats.officers : stats.ratings, lang), [stats, tab, lang]);
  if (!lines(stats.officers, lang).length && !lines(stats.ratings, lang).length) return null;

  const conv = (eur: number) => Math.round((cur === "USD" ? eur * EUR_TO_USD : eur) / 50) * 50;
  const symbol = cur === "EUR" ? "€" : "$";
  const min = Math.min(...data.map((d) => d.lo));
  const max = Math.max(...data.map((d) => d.hi));
  const span = Math.max(max - min, 1);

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
          {(["EUR", "USD"] as const).map((c) => (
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

      <ul className="mt-4 flex flex-col gap-3">
        {data.map((d) => {
          const lo = conv(d.lo);
          const hi = conv(d.hi);
          const left = ((d.lo - min) / span) * 100;
          const width = Math.max(((d.hi - d.lo) / span) * 100, 3);
          return (
            <li key={d.slug}>
              <Link href={`/jobs/rank/${d.slug}`} className="group block">
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="truncate font-semibold text-white transition group-hover:text-brassInk">{d.name}</span>
                  <span className="shrink-0 font-bold tabular-nums text-brassInk">
                    {symbol}{fmt(lo)}{hi !== lo ? `–${fmt(hi)}` : ""}
                  </span>
                </div>
                <div className="relative mt-1.5 h-1.5 rounded-full bg-white/5">
                  <div
                    className="absolute inset-y-0 rounded-full bg-gradient-to-r from-brass/60 to-brass2"
                    style={{ left: `${left}%`, width: `${Math.min(width, 100 - left)}%` }}
                  />
                </div>
              </Link>
            </li>
          );
        })}
      </ul>

      <Link
        href="/salaries"
        className="mt-5 flex items-center justify-between gap-2 border-t border-white/10 pt-4 text-sm font-bold text-brassInk transition hover:gap-3"
      >
        {moreLabel}
        <ArrowRight size={15} />
      </Link>
    </div>
  );
}
