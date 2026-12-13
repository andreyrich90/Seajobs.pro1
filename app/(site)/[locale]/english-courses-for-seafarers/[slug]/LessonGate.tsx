"use client";

import { useEffect, useState } from "react";
import { Lock, PlayCircle, Loader2 } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Link } from "@/i18n/navigation";
import { supabase } from "@/lib/supabase/client";
import type { Lang } from "@/lib/langs";
import type { CourseCopy } from "@/lib/courseCopy";
import type { LessonView } from "@/lib/course";
import LessonClient from "./LessonClient";
import { trackLine } from "@/lib/coursePlan";

// A lesson that comes with the subscription. Its cached page carries only the
// teaser (title, summary, goals, the words it teaches); the content is asked
// for per reader from api/english-course, which hands it to a subscriber or an
// admin and answers {locked} to everyone else.

export type LessonTeaser = { slug: string; track: string; audience: string; title: string; summary: string; goals: string[]; words: string[] };

export default function LessonGate({ teaser, trialSlug, copy: c, locale }: { teaser: LessonTeaser; trialSlug: string | null; copy: CourseCopy; locale: Lang }) {
  const [lesson, setLesson] = useState<LessonView | null>(null);
  const [state, setState] = useState<"loading" | "guest" | "locked" | "error">("loading");
  const [here, setHere] = useState(`/english-courses-for-seafarers/${teaser.slug}`);

  useEffect(() => {
    setHere(window.location.pathname);
    (async () => {
      const headers: Record<string, string> = {};
      try {
        const { data } = await supabase.auth.getSession();
        if (data.session) headers.Authorization = `Bearer ${data.session.access_token}`;
      } catch { /* signed out */ }
      const res = await fetch(`/api/english-course?lesson=${encodeURIComponent(teaser.slug)}&lang=${locale}`, { headers }).catch(() => null);
      const j = res ? await res.json().catch(() => null) : null;
      if (j?.lesson) setLesson(j.lesson);
      else if (j?.locked) setState(j.signedIn ? "locked" : "guest");
      else setState("error");
    })();
  }, [teaser.slug, locale]);

  if (lesson) return <LessonClient lesson={lesson} copy={c} locale={locale} />;

  const back = `/english-courses-for-seafarers/${teaser.slug}`;
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pb-16 pt-8 sm:px-5">
        <Link href="/english-courses-for-seafarers" className="text-sm text-mist hover:text-foam">← {c.back}</Link>
        <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-brassInk">
          {trackLine(teaser.track, teaser.audience, locale)} · {c.paid}
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">{teaser.title}</h1>
        <p className="mt-2 text-mist">{teaser.summary}</p>

        <div className="mt-5 rounded-2xl border border-white/10 bg-card p-4 sm:p-5">
          <p className="text-sm font-semibold text-white">{c.goalsTitle}:</p>
          <ul className="mt-1.5 space-y-1 text-sm text-foam">{teaser.goals.map((g) => <li key={g}>✓ {g}</li>)}</ul>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {teaser.words.map((w) => <span key={w} className="rounded-full border border-white/10 px-2.5 py-0.5 text-xs text-mist">{w}</span>)}
          </div>
        </div>

        <div className="mt-5 rounded-2xl border border-brass/40 bg-gradient-to-br from-brass/15 to-transparent p-5 sm:p-6">
          {state === "loading" ? (
            <p className="flex items-center gap-2 text-sm text-mist"><Loader2 size={16} className="animate-spin" /> {c.loading}</p>
          ) : (
            <>
              <p className="flex items-center gap-2 font-display text-xl font-bold text-white"><Lock size={18} className="text-brassInk" /> {c.lockTitle}</p>
              <p className="mt-2 text-sm text-foam">{c.lockBody}</p>
              <p className="mt-3 rounded-xl border border-coral/40 bg-coral/10 px-3 py-2 text-xs text-foam"><span className="font-semibold text-white">{c.langNote.t}.</span> {c.langNote.d}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link
                  href={state === "locked" ? `/seafarer/subscription?back=${encodeURIComponent(back)}` : "/subscription"}
                  className="rounded-xl bg-gradient-to-br from-brass to-brass2 px-5 py-2.5 text-sm font-bold text-[#061523]"
                >
                  {c.lockBtn}
                </Link>
                {trialSlug && (
                  <Link href={`/english-courses-for-seafarers/${trialSlug}`} className="flex items-center gap-1.5 rounded-xl border border-white/15 px-4 py-2.5 text-sm text-foam hover:border-white/30">
                    <PlayCircle size={16} /> {c.lockTrial}
                  </Link>
                )}
              </div>
              {state === "guest" && (
                <a href={`/auth/login?redirect=${encodeURIComponent(here)}`} className="mt-3 inline-block text-sm text-brassInk hover:underline">{c.lockSignIn}</a>
              )}
            </>
          )}
        </div>
        <p className="mt-8 text-xs text-mist">{c.note}</p>
      </main>
      <Footer />
    </div>
  );
}
