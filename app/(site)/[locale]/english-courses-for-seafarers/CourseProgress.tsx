"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, PlayCircle } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { readCourseDone, readCourseLast, type CourseDone } from "@/lib/courseProgress";

// Client islands on the cached course page: they read the reader's own
// progress from this browser after mount, so the HTML stays the same for all.

function useDone(): CourseDone | null {
  const [done, setDone] = useState<CourseDone | null>(null);
  useEffect(() => { setDone(readCourseDone()); }, []);
  return done;
}

/** The right-hand label of a live lesson: "✓ 87%" once its test is done here. */
export function LessonStatus({ slug, label, className }: { slug: string; label: string; className: string }) {
  const done = useDone();
  const d = done?.[slug];
  if (!d) return <span className={`shrink-0 text-xs ${className}`}>{label}</span>;
  return (
    <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-teal">
      <CheckCircle2 size={13} /> {d.pct}%
    </span>
  );
}

/**
 * "Continue" for a returning reader: the lesson opened last (or, when it is
 * done, the next live one in the plan's order), with how many are done.
 * Renders nothing for a first visit.
 */
export function ContinueCard({
  order, titles, t,
}: {
  order: string[];
  titles: Record<string, string>;
  t: { title: string; done: string; btn: string };
}) {
  const [state, setState] = useState<{ slug: string; n: number } | null>(null);
  useEffect(() => {
    const done = readCourseDone();
    const last = readCourseLast();
    if (!last || !titles[last]) return;
    let slug = last;
    if (done[last]) {
      const next = order.slice(order.indexOf(last) + 1).find((s) => !done[s]) ?? order.find((s) => !done[s]);
      if (next) slug = next;
    }
    setState({ slug, n: order.filter((s) => done[s]).length });
  }, [order, titles]);
  if (!state) return null;
  return (
    <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-teal/40 bg-teal/10 p-4">
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-teal">{t.title}</p>
        <p className="mt-0.5 font-semibold text-white">{titles[state.slug]}</p>
        <p className="mt-0.5 text-xs text-mist">{t.done.replace("{n}", String(state.n)).replace("{m}", String(order.length))}</p>
      </div>
      <Link
        href={`/english-courses-for-seafarers/${state.slug}`}
        className="inline-flex items-center gap-2 rounded-xl bg-teal/90 px-4 py-2.5 text-sm font-bold text-[#061523]"
      >
        <PlayCircle size={16} /> {t.btn}
      </Link>
    </div>
  );
}
