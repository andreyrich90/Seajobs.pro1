import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { routing } from "@/i18n/routing";
import { OG_LOCALE, alternateOgLocales, hreflangAlternates, canonicalUrl, DEFAULT_OG_IMAGE } from "@/lib/seo";
import { RANKS, TOPICS } from "@/lib/testPrepTopics";
import { FULL_SIZE, SAMPLE_SIZE } from "@/lib/testPrep";
import { TEST_PREP_COPY } from "@/lib/testPrepCopy";
import type { Lang } from "@/lib/langs";
import { LANDING_COPY, TEST_LANDINGS, rankLocal } from "@/lib/testPrepLandings";
import TestPrepClient from "./TestPrepClient";
import { testPrepSales } from "@/lib/testPrepSales";
import { SUB_FROM, subPrice } from "@/lib/subscription";

// /test-prep — practice for the Marlins English test and CES-style knowledge
// tests (lib/testPrep.ts). The page itself is static: questions, answers and
// grading go through api/test-prep, so the answers are never in it. One
// language of copy is picked here and handed down.

const META: Record<string, { title: string; description: string }> = {
  en: {
    title: "Marlins test & CES practice for seafarers | SeaJobs.pro",
    description: "Free practice for the Marlins maritime English test and CES-style knowledge tests: grammar, vocabulary, SMCP, COLREG, MARPOL, stability, engines. Instant score and mistakes.",
  },
  ru: {
    title: "Тест Marlins и CES — тренажёр для моряков | SeaJobs.pro",
    description: "Бесплатная тренировка к тесту Marlins по морскому английскому и тестам CES: грамматика, лексика, SMCP, МППСС, MARPOL, остойчивость, двигатели. Оценка и ошибки сразу.",
  },
  ua: {
    title: "Тест Marlins і CES — тренажер для моряків | SeaJobs.pro",
    description: "Безкоштовне тренування до тесту Marlins з морської англійської та тестів CES: граматика, лексика, SMCP, МППЗС, MARPOL, остійність, двигуни. Оцінка та помилки одразу.",
  },
  pl: {
    title: "Test Marlins i CES — trening dla marynarzy | SeaJobs.pro",
    description: "Darmowy trening do testu Marlins z angielskiego morskiego i testów CES: gramatyka, słownictwo, SMCP, MPDM, MARPOL, stateczność, silniki. Wynik i błędy od razu.",
  },
  ro: {
    title: "Test Marlins și CES — antrenament pentru marinari | SeaJobs.pro",
    description: "Antrenament gratuit pentru testul Marlins de engleză maritimă și testele CES: gramatică, vocabular, SMCP, COLREG, MARPOL, stabilitate, motoare. Notă și greșeli imediat.",
  },
};

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const m = META[locale] ?? META.en;
  return {
    title: m.title,
    description: m.description,
    keywords: "marlins test practice, ces test questions, maritime english test, тест marlins, тест ces, тест marlins онлайн, test marlins",
    openGraph: {
      images: [DEFAULT_OG_IMAGE],
      title: m.title,
      description: m.description,
      type: "website",
      siteName: "SeaJobs.pro",
      locale: OG_LOCALE[locale],
      alternateLocale: alternateOgLocales(locale),
    },
    twitter: { card: "summary_large_image", title: m.title, description: m.description },
    alternates: { canonical: canonicalUrl("/test-prep", locale), languages: hreflangAlternates("/test-prep") },
  };
}

export default async function TestPrepPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const lang = locale as Lang;
  return (
    <TestPrepClient
      copy={TEST_PREP_COPY[lang] ?? TEST_PREP_COPY.en}
      topics={TOPICS.map((t) => ({ key: t.key, test: t.test, label: t.label[lang] ?? t.label.en }))}
      ranks={RANKS.map((r) => ({ key: r.key, dept: r.dept, label: r.label[lang] ?? r.label.en }))}
      sampleSize={SAMPLE_SIZE}
      fullSize={FULL_SIZE}
      locale={lang}
      sales={testPrepSales(lang)}
      price={subPrice(SUB_FROM, lang)}
      landings={{
        title: (LANDING_COPY[lang] ?? LANDING_COPY.en).otherRanks,
        items: TEST_LANDINGS.map((l) => ({
          href: `/test-prep/${l.slug}`,
          label: l.test === "marlins" ? "Marlins" : l.rank ? `CES · ${rankLocal(l.rank, lang)}` : "CES",
        })),
      }}
    />
  );
}
