import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { routing } from "@/i18n/routing";
import { OG_LOCALE, alternateOgLocales, hreflangAlternates, canonicalUrl, DEFAULT_OG_IMAGE } from "@/lib/seo";
import type { Lang } from "@/lib/langs";
import { COURSE_COPY } from "@/lib/courseCopy";
import { localizeLesson, pick } from "@/lib/course";
import { lessonBySlug } from "@/lib/courseData";
import LessonClient from "./LessonClient";
import LessonGate from "./LessonGate";
import { liveLessons } from "@/lib/courseData";
import { courseSales } from "@/lib/courseSales";
import { subPrice, SUB_FROM } from "@/lib/subscription";

// /english-courses-for-seafarers/<slug> — one lesson, in the reader's language. A free lesson
// (the trial) is rendered whole. A lesson that comes with the subscription is
// rendered as a teaser only (LessonGate): its content is fetched per reader from
// api/english-course, which checks the subscription — it is never in this
// cached page.

export const revalidate = 86400;

export function generateStaticParams() {
  return [];
}

const SLUG_RE = /^[a-z0-9-]{3,80}$/;

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale) || !SLUG_RE.test(slug)) return {};
  const row = await lessonBySlug(slug);
  if (!row) return {};
  const lang = locale as Lang;
  const c = COURSE_COPY[lang] ?? COURSE_COPY.en;
  const title = `${pick(row.title, lang)} — ${c.h1} | SeaJobs.pro`;
  const description = pick(row.summary ?? undefined, lang) || c.metaDesc;
  const path = `/english-courses-for-seafarers/${slug}`;
  return {
    title,
    description,
    openGraph: {
      images: [DEFAULT_OG_IMAGE],
      title,
      description,
      type: "article",
      siteName: "SeaJobs.pro",
      locale: OG_LOCALE[locale],
      alternateLocale: alternateOgLocales(locale),
    },
    twitter: { card: "summary_large_image", title, description },
    alternates: { canonical: canonicalUrl(path, locale), languages: hreflangAlternates(path) },
  };
}

export default async function LessonPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale) || !SLUG_RE.test(slug)) notFound();
  const row = await lessonBySlug(slug);
  if (!row) notFound();
  const lang = locale as Lang;
  const copy = COURSE_COPY[lang] ?? COURSE_COPY.en;
  const all = await liveLessons();
  if (row.free) {
    const pitch = { s: courseSales(lang), price: subPrice(SUB_FROM, lang), lessons: all.filter((l) => !l.free).length };
    return <LessonClient lesson={localizeLesson(row, lang)} copy={copy} locale={lang} pitch={pitch} />;
  }
  const trial = all.find((l) => l.free)?.slug ?? null;
  const c = row.content;
  return (
    <LessonGate
      teaser={{
        slug: row.slug, track: row.track, audience: row.audience,
        title: pick(row.title, lang), summary: pick(row.summary ?? undefined, lang),
        goals: c.goals[lang] ?? c.goals.en, words: c.words.map((w) => w.w),
      }}
      trialSlug={trial}
      copy={copy}
      locale={lang}
    />
  );
}
