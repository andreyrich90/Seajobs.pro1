import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { BookOpen, Headphones, ListChecks, PlayCircle, Volume2, Lock, Clock, Languages, ChevronDown } from "lucide-react";
import { routing } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { OG_LOCALE, alternateOgLocales, hreflangAlternates, canonicalUrl, DEFAULT_OG_IMAGE } from "@/lib/seo";
import type { Lang } from "@/lib/langs";
import { COURSE_COPY } from "@/lib/courseCopy";
import { pick } from "@/lib/course";
import { COURSE_PLAN, TRACKS, audienceLabel, groupRanks, planTitle, trackLabel } from "@/lib/coursePlan";
import { liveLessons } from "@/lib/courseData";
import { courseFaq } from "@/lib/courseFaq";
import { ContinueCard, LessonStatus } from "./CourseProgress";

// /english-courses-for-seafarers — the maritime English course: what a lesson holds, the
// free trial lesson, and the plan (modules without a live lesson read "in
// preparation"). Lessons live in course_lessons (lib/course.ts).

export const revalidate = 3600;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const c = COURSE_COPY[locale as Lang] ?? COURSE_COPY.en;
  return {
    title: c.metaTitle,
    description: c.metaDesc,
    keywords: "english courses for seafarers, maritime english course, marlins preparation, english for seafarers, курсы английского для моряков, морской английский курс, подготовка к marlins, морська англійська",
    openGraph: {
      images: [DEFAULT_OG_IMAGE],
      title: c.metaTitle,
      description: c.metaDesc,
      type: "website",
      siteName: "SeaJobs.pro",
      locale: OG_LOCALE[locale],
      alternateLocale: alternateOgLocales(locale),
    },
    twitter: { card: "summary_large_image", title: c.metaTitle, description: c.metaDesc },
    alternates: { canonical: canonicalUrl("/english-courses-for-seafarers", locale), languages: hreflangAlternates("/english-courses-for-seafarers") },
  };
}

const ICONS = [Volume2, Headphones, BookOpen, ListChecks];

export default async function EnglishCoursePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const lang = locale as Lang;
  const c = COURSE_COPY[lang] ?? COURSE_COPY.en;
  const lessons = await liveLessons();
  const trial = lessons.find((l) => l.free);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Course",
    name: c.h1,
    description: c.metaDesc,
    inLanguage: "en",
    url: canonicalUrl("/english-courses-for-seafarers", locale),
    provider: { "@type": "Organization", name: "SeaJobs.pro", sameAs: "https://seajobs.pro" },
  };
  // Live lessons in the plan's order (then any the plan does not name), for "continue".
  const planOrder = COURSE_PLAN.flatMap((g) => g.lessons.map((x) => x.slug));
  const liveOrder = [
    ...planOrder.filter((s) => lessons.some((l) => l.slug === s)),
    ...lessons.map((l) => l.slug).filter((s) => !planOrder.includes(s)),
  ];
  const liveTitles = Object.fromEntries(lessons.map((l) => [l.slug, pick(l.title, lang)]));
  // The FAQ in the reader's language; the same strings are shown and marked up.
  const faq = courseFaq(lang, lessons.length);
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.items.map((i) => ({ "@type": "Question", name: i.q, acceptedAnswer: { "@type": "Answer", text: i.a } })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
      <div className="flex min-h-screen flex-col">
        <Header />
        <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-5">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brass/40 bg-brass/10 px-3 py-1 text-xs font-semibold text-brassInk">
            <PlayCircle size={14} /> {c.trialBadge}
          </span>
          <h1 className="mt-3 font-display text-3xl font-bold text-white sm:text-4xl">{c.h1}</h1>
          <p className="mt-3 max-w-2xl text-mist">{c.lede}</p>
          <div className="mt-5 flex gap-3 rounded-2xl border border-coral/40 bg-coral/10 p-4">
            <Languages size={20} className="mt-0.5 shrink-0 text-coral" />
            <div>
              <p className="font-semibold text-white">{c.langNote.t}</p>
              <p className="mt-0.5 text-sm text-foam">{c.langNote.d}</p>
            </div>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {c.inside.map((it, i) => {
              const Icon = ICONS[i] ?? BookOpen;
              return (
                <div key={it.t} className="flex gap-3 rounded-2xl border border-white/10 bg-card p-4">
                  <Icon size={22} className="mt-0.5 shrink-0 text-brassInk" />
                  <div>
                    <p className="font-semibold text-white">{it.t}</p>
                    <p className="mt-0.5 text-sm text-mist">{it.d}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <ContinueCard order={liveOrder} titles={liveTitles} t={c.cont} />

          {trial && (
            <div className="mt-8 rounded-2xl border border-brass/40 bg-gradient-to-br from-brass/15 to-transparent p-5 sm:p-6">
              <p className="text-xs font-semibold uppercase tracking-wide text-brassInk">
                {trackLabel(trial.track, lang)} · {c.free} · <Clock size={12} className="inline" /> {c.trialMinutes}
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-white">{pick(trial.title, lang)}</h2>
              <p className="mt-2 text-mist">{pick(trial.summary ?? undefined, lang)}</p>
              <Link
                href={`/english-courses-for-seafarers/${trial.slug}`}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-gradient-to-br from-brass to-brass2 px-6 py-3 text-sm font-bold text-[#061523]"
              >
                <PlayCircle size={18} /> {c.startTrial}
              </Link>
            </div>
          )}

          <h2 className="mt-10 font-display text-2xl font-bold text-white">{c.planTitle}</h2>
          {/* tracks: for everyone, deck, engine, tankers, offshore, galley */}
          <nav className="mt-4 flex flex-wrap gap-2">
            {TRACKS.map((t) => (
              <a key={t.key} href={`#${t.key}`} className="rounded-full border border-white/15 px-3 py-1.5 text-sm font-semibold text-foam hover:border-brass/50">
                {pick(t.label, lang)}
              </a>
            ))}
          </nav>
          <div className="mt-6 space-y-10">
            {TRACKS.map((t) => {
              const groups = COURSE_PLAN.filter((g) => g.track === t.key);
              // A live lesson the plan does not name still shows, in its group.
              const planned = new Set(COURSE_PLAN.flatMap((g) => g.lessons.map((x) => x.slug)));
              const extra = lessons.filter((l) => l.track === t.key && !planned.has(l.slug));
              return (
                <section key={t.key} id={t.key} className="scroll-mt-24">
                  <h3 className="font-display text-xl font-bold text-white">{pick(t.label, lang)}</h3>
                  <p className="mt-0.5 text-sm text-mist">{pick(t.desc, lang)}</p>
                  <div className="mt-3 space-y-4">
                    {groups.map((g) => {
                      const ranks = groupRanks(g.track, g.audience);
                      const items = [
                        ...g.lessons.map((x) => ({ slug: x.slug, title: planTitle(x.title, lang), live: lessons.find((l) => l.slug === x.slug) })),
                        ...extra.filter((l) => l.audience === g.audience).map((l) => ({ slug: l.slug, title: pick(l.title, lang), live: l })),
                      ];
                      return (
                        <div key={`${g.track}:${g.audience}`} className="rounded-2xl border border-white/10 bg-card/60 p-4">
                          {(g.track === "deck" || g.track === "engine") && (
                            <p className="mb-2 text-sm font-semibold text-brassInk">
                              {audienceLabel(g.audience, lang)}{ranks ? <span className="font-normal text-mist"> · {ranks}</span> : null}
                            </p>
                          )}
                          <ul className="space-y-2">
                            {items.map((it) => (
                              <li key={it.slug} className="flex items-start justify-between gap-3">
                                {it.live ? (
                                  <Link href={`/english-courses-for-seafarers/${it.slug}`} className="inline-flex items-start gap-1.5 text-white hover:text-brassInk">
                                    {it.live.free ? <PlayCircle size={16} className="mt-0.5 shrink-0 text-teal" /> : <Lock size={14} className="mt-1 shrink-0 text-brassInk" />}
                                    <span>{pick(it.live.title, lang)}</span>
                                  </Link>
                                ) : (
                                  <span className="text-mist">{it.title}</span>
                                )}
                                {it.live ? (
                                  <LessonStatus slug={it.slug} label={it.live.free ? c.free : c.paid} className={it.live.free ? "text-teal" : "text-brassInk"} />
                                ) : (
                                  <span className="shrink-0 text-xs text-mist/70">{c.soon}</span>
                                )}
                              </li>
                            ))}
                          </ul>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>

          <section className="mt-12">
            <h2 className="font-display text-2xl font-bold text-white">{faq.title}</h2>
            <div className="mt-4 space-y-2">
              {faq.items.map((i) => (
                <details key={i.q} className="group rounded-2xl border border-white/10 bg-card/60 p-4">
                  <summary className="flex cursor-pointer list-none items-start justify-between gap-3 font-semibold text-white">
                    <span>{i.q}</span>
                    <ChevronDown size={18} className="mt-0.5 shrink-0 text-brassInk transition-transform group-open:rotate-180" />
                  </summary>
                  <p className="mt-2 text-sm leading-relaxed text-mist">{i.a}</p>
                </details>
              ))}
            </div>
          </section>

          <p className="mt-8 text-xs text-mist">{c.note}</p>
        </main>
        <Footer />
      </div>
    </>
  );
}
