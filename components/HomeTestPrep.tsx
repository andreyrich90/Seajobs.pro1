"use client";

import { Link } from "@/i18n/navigation";
import { ArrowRight, CheckCircle2, Headphones, Anchor, Sparkles, BookOpen } from "lucide-react";
import type { HomeTestCopy } from "@/lib/homeTestCopy";

// "Check your knowledge" in the home page hero, above the new-seafarers strip
// (the owner's wish, 13 December 2026). Two doors into the trainer, Marlins and
// CES, each tagged from=home so test_runs shows how many came from here.
// Copy arrives in one language from the server page (lib/homeTestCopy.ts).

export default function HomeTestPrep({ copy }: { copy: HomeTestCopy }) {
  const cards = [
    { key: "marlins", title: "Marlins", Icon: Headphones, c: copy.marlins },
    { key: "ces", title: "CES", Icon: Anchor, c: copy.ces },
  ] as const;

  return (
    <div className="relative mt-6 overflow-hidden rounded-2xl border border-brass/40 bg-gradient-to-br from-brass/[0.12] via-navy2/80 to-card/90 p-4 shadow-xl sm:p-5">
      <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-brass/15 blur-2xl" />

      <div className="relative">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-brass px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-[#0a1f33]">
          <Sparkles size={12} /> {copy.badge}
        </span>
        <h2 className="mt-3 font-display text-xl font-semibold leading-snug text-foam sm:text-2xl">{copy.title}</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-mist">{copy.lead}</p>

        <ul className="mt-3 grid gap-1.5">
          {copy.points.map((p) => (
            <li key={p} className="flex items-start gap-2 text-sm text-foam/90">
              <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-teal" />
              <span>{p}</span>
            </li>
          ))}
        </ul>

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          {cards.map(({ key, title, Icon, c }) => (
            <Link
              key={key}
              href={`/test-prep?test=${key}&from=home`}
              className="group flex flex-col rounded-xl border border-white/10 bg-navy/60 p-3 transition sm:p-3.5 hover:-translate-y-0.5 hover:border-brass/60 hover:bg-navy/80"
            >
              <div className="flex items-center gap-2 sm:gap-2.5">
                <span className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brass/15 text-brassInk sm:flex">
                  <Icon size={18} />
                </span>
                <div className="min-w-0">
                  <div className="font-display text-lg font-semibold leading-none text-foam">{title}</div>
                  <div className="mt-1 text-xs leading-snug text-mist">{c.sub}</div>
                </div>
              </div>
              <div className="mt-2.5 hidden text-xs leading-relaxed text-mist sm:block">{c.topics}</div>
              <span className="mt-auto inline-flex items-center gap-1.5 pt-3 text-sm font-bold text-brassInk">
                {c.cta} <ArrowRight size={15} className="transition group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}
        </div>

        {/* The course: the free trial lesson, counted in course_runs as from=home. */}
        <div className="mt-2.5 flex flex-wrap items-center gap-3 rounded-xl border border-teal/30 bg-navy/60 p-3 sm:p-3.5">
          <span className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal/15 text-teal sm:flex">
            <BookOpen size={18} />
          </span>
          <div className="min-w-0 flex-1 basis-48">
            <div className="font-display text-base font-semibold leading-snug text-foam">{copy.course.title}</div>
            <div className="mt-0.5 text-xs leading-snug text-mist">{copy.course.sub}</div>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/english-courses-for-seafarers/joining-the-ship?from=home"
              className="group inline-flex items-center gap-1.5 text-sm font-bold text-teal"
            >
              {copy.course.cta} <ArrowRight size={15} className="transition group-hover:translate-x-0.5" />
            </Link>
            <Link href="/english-courses-for-seafarers" className="text-xs text-mist underline-offset-2 hover:text-foam hover:underline">
              {copy.course.all}
            </Link>
          </div>
        </div>

        <p className="mt-3 text-[11px] text-mist/80">{copy.note}</p>
      </div>
    </div>
  );
}
