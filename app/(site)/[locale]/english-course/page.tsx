import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { BookOpen, Headphones, ListChecks, PlayCircle, Volume2, Lock, Clock } from "lucide-react";
import { routing } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { OG_LOCALE, alternateOgLocales, hreflangAlternates, canonicalUrl, DEFAULT_OG_IMAGE } from "@/lib/seo";
import type { Lang } from "@/lib/langs";
import { COURSE_COPY } from "@/lib/courseCopy";
import { COURSE_MODULES, pick } from "@/lib/course";
import { liveLessons } from "@/lib/courseData";

// /english-course — the maritime English course: what a lesson holds, the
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
    keywords: "maritime english course, marlins preparation, english for seafarers, морской английский курс, подготовка к marlins, морська англійська",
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
    alternates: { canonical: canonicalUrl("/english-course", locale), languages: hreflangAlternates("/english-course") },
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
    url: canonicalUrl("/english-course", locale),
    provider: { "@type": "Organization", name: "SeaJobs.pro", sameAs: "https://seajobs.pro" },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="flex min-h-screen flex-col">
        <Header />
        <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-5">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brass/40 bg-brass/10 px-3 py-1 text-xs font-semibold text-brassInk">
            <PlayCircle size={14} /> {c.trialBadge}
          </span>
          <h1 className="mt-3 font-display text-3xl font-bold text-white sm:text-4xl">{c.h1}</h1>
          <p className="mt-3 max-w-2xl text-mist">{c.lede}</p>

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

          {trial && (
            <div className="mt-8 rounded-2xl border border-brass/40 bg-gradient-to-br from-brass/15 to-transparent p-5 sm:p-6">
              <p className="text-xs font-semibold uppercase tracking-wide text-brassInk">
                {c.module} {trial.module} · {c.free} · <Clock size={12} className="inline" /> {c.minutes}
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-white">{pick(trial.title, lang)}</h2>
              <p className="mt-2 text-mist">{pick(trial.summary ?? undefined, lang)}</p>
              <Link
                href={`/english-course/${trial.slug}`}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-gradient-to-br from-brass to-brass2 px-6 py-3 text-sm font-bold text-[#061523]"
              >
                <PlayCircle size={18} /> {c.startTrial}
              </Link>
            </div>
          )}

          <h2 className="mt-10 font-display text-2xl font-bold text-white">{c.planTitle}</h2>
          <ol className="mt-4 space-y-2">
            {COURSE_MODULES.map((m) => {
              const own = lessons.filter((l) => l.module === m.n);
              return (
                <li key={m.n} className="rounded-xl border border-white/10 bg-card/60 px-4 py-3">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-white">
                      <span className="mr-2 text-sm text-mist">{c.module} {m.n}</span>
                      <span className="font-semibold">{pick(m.title, lang)}</span>
                    </p>
                    {!own.length && <span className="flex shrink-0 items-center gap-1 text-xs text-mist"><Lock size={12} /> {c.soon}</span>}
                  </div>
                  {own.length > 0 && (
                    <ul className="mt-2 space-y-1">
                      {own.map((l) => (
                        <li key={l.slug}>
                          <Link href={`/english-course/${l.slug}`} className="inline-flex items-center gap-1 text-sm text-brassInk hover:underline">
                            {!l.free && <Lock size={12} />}
                            {c.lesson} {l.position}. {pick(l.title, lang)} · {l.free ? c.free : c.paid}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ol>

          <p className="mt-8 text-xs text-mist">{c.note}</p>
        </main>
        <Footer />
      </div>
    </>
  );
}
