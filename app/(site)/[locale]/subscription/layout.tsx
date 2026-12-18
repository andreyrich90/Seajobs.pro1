import { hasLocale } from "next-intl";
import type { Metadata } from "next";
import { routing } from "@/i18n/routing";
import { OG_LOCALE, alternateOgLocales, hreflangAlternates, canonicalUrl, DEFAULT_OG_IMAGE } from "@/lib/seo";

// The public plans page (page.tsx). Prices are not written here: they move
// with lib/subscription.ts, and a stale figure in a search snippet is worse
// than none.
const SITE_META: Record<string, { title: string; description: string }> = {
  en: {
    title: "SeaJobs subscription — plans and prices | SeaJobs.pro",
    description:
      `What the SeaJobs subscription opens: crewing contacts, applying to every vacancy and your CV in PDF and Word. Plans for 1, 3 and 12 months; without one, a vacancy and a company's contacts a week are free. We never charge for a job.`,
  },
  ru: {
    title: "Подписка SeaJobs — тарифы и цены | SeaJobs.pro",
    description:
      `Что открывает подписка SeaJobs: контакты крюингов, отклики на все вакансии и CV в PDF и Word. Тарифы на 1, 3 и 12 месяцев; без подписки бесплатно одна вакансия и контакты одной компании в неделю. Мы никогда не берём денег за работу.`,
  },
  ua: {
    title: "Підписка SeaJobs — тарифи та ціни | SeaJobs.pro",
    description:
      `Що відкриває підписка SeaJobs: контакти крюїнгів, відгуки на всі вакансії та CV у PDF і Word. Тарифи на 1, 3 і 12 місяців; без підписки безкоштовно одна вакансія й контакти однієї компанії на тиждень. Ми ніколи не беремо грошей за роботу.`,
  },
  pl: {
    title: "Subskrypcja SeaJobs — plany i ceny | SeaJobs.pro",
    description:
      `Co daje subskrypcja SeaJobs: kontakty do crewingów, aplikowanie na każdą ofertę i CV w PDF i Word. Plany na 1, 3 i 12 miesięcy; bez niej za darmo jedna oferta i kontakty jednej firmy tygodniowo. Nigdy nie pobieramy opłat za pracę.`,
  },
  ro: {
    title: "Abonament SeaJobs — planuri și prețuri | SeaJobs.pro",
    description:
      `Ce deschide abonamentul SeaJobs: contactele agențiilor, aplicarea la orice post și CV-ul în PDF și Word. Planuri pe 1, 3 și 12 luni; fără abonament, gratuit un post și contactele unei companii pe săptămână. Nu luăm niciodată bani pentru un loc de muncă.`,
  },
};

const KEYWORDS =
  "seajobs subscription, seafarer job board subscription, crewing contacts, maritime cv word, " +
  "подписка seajobs, контакты крюингов, підписка seajobs, subskrypcja seajobs, abonament seajobs";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};

  const meta = SITE_META[locale] ?? SITE_META.en;

  return {
    title: meta.title,
    description: meta.description,
    keywords: KEYWORDS,
    openGraph: {
      images: [DEFAULT_OG_IMAGE],
      title: meta.title,
      description: meta.description,
      type: "website",
      siteName: "SeaJobs.pro",
      locale: OG_LOCALE[locale],
      alternateLocale: alternateOgLocales(locale),
    },
    twitter: {
      card: "summary_large_image",
      title: meta.title,
      description: meta.description,
    },
    alternates: {
      canonical: canonicalUrl("/subscription", locale),
      languages: hreflangAlternates("/subscription"),
    },
  };
}

export default function SubscriptionLayout({ children }: { children: React.ReactNode }) {
  return children;
}
