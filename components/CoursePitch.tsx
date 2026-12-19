"use client";

import { ArrowRight, CheckCircle2, Crown, Plus } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { fillCourse, type CourseSales } from "@/lib/courseSales";

// The subscription pitch under the free trial lesson's result
// (lib/courseSales.ts). The button goes to /subscription with
// ?back=/english-courses-for-seafarers, which sends a signed-in seafarer on to
// the cabinet's checkout and a guest to the plans with registration.

export default function CoursePitch({ s, price, lessons, pct, onCta }: {
  s: CourseSales;
  price: string;
  lessons: number;
  pct: number;
  onCta?: () => void;
}) {
  const v = { lessons, pct, price };
  return (
    <div className="rounded-2xl border border-brass/40 bg-gradient-to-b from-brass/10 to-card p-5 sm:p-7">
      <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brassInk">
        <Crown size={14} /> {s.eyebrow}
      </p>
      <h3 className="mt-2 font-display text-xl font-semibold text-white sm:text-2xl">{fillCourse(s.title, v)}</h3>
      <p className="mt-2 text-sm leading-relaxed text-foam">{fillCourse(pct >= 70 ? s.hookHigh : s.hookLow, v)}</p>

      <p className="mt-5 text-xs font-bold uppercase tracking-wider text-mist">{s.courseTitle}</p>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2">
        {s.course.map((p) => (
          <li key={p.t} className="flex gap-2.5">
            <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-teal" />
            <span>
              <span className="block text-sm font-semibold text-foam">{fillCourse(p.t, v)}</span>
              <span className="block text-xs leading-relaxed text-mist">{p.d}</span>
            </span>
          </li>
        ))}
      </ul>

      <p className="mt-5 text-xs font-bold uppercase tracking-wider text-mist">{s.alsoTitle}</p>
      <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
        {s.also.map((t) => (
          <li key={t} className="flex gap-2 text-sm text-foam">
            <Plus size={16} className="mt-0.5 shrink-0 text-brassInk" /> {t}
          </li>
        ))}
      </ul>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Link
          href="/subscription?back=/english-courses-for-seafarers"
          onClick={onCta}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-br from-brass to-brass2 px-5 py-3 text-sm font-bold text-[#061523] shadow-lg transition hover:-translate-y-0.5"
        >
          {s.cta} <ArrowRight size={16} />
        </Link>
        <span className="text-sm font-semibold text-foam">{fillCourse(s.price, v)}</span>
      </div>
      <p className="mt-4 text-xs leading-relaxed text-mist">{s.note}</p>
    </div>
  );
}
