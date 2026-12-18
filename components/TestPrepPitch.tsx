"use client";

import { ArrowRight, CheckCircle2, Crown } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { fillSales, type SalesCopy } from "@/lib/testPrepSales";

// The subscription pitch of the test trainer (lib/testPrepSales.ts): under a
// free test's result and on /test-prep/full. The button goes to /subscription
// with ?back=/test-prep, which sends a signed-in seafarer on to the cabinet's
// checkout and a guest to the plans with registration.

export default function TestPrepPitch({ s, price, n, pct, onCta, compact }: {
  s: SalesCopy;
  price: string;
  n: number;
  /** The reader's score, when shown under a result. */
  pct?: number;
  onCta?: () => void;
  compact?: boolean;
}) {
  const href = "/subscription?back=/test-prep";
  return (
    <div className={`rounded-2xl border border-brass/40 bg-gradient-to-b from-brass/10 to-card ${compact ? "p-4 sm:p-5" : "p-5 sm:p-7"}`}>
      <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brassInk">
        <Crown size={14} /> {s.eyebrow}
      </p>
      <h3 className="mt-2 font-display text-xl font-semibold text-white sm:text-2xl">{s.title}</h3>
      {typeof pct === "number" && (
        <p className="mt-2 text-sm leading-relaxed text-foam">{fillSales(pct >= 70 ? s.hookHigh : s.hookLow, { pct })}</p>
      )}
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {s.perks.map((p) => (
          <li key={p.t} className="flex gap-2.5">
            <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-teal" />
            <span>
              <span className="block text-sm font-semibold text-foam">{fillSales(p.t, { n })}</span>
              <span className="block text-xs leading-relaxed text-mist">{p.d}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm text-mist">{s.bonus}</p>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Link
          href={href}
          onClick={onCta}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-br from-brass to-brass2 px-5 py-3 text-sm font-bold text-[#061523] shadow-lg transition hover:-translate-y-0.5"
        >
          {s.cta} <ArrowRight size={16} />
        </Link>
        <span className="text-sm font-semibold text-foam">{fillSales(s.price, { price })}</span>
      </div>
      <p className="mt-4 text-xs leading-relaxed text-mist">{s.note}</p>
    </div>
  );
}
