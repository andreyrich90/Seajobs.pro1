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

// /english-course/<slug> — one lesson, in the reader's language. Only free
// lessons are served for now (the trial); paid ones will need their content
// sent through a route that checks the subscription, never in this page.

export const revalidate = 86400;

export function generateStaticParams() {
  return [];
}

const SLUG_RE = /^[a-z0-9-]{3,80}$/;

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale) || !SLUG_RE.test(slug)) return {};
  const row = await lessonBySlug(slug);
  if (!row || !row.free) return {};
  const lang = locale as Lang;
  const c = COURSE_COPY[lang] ?? COURSE_COPY.en;
  const title = `${pick(row.title, lang)} — ${c.h1} | SeaJobs.pro`;
  const description = pick(row.summary ?? undefined, lang) || c.metaDesc;
  const path = `/english-course/${slug}`;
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
  if (!row || !row.free) notFound();
  const lang = locale as Lang;
  return <LessonClient lesson={localizeLesson(row, lang)} copy={COURSE_COPY[lang] ?? COURSE_COPY.en} locale={lang} />;
}
