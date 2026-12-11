import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { ArrowRight, GraduationCap } from "lucide-react";
import { routing } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import type { Lang } from "@/lib/langs";
import { PASS_PERCENT } from "@/lib/testPrepTopics";
import { SHARE_COPY, dayText, readShare, testName } from "@/lib/testPrepShare";

// /test-prep/r/<token> — a shared practice result (lib/testPrepShare.ts). The
// token is signed when the test is graded, so the score cannot be edited. Not
// indexed: these pages are for the people a link is sent to.

export const revalidate = 86400;
export function generateStaticParams() { return []; }

export async function generateMetadata({ params }: { params: Promise<{ locale: string; token: string }> }): Promise<Metadata> {
  const { locale, token } = await params;
  const r = readShare(token);
  if (!hasLocale(routing.locales, locale) || !r) return { robots: { index: false } };
  const c = SHARE_COPY[locale as Lang] ?? SHARE_COPY.en;
  const title = c.title.replace("{p}", String(r.pct)).replace("{test}", testName(r, locale as Lang));
  return {
    title,
    description: c.practice,
    robots: { index: false, follow: true },
    openGraph: { title, description: c.practice, type: "website", siteName: "SeaJobs.pro" },
    twitter: { card: "summary_large_image", title, description: c.practice },
  };
}

export default async function SharedResultPage({ params }: { params: Promise<{ locale: string; token: string }> }) {
  const { locale, token } = await params;
  const r = readShare(token);
  if (!hasLocale(routing.locales, locale) || !r) notFound();
  const lang = locale as Lang;
  const c = SHARE_COPY[lang] ?? SHARE_COPY.en;
  const name = testName(r, lang);
  const color = r.pct >= PASS_PERCENT ? "rgb(var(--c-teal))" : r.pct >= 50 ? "rgb(var(--c-brass2))" : "rgb(var(--c-coral))";
  const qs = new URLSearchParams({ test: r.test, ...(r.rank ? { rank: r.rank } : {}), from: "share" });
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="mx-auto w-full max-w-2xl flex-1 px-5 py-12 text-center">
        <GraduationCap size={36} className="mx-auto text-brassInk" />
        <p className="mt-6 font-display text-7xl font-semibold" style={{ color }}>{r.pct}%</p>
        <h1 className="mt-3 font-display text-2xl font-semibold text-white">{c.h1.replace("{p}", String(r.pct)).replace("{test}", name)}</h1>
        <p className="mt-2 text-sm text-mist">{c.date}: {dayText(r.day)}</p>
        <p className="mx-auto mt-5 max-w-md rounded-xl border border-white/10 bg-white/5 p-3 text-xs leading-relaxed text-mist">{c.practice}</p>
        <Link href={`/test-prep?${qs}`} className="mt-8 inline-flex items-center gap-2 rounded-xl bg-gradient-to-br from-brass to-brass2 px-6 py-3 text-sm font-bold text-[#061523]">
          {c.cta} <ArrowRight size={16} />
        </Link>
        <p className="mt-2 text-xs text-mist">{c.ctaNote}</p>
      </main>
      <Footer />
    </div>
  );
}
