import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { ChevronRight, Lock } from "lucide-react";
import { routing } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import TestPrepPitch from "@/components/TestPrepPitch";
import { canonicalUrl, hreflangAlternates, OG_LOCALE, alternateOgLocales, DEFAULT_OG_IMAGE } from "@/lib/seo";
import { FULL_SIZE, SAMPLE_SIZE } from "@/lib/testPrep";
import { fillSales, testPrepSales } from "@/lib/testPrepSales";
import { SUB_FROM, subPrice } from "@/lib/subscription";
import { LANDING_COPY } from "@/lib/testPrepLandings";
import FreeTestLink from "./FreeTestLink";

// /test-prep/full — where the locked "Full test" button of the trainer leads
// a reader without a subscription (18 December 2026, the owner's wish): the
// full test comes with the subscription, and what that gives (the same pitch
// as under a free result, lib/testPrepSales.ts). The test itself stays gated
// on the server (api/test-prep refuses `full` without hasToolAccess()).
// A static segment, so it wins over /test-prep/[slug].

export const revalidate = 86400;

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const s = testPrepSales(locale);
  return {
    title: s.metaTitle,
    description: s.metaDesc,
    openGraph: {
      images: [DEFAULT_OG_IMAGE],
      title: s.metaTitle,
      description: s.metaDesc,
      type: "website",
      siteName: "SeaJobs.pro",
      locale: OG_LOCALE[locale],
      alternateLocale: alternateOgLocales(locale),
    },
    twitter: { card: "summary_large_image", title: s.metaTitle, description: s.metaDesc },
    alternates: { canonical: canonicalUrl("/test-prep/full", locale), languages: hreflangAlternates("/test-prep/full") },
  };
}

export default async function FullTestPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const s = testPrepSales(locale);
  const v = { n: FULL_SIZE, sample: SAMPLE_SIZE };
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-10">
        <nav className="flex items-center gap-1 text-xs text-mist">
          <Link href="/test-prep" className="hover:text-foam">{(LANDING_COPY[locale] ?? LANDING_COPY.en).crumbs}</Link>
          <ChevronRight size={12} />
          <span className="text-foam">{fillSales(s.pageTitle, v)}</span>
        </nav>
        <h1 className="mt-3 flex items-start gap-2 font-display text-3xl font-semibold text-white">
          <Lock size={26} className="mt-1.5 shrink-0 text-brassInk" /> {fillSales(s.pageTitle, v)}
        </h1>
        <p className="mt-3 leading-relaxed text-foam">{fillSales(s.pageLede, v)}</p>

        <div className="mt-6">
          <TestPrepPitch s={s} price={subPrice(SUB_FROM, locale)} n={FULL_SIZE} />
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-card px-5 py-4">
          <p className="flex-1 text-sm text-mist">{fillSales(s.pageFree, v)}</p>
          <FreeTestLink label={fillSales(s.pageFreeBtn, v)} />
        </div>
      </main>
      <Footer />
    </div>
  );
}
