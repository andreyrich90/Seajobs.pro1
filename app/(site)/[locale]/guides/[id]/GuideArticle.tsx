"use client";

import { Link } from "@/i18n/navigation";
import { ChevronRight, Calendar, GraduationCap, ArrowRight, BookOpen } from "lucide-react";
import type { TestLink } from "@/lib/testPrepLinks";
import type { CourseLink } from "@/lib/courseLinks";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import PopularJobLinks from "@/components/PopularJobLinks";
import { useLang } from "@/components/LangProvider";
import { GUIDE_SECTIONS, type GuideSection } from "@/lib/guidesUi";
import { renderMarkdown } from "@/lib/markdown";
import { extractId } from "@/lib/slug";
import ShareBar from "@/components/ShareBar";
import ArticleComments from "@/components/ArticleComments";

export type ResolvedGuide = {
  id: string;
  title: string;
  body: string;
  tag: string | null;
  gradient: string;
  coverUrl: string | null;
  date: string;
};

// `shareUrl` is the guide's canonical URL in the reader's language, worked out
// on the server (lib/guideUrls.ts) — the slug differs per language, so the
// client cannot rebuild it from the URL it was given. `section` picks the
// chrome and the breadcrumb: the handbook renders through this same component.
export default function GuideArticle({
  guide, shareUrl, section = "guide", testLink = null, courseLink = null,
}: { guide: ResolvedGuide; shareUrl: string; section?: GuideSection; testLink?: TestLink | null; courseLink?: CourseLink | null }) {
  const { lang } = useLang();
  const { path, ui: uiMap } = GUIDE_SECTIONS[section];
  const ui = uiMap[lang] ?? uiMap.en;

  const fmtDate = (d: string) =>
    new Date(d).toLocaleDateString(
      lang === "ua" ? "uk-UA" : lang === "pl" ? "pl-PL" : lang === "ru" ? "ru-RU" : lang === "ro" ? "ro-RO" : "en-GB",
      { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" },
    );

  return (
    <div className="min-h-screen bg-navy">
      <Header />
      <div className="mx-auto max-w-3xl px-5 py-10">
        {/* Breadcrumbs */}
        <nav className="mb-8 flex flex-wrap items-center gap-1.5 text-xs text-mist" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-brassInk">{ui.home}</Link>
          <ChevronRight size={12} />
          <Link href={path} className="hover:text-brassInk">{ui.crumb}</Link>
          <ChevronRight size={12} />
          <span className="truncate text-foam max-w-[60vw] sm:max-w-none">{guide.title}</span>
        </nav>

        {/* Cover */}
        {guide.coverUrl ? (
          <div className="mb-6 overflow-hidden rounded-2xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={guide.coverUrl} alt={guide.title} className="h-72 w-full object-cover sm:h-96" />
          </div>
        ) : (
          <div className="mb-6 h-40 overflow-hidden rounded-2xl" style={{ background: guide.gradient }} />
        )}

        {guide.tag && (
          <span className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-brass/20 bg-brass/10 px-3 py-1 text-xs font-semibold text-brassInk">
            {guide.tag}
          </span>
        )}
        <h1 className="font-display text-2xl font-semibold text-white sm:text-3xl">{guide.title}</h1>
        <p className="mt-3 flex items-center gap-1.5 text-xs text-mist">
          <Calendar size={12} /> {fmtDate(guide.date)}
        </p>

        {/* Body */}
        <article className="prose-invert mt-6 text-[15px] leading-relaxed text-foam/90">
          {renderMarkdown(guide.body)}
        </article>

        {/* An article on English or a convention leads to its practice test
            (lib/testPrepLinks.ts). */}
        {testLink && (
          <aside className="mt-8 rounded-2xl border border-brass/30 bg-brass/10 p-5">
            <p className="flex items-center gap-2 font-semibold text-white">
              <GraduationCap size={18} className="shrink-0 text-brassInk" /> {testLink.title}
            </p>
            <p className="mt-1 text-sm leading-relaxed text-mist">{testLink.body}</p>
            <Link
              href={testLink.href}
              className="mt-3 inline-flex items-center gap-2 rounded-xl bg-gradient-to-br from-brass to-brass2 px-4 py-2 text-sm font-bold text-[#061523] transition hover:-translate-y-0.5"
            >
              {testLink.btn} <ArrowRight size={15} />
            </Link>
          </aside>
        )}

        {/* An article on English leads to the course (lib/courseLinks.ts). */}
        {courseLink && (
          <aside className="mt-4 rounded-2xl border border-teal/30 bg-teal/10 p-5">
            <p className="flex items-center gap-2 font-semibold text-white">
              <BookOpen size={18} className="shrink-0 text-teal" /> {courseLink.title}
            </p>
            <p className="mt-1 text-sm leading-relaxed text-mist">{courseLink.body}</p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <Link
                href={courseLink.href}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-br from-brass to-brass2 px-4 py-2 text-sm font-bold text-[#061523] transition hover:-translate-y-0.5"
              >
                {courseLink.btn} <ArrowRight size={15} />
              </Link>
              <Link href={courseLink.allHref} className="text-sm text-brassInk underline hover:text-brass">
                {courseLink.allBtn}
              </Link>
            </div>
          </aside>
        )}

        <ShareBar url={shareUrl} title={guide.title} />

        {/* Internal links to job landing pages */}
        <PopularJobLinks variant="section" />

        {/* Guides are news_articles rows, so their comments use the same key
            the news page would: db-<uuid>. */}
        <ArticleComments commentKey={`db-${extractId(guide.id) ?? guide.id}`} />
      </div>
      <Footer />
    </div>
  );
}
