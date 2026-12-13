import { createClient } from "@supabase/supabase-js";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { OG_LOCALE, alternateOgLocales, contentCanonicalUrl, contentHreflangAlternates } from "@/lib/seo";
import { slugId, extractId } from "@/lib/slug";
import { RANK_LANDINGS, RANK_COPY, rankName } from "@/lib/rankLandings";
import { vacancyTestLink } from "@/lib/testPrepLinks";
import { getSalaryIndex } from "@/lib/salaryStatsCached";
import { buildSalaryContext, type SalaryContext, type StatVacancy } from "@/lib/salaryStats";
import type { Lang } from "@/lib/langs";
import { contactsInText, redactContacts } from "@/lib/vacancyContacts";
import VacancyDetailClient, { type VacancyDetail, type RelatedGuide } from "./client";

import { money } from "@/lib/format";
import { SUB_SELLING } from "@/lib/subscription";

// A day. A published vacancy's text almost never changes, and every refresh is
// a billed ISR write in each of five languages, for some 1,500 live pages that
// crawlers walk around the clock: at an hour they were still over half of
// October 2026's Vercel bill. What does change is handled without waiting:
//   - an edit or a deletion purges the page at once (api/revalidate-vacancy,
//     called by the company's and the admin's vacancy screens);
//   - the view counter is read live by the client, not from this page;
//   - closing a vacancy changes nothing here (the page does not read
//     is_active), and a new vacancy is a new URL, cached on first request.
//
// Some revalidate is needed all the same: with none at all, a vacancy page
// rendered once stayed in the cache until the next deployment — an edited
// vacancy kept its old text, and a deleted one kept answering 200 instead of
// the 404 the route now returns.
export const revalidate = 86400;

// Empty on purpose. A dynamic segment with no generateStaticParams is rendered
// per request and never cached, so `revalidate` above would do nothing. An
// empty list says "prerender none of them at build, cache each one the first
// time it is asked for" — which keeps the build cheap and still serves the
// second visitor from the cache.
export function generateStaticParams() {
  return [];
}


type VacancyFull = Omit<VacancyDetail, "hasAgencyEmail" | "lockedContacts"> & {
  is_imported: boolean;
  contact_email: string | null;
  contact_phone: string | null;
  country: string | null;
  region: string | null;
  city: string | null;
  postal_code: string | null;
  valid_through: string | null;
};

const BASE_URL = "https://seajobs.pro";

// Map country names (as they appear in vacancy.country or company.location) to
// ISO 3166-1 alpha-2 codes. Google's JobPosting requires a valid country code
// in addressCountry — a placeholder like "INT" makes the posting invalid.
const COUNTRY_CODES: Record<string, string> = {
  poland: "PL", polska: "PL", gdynia: "PL", gdansk: "PL", gdańsk: "PL", szczecin: "PL", "gdynia, poland": "PL",
  ukraine: "UA", україна: "UA", odessa: "UA", odesa: "UA",
  germany: "DE", netherlands: "NL", holland: "NL", spain: "ES", hiszpania: "ES",
  "united kingdom": "GB", "great britain": "GB", england: "GB", scotland: "GB", aberdeen: "GB", uk: "GB",
  cyprus: "CY", greece: "GR", norway: "NO", denmark: "DK", sweden: "SE", finland: "FI",
  croatia: "HR", italy: "IT", france: "FR", portugal: "PT", latvia: "LV", lithuania: "LT", estonia: "EE",
  singapore: "SG", malta: "MT", liberia: "LR", panama: "PA", usa: "US", "united states": "US",
};

function resolveCountry(country: string | null, location: string | null): string {
  const raw = (country ?? "").trim();
  // Already stored as a valid 2-letter ISO code.
  if (/^[A-Za-z]{2}$/.test(raw)) return raw.toUpperCase();
  const hay = `${country ?? ""} ${location ?? ""}`.toLowerCase();
  for (const [name, code] of Object.entries(COUNTRY_CODES)) {
    if (hay.includes(name)) return code;
  }
  // Last resort: the crewing agencies on the board are Poland-based.
  return "PL";
}

function getAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
}

async function fetchVacancy(param: string): Promise<VacancyFull | null> {
  // "<slug>-<uuid>" or a bare uuid both end in one; anything else was never a
  // vacancy URL, and asking Postgres about it only earns an invalid-uuid error.
  const id = extractId(param);
  if (!id) return null;
  const { data, error } = await getAdminClient()
    .from("vacancies")
    .select("id, title, rank, vessel_type, salary_from, salary_to, salary_period, currency, contract_duration, joining_date, description, views_count, created_at, is_imported, contact_email, contact_phone, apply_url, crew_preference, country, region, city, postal_code, valid_through, companies(id, name, logo_url, location, website, is_verified)")
    .eq("id", id)
    .single();
  // PGRST116 is PostgREST's "no rows": the listing really is gone, and 404 is
  // the truth. Anything else is our side failing, and a failure must not be
  // answered with "gone" — throw, end the request in a 500, and let Google come
  // back to a URL it would otherwise drop from the index.
  if (error && error.code !== "PGRST116") {
    throw new Error(`vacancy lookup failed: ${error.message}`);
  }
  return (data as VacancyFull | null);
}

// Wrapper words for the share card and the search-result snippet, kept here
// beside the only thing that uses them — the same shape as SITE_META in the
// locale layout. Romanian and Polish are included even though those locales
// consolidate onto the English canonical for indexing: a person can still be
// reading /pl/jobs/... and pressing Share.
const META_COPY: Record<string, {
  position: string; on: string; salary: string; salaryFrom: string; tagline: string;
}> = {
  en: {
    position: "position", on: "on", salary: "Salary", salaryFrom: "Salary from",
    tagline: "Apply on SeaJobs.pro — the maritime job board for seafarers.",
  },
  ru: {
    position: "вакансия", on: "на", salary: "Зарплата", salaryFrom: "Зарплата от",
    tagline: "Отклик на SeaJobs.pro — портал морских вакансий для моряков.",
  },
  ua: {
    position: "вакансія", on: "на", salary: "Зарплата", salaryFrom: "Зарплата від",
    tagline: "Відгук на SeaJobs.pro — портал морських вакансій для моряків.",
  },
  pl: {
    position: "stanowisko", on: "na", salary: "Stawka", salaryFrom: "Stawka od",
    tagline: "Aplikuj na SeaJobs.pro — portal pracy na morzu dla marynarzy.",
  },
  ro: {
    position: "post", on: "pe", salary: "Salariu", salaryFrom: "Salariu de la",
    tagline: "Aplică pe SeaJobs.pro — portalul de joburi maritime pentru marinari.",
  },
};

export async function generateMetadata(
  { params }: { params: Promise<{ id: string; locale: string }> }
): Promise<Metadata> {
  const { id, locale } = await params;
  const vacancy = await fetchVacancy(id);
  if (!vacancy) return { title: "Vacancy not found — SeaJobs.pro" };

  const company = vacancy.companies;
  // This is the text a social network shows in the share card — it reads the
  // metadata, not the page — so it has to follow the locale in the URL.
  // Sharing /ru/jobs/... used to produce an English card.
  //
  // Only the wrapper words are translated. The vacancy's own data (title, rank,
  // vessel type, company, location) is stored in English and stays as it is.
  const m = META_COPY[locale] ?? META_COPY.en;
  const rankPart = vacancy.rank ? `${vacancy.rank} ` : "";
  const vesselPart = vacancy.vessel_type ? ` ${m.on} ${vacancy.vessel_type}` : "";
  const locationPart = company?.location ? ` · ${company.location}` : "";
  const salaryPart =
    vacancy.salary_from && vacancy.salary_to
      ? ` ${m.salary}: ${money(vacancy.salary_from)}–${money(vacancy.salary_to)} ${vacancy.currency}.`
      : vacancy.salary_from
      ? ` ${m.salaryFrom} ${money(vacancy.salary_from)} ${vacancy.currency}.`
      : "";

  const title = `${vacancy.title}${company?.name ? ` — ${company.name}` : ""} | SeaJobs.pro`;
  const description = `${rankPart}${m.position}${vesselPart}${locationPart}.${salaryPart} ${m.tagline}`;
  const path = `/jobs/${slugId(vacancy.title, vacancy.id)}`;
  // Vacancy text is English-only, so pl/ro are duplicates → consolidate them
  // onto the English canonical and keep the hreflang cluster to en/ru/ua.
  const languages = contentHreflangAlternates(path);
  const canonical = contentCanonicalUrl(path, locale);

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      siteName: "SeaJobs.pro",
      url: canonical,
      locale: OG_LOCALE[locale],
      alternateLocale: alternateOgLocales(locale),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
    alternates: {
      canonical,
      languages,
    },
  };
}

// Guide tags worth surfacing next to a vacancy, most specific first. The rank
// and vessel decide which specialised guides come before the evergreen ones, so
// an engine job on an offshore vessel leads with Engine + Offshore rather than
// the generic salary explainer.
function guideTagPriority(rank: string | null, vesselType: string | null, title: string): string[] {
  const s = `${rank ?? ""} ${vesselType ?? ""} ${title}`.toLowerCase();
  const tags: string[] = [];
  if (/engineer|motorman|fitter|oiler|wiper|eto|electr/.test(s)) tags.push("Engine");
  if (/offshore|ahts|psv|osv|dp\b|rig|drill|supply/.test(s)) tags.push("Offshore");
  if (/cruise|passenger|ferry|ro-pax/.test(s)) tags.push("Cruise");
  if (/cadet|trainee/.test(s)) tags.push("Career");
  if (/tanker|lng|lpg|gas|chemical|oil/.test(s)) tags.push("Fleets");
  // Evergreen fallbacks — relevant to every posting.
  tags.push("Salaries", "Contracts", "CV", "Documents", "Safety", "Health");
  return tags;
}

async function fetchRelatedGuides(
  rank: string | null,
  vesselType: string | null,
  title: string,
): Promise<RelatedGuide[]> {
  const { data } = await getAdminClient()
    .from("news_articles")
    .select("id, title, slugs, tag, cover_url, cover_gradient")
    .eq("category", "guide")
    .eq("is_published", true)
    .limit(60);
  if (!data?.length) return [];

  const priority = guideTagPriority(rank, vesselType, title);
  const rankOf = (tag: string | null) => {
    const i = priority.indexOf(tag ?? "");
    return i === -1 ? priority.length : i;
  };
  return [...data]
    .sort((a, b) => rankOf(a.tag) - rankOf(b.tag))
    .slice(0, 3)
    .map((g) => ({
      id: g.id,
      title: (g.title ?? {}) as Record<string, string>,
      slugs: (g.slugs ?? null) as Record<string, string> | null,
      tag: g.tag,
      coverUrl: g.cover_url ?? null,
      coverGradient: g.cover_gradient ?? null,
    }));
}

export default async function VacancyPage(
  { params }: { params: Promise<{ id: string; locale: string }> }
) {
  const { id, locale } = await params;
  const vacancy = await fetchVacancy(id);
  // A deleted listing answers 404, not a redirect to the board. These URLs are
  // in the sitemap while they live, so when one goes Google refetches it: a
  // redirect told it "this moved to /jobs", which is false and which Search
  // Console reports as "page with redirect" against every expired vacancy. The
  // 404 page itself says the vacancy was filled or removed and links to the
  // board, so a visitor from an old Telegram post still lands somewhere useful.
  if (!vacancy) notFound();

  const company = vacancy.companies;
  // The page is cached and the same for every visitor, so it may say whether
  // the agency left contacts but never what they are: those go to a complete
  // profile through api/vacancy-contact (lib/profileGate.ts). The ones written
  // into the text are blanked here, for the page and the JSON-LD alike. (The
  // agency's own post, `source_url`, is not even selected: contacts and all.)
  const description = redactContacts(vacancy.description);
  const inText = contactsInText(vacancy.description);
  const { contact_email, contact_phone, ...rest } = vacancy;
  const clientVacancy: VacancyDetail = {
    ...rest,
    description,
    hasAgencyEmail: !!contact_email?.trim(),
    lockedContacts: {
      email: !!contact_email?.trim() || inText.emails.length > 0,
      phone: !!contact_phone?.trim() || inText.phones.length > 0,
    },
  };

  // Our own analysis layered on top of the listing: where this offer sits in
  // the portal-wide range for its rank × fleet, what the rank actually does,
  // and the guides worth reading before applying. Imported postings otherwise
  // carry nothing but the agency's own text.
  const [salaryIndex, relatedGuides] = await Promise.all([
    getSalaryIndex(),
    fetchRelatedGuides(vacancy.rank, vacancy.vessel_type, vacancy.title),
  ]);
  const salaryContext: SalaryContext | null = buildSalaryContext(salaryIndex, {
    rank: vacancy.rank,
    vessel_type: vacancy.vessel_type,
    title: vacancy.title,
    salary_from: vacancy.salary_from,
    salary_to: vacancy.salary_to,
    salary_period: vacancy.salary_period,
    currency: vacancy.currency,
  } as StatVacancy);

  // One-sentence role description, already written per locale in rankLandings.
  // (Named `rankInfo` — `rankLanding` is taken further down by the breadcrumbs.)
  const rankInfo = RANK_LANDINGS.find((r) => r.rank === vacancy.rank) ?? null;
  const rankBlurb = rankInfo?.blurb?.[locale as Lang] ?? rankInfo?.blurb?.en ?? null;

  const jsonLd: Record<string, unknown> = {
    "@context": "https://schema.org/",
    "@type": "JobPosting",
    "identifier": {
      "@type": "PropertyValue",
      "name": "SeaJobs.pro",
      "value": vacancy.id,
    },
    "title": vacancy.title,
    "description": description
      ?? `${vacancy.rank ?? "Seafarer"} position${vacancy.vessel_type ? ` on ${vacancy.vessel_type}` : ""}. Apply on SeaJobs.pro — maritime job board for seafarers.`,
    "datePosted": vacancy.created_at,
    // Prefer the company-set deadline; otherwise default to 60 days after posting.
    "validThrough": (() => {
      if (vacancy.valid_through) return new Date(vacancy.valid_through).toISOString();
      const expiry = new Date(vacancy.created_at);
      expiry.setDate(expiry.getDate() + 60);
      return expiry.toISOString();
    })(),
    "employmentType": "CONTRACTOR",
    "industry": "Maritime / Shipping",
    ...(vacancy.rank ? { "occupationalCategory": vacancy.rank } : {}),
    "hiringOrganization": {
      "@type": "Organization",
      "name": company?.name ?? "SeaJobs.pro",
      "sameAs": company?.website ?? BASE_URL,
      // The employer's own logo, and only that — this is the image Google puts
      // next to the posting, so our card in its place would be a lie about who
      // is hiring. Companies without one simply have no logo field.
      ...(company?.logo_url ? { "logo": company.logo_url } : {}),
    },
    "jobLocation": {
      "@type": "Place",
      "address": {
        "@type": "PostalAddress",
        "addressLocality": vacancy.city ?? company?.location ?? "At sea",
        ...(vacancy.region ? { "addressRegion": vacancy.region } : {}),
        ...(vacancy.postal_code ? { "postalCode": vacancy.postal_code } : {}),
        // addressCountry must be a valid ISO 3166-1 alpha-2 code for Google.
        "addressCountry": resolveCountry(vacancy.country, company?.location ?? null),
      },
    },
    // Applying on the site needs a subscription once one is on sale, which is
    // not what Google means by direct apply — so the claim goes with it.
    // A vacancy whose agency takes applications only on its own site is not
    // applied to here at all.
    "directApply": !SUB_SELLING && !(vacancy.apply_url && !contact_email?.trim()),
    "url": `${BASE_URL}/jobs/${slugId(vacancy.title, vacancy.id)}`,
    // NOT the per-vacancy social card, however much it looks like the right
    // answer. Under a dynamic segment Next serves that image only at the hashed
    // path it writes into <head> (…/opengraph-image-1cudn2?<token>); the hash is
    // a build artefact with no API to read it, so the bare …/opengraph-image
    // this used to point at answered 404 on every vacancy — and Googlebot
    // fetches exactly this URL for Google Jobs. The root card has no hash
    // because it sits on a static route, which is what makes it safe here.
    "image": `${BASE_URL}/opengraph-image`,
  };

  // Always emit baseSalary — Google flags "missing field baseSalary" otherwise.
  // Google wants either a single `value` or a complete `minValue`+`maxValue`
  // pair. Providing only one bound triggers a "missing maxValue" warning, so
  // when just one number is set we emit it as a single `value`. When no salary
  // is given at all (common for scraped/imported vacancies), we fall back to a
  // nominal 1 USD placeholder so the structured data stays valid — the visible
  // card shows no salary, so no "$1" is displayed to seafarers.
  {
    const hasRange = vacancy.salary_from && vacancy.salary_to;
    const single = vacancy.salary_from ?? vacancy.salary_to;
    const hasAny = vacancy.salary_from || vacancy.salary_to;
    jsonLd["baseSalary"] = {
      "@type": "MonetaryAmount",
      "currency": hasAny ? vacancy.currency : "USD",
      "value": {
        "@type": "QuantitativeValue",
        ...(hasRange
          ? { "minValue": vacancy.salary_from, "maxValue": vacancy.salary_to }
          : hasAny
          ? { "value": single }
          : { "minValue": 1, "maxValue": 1 }),
        "unitText": vacancy.salary_period === "day" ? "DAY" : "MONTH",
      },
    };
  }

  // Breadcrumb: Home › Vacancies › [rank landing, if any] › this vacancy.
  const lang = locale as Lang;
  const copy = RANK_COPY[lang] ?? RANK_COPY.en;
  const path = `/jobs/${slugId(vacancy.title, vacancy.id)}`;
  const rankLanding = vacancy.rank ? RANK_LANDINGS.find((r) => r.rank === vacancy.rank) : undefined;
  const crumbItems = [
    { name: copy.home, url: `${BASE_URL}${locale === "en" ? "" : `/${locale}`}/` },
    { name: copy.jobsCrumb, url: `${BASE_URL}${locale === "en" ? "" : `/${locale}`}/jobs` },
    ...(rankLanding
      ? [{ name: rankName(rankLanding, lang), url: `${BASE_URL}${locale === "en" ? "" : `/${locale}`}/jobs/rank/${rankLanding.slug}` }]
      : []),
    { name: vacancy.title, url: `${BASE_URL}${locale === "en" ? "" : `/${locale}`}${path}` },
  ];
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbItems.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.name,
      item: c.url,
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />
      <VacancyDetailClient
        vacancy={clientVacancy}
        salaryContext={salaryContext}
        rankBlurb={rankBlurb}
        rankSlug={rankInfo?.slug ?? null}
        relatedGuides={relatedGuides}
        testLink={vacancyTestLink(vacancy.rank, vacancy.title, locale)}
      />
    </>
  );
}
