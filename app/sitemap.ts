import { createClient } from "@supabase/supabase-js";
import { TEST_LANDINGS } from "@/lib/testPrepLandings";
import type { MetadataRoute } from "next";
import { NEWS } from "@/lib/data";
import { CONTENT_LOCALES, contentHreflangAlternates, hreflangAlternates } from "@/lib/seo";
import { routing } from "@/i18n/routing";
import { getPathname } from "@/i18n/navigation";
import { slugId } from "@/lib/slug";
import { pageAll, MAX_VACANCY_ROWS } from "@/lib/pageAll";
import { RANK_LANDING_SLUGS } from "@/lib/rankLandings";
import { VESSEL_LANDING_SLUGS } from "@/lib/vesselLandings";
import { COUNTRY_LANDING_SLUGS } from "@/lib/countryLandings";
import { FLEET_IDS } from "@/lib/cvFleets";
import { liveCombos } from "@/lib/rankVesselLandings";
import { guideAlternates, guideLocales, guideUrl } from "@/lib/guideUrls";
import { newsSlug } from "@/lib/articleSlug";

const BASE = "https://seajobs.pro";

// Resolve a localized (or plain) title field to a string for slug building.
function locTitle(field: unknown): string {
  if (!field) return "";
  if (typeof field === "string") return field;
  if (typeof field === "object") {
    const obj = field as Record<string, unknown>;
    const v = obj.en ?? obj.ru ?? obj.uk ?? Object.values(obj)[0];
    return typeof v === "string" ? v : "";
  }
  return "";
}

// Once a day. The sitemap is ~7 MB (every vacancy with its hreflang alternates
// in five languages), about 900 ISR units per write: at an hour it was the
// second-largest writer on the site (5.4K units in 12 hours). Google reads it
// a few times a day at most, and a new vacancy is found through the board and
// the landings long before the sitemap matters.
export const revalidate = 86400;

function localizedEntries(
  pathname: string,
  opts: { lastModified: Date; changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"]; priority: number; images?: string[] }
): MetadataRoute.Sitemap {
  // hreflang map is keyed by language tag ("uk" for the /ua route), so we can't
  // look up the per-locale URL by routing locale. Build each <loc> from the
  // localized pathname directly to guarantee a valid absolute URL.
  const languages = hreflangAlternates(pathname);
  return routing.locales.map((locale) => ({
    url: `${BASE}${getPathname({ locale, href: pathname })}`,
    lastModified: opts.lastModified,
    changeFrequency: opts.changeFrequency,
    priority: opts.priority,
    alternates: { languages },
    ...(opts.images?.length ? { images: opts.images } : {}),
  }));
}

// Same as localizedEntries, but only for the CONTENT_LOCALES (en/ru/ua). Used
// for single-language DB records (vacancies, companies) whose pl/ro URLs are
// duplicates of the English page — those variants canonicalize to English, so
// we don't submit them here.
function contentLocalizedEntries(
  pathname: string,
  opts: { lastModified: Date; changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"]; priority: number; images?: string[] }
): MetadataRoute.Sitemap {
  const languages = contentHreflangAlternates(pathname);
  return CONTENT_LOCALES.map((locale) => ({
    url: `${BASE}${getPathname({ locale, href: pathname })}`,
    lastModified: opts.lastModified,
    changeFrequency: opts.changeFrequency,
    priority: opts.priority,
    alternates: { languages },
    ...(opts.images?.length ? { images: opts.images } : {}),
  }));
}

// Rank and vessel landing pages now live at /jobs/rank/<slug> and
// /jobs/vessel/<slug> (dedicated pages with unique title/H1/intro).
function rankLandingEntries(now: Date): MetadataRoute.Sitemap {
  return RANK_LANDING_SLUGS.flatMap((slug) =>
    localizedEntries(`/jobs/rank/${slug}`, {
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.8,
    })
  );
}

function vesselLandingEntries(now: Date): MetadataRoute.Sitemap {
  return VESSEL_LANDING_SLUGS.flatMap((slug) =>
    localizedEntries(`/jobs/vessel/${slug}`, {
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.8,
    })
  );
}

function countryLandingEntries(now: Date): MetadataRoute.Sitemap {
  return COUNTRY_LANDING_SLUGS.flatMap((slug) =>
    localizedEntries(`/jobs/country/${slug}`, {
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.7,
    })
  );
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const staticRoutes: MetadataRoute.Sitemap = [
    ...localizedEntries("/", { lastModified: now, changeFrequency: "daily", priority: 1.0 }),
    ...localizedEntries("/jobs", { lastModified: now, changeFrequency: "hourly", priority: 0.9 }),
    ...rankLandingEntries(now),
    ...vesselLandingEntries(now),
    ...countryLandingEntries(now),
    ...localizedEntries("/forum", { lastModified: now, changeFrequency: "daily", priority: 0.7 }),
    ...localizedEntries("/news", { lastModified: now, changeFrequency: "daily", priority: 0.7 }),
    ...localizedEntries("/guides", { lastModified: now, changeFrequency: "weekly", priority: 0.7 }),
    ...localizedEntries("/handbook", { lastModified: now, changeFrequency: "weekly", priority: 0.7 }),
    ...localizedEntries("/salaries", { lastModified: now, changeFrequency: "daily", priority: 0.6 }),
    ...localizedEntries("/how-to-apply", { lastModified: now, changeFrequency: "monthly", priority: 0.6 }),
    ...localizedEntries("/subscription", { lastModified: now, changeFrequency: "monthly", priority: 0.5 }),
    ...localizedEntries("/test-prep", { lastModified: now, changeFrequency: "weekly", priority: 0.6 }),
    ...localizedEntries("/test-prep/full", { lastModified: now, changeFrequency: "monthly", priority: 0.4 }),
    ...localizedEntries("/english-courses-for-seafarers", { lastModified: now, changeFrequency: "weekly", priority: 0.6 }),
    ...localizedEntries("/english-courses-for-seafarers/trial-lesson", { lastModified: now, changeFrequency: "monthly", priority: 0.5 }),
    ...localizedEntries("/english-courses-for-seafarers/joining-the-ship", { lastModified: now, changeFrequency: "monthly", priority: 0.4 }),
    ...TEST_LANDINGS.flatMap((l) => localizedEntries(`/test-prep/${l.slug}`, { lastModified: now, changeFrequency: "weekly", priority: 0.5 })),
    ...localizedEntries("/about", { lastModified: now, changeFrequency: "monthly", priority: 0.5 }),
    ...localizedEntries("/contact", { lastModified: now, changeFrequency: "monthly", priority: 0.5 }),
    ...localizedEntries("/for-companies", { lastModified: now, changeFrequency: "monthly", priority: 0.6 }),
    // The CV builder page: the one meant to rank for "скачать анкету моряка"
    // and its neighbours, so it is crawled more often than the other statics.
    ...localizedEntries("/cv-builder", { lastModified: now, changeFrequency: "weekly", priority: 0.7 }),
    // The page that sells the CV ranks for the buying searches; the article above
    // stays for the "how is it built" ones.
    ...localizedEntries("/maritime-cv", { lastModified: now, changeFrequency: "weekly", priority: 0.8 }),
    ...FLEET_IDS.flatMap((f) => localizedEntries(`/maritime-cv/${f}`, { lastModified: now, changeFrequency: "weekly", priority: 0.7 })),
    ...localizedEntries("/terms", { lastModified: now, changeFrequency: "yearly", priority: 0.3 }),
    ...localizedEntries("/privacy", { lastModified: now, changeFrequency: "yearly", priority: 0.3 }),
  ];

  const newsRoutes: MetadataRoute.Sitemap = NEWS.flatMap((n) =>
    localizedEntries(`/news/${n.slug}`, {
      lastModified: new Date(n.date),
      changeFrequency: "monthly",
      priority: 0.6,
    })
  );

  try {
    const admin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false } }
    );

    // Every table is read a page at a time (lib/pageAll.ts). One request stops
    // at 1000 rows, and the sitemap silently lost the oldest 375 live
    // vacancies once the board passed a thousand. A table that fails to load
    // leaves its own section empty, as before, rather than the whole sitemap.
    const [vacancies, topics, companies, dbNews] = await Promise.all([
      pageAll((from, to) =>
        admin
          .from("vacancies")
          .select("id, title, rank, vessel_type, updated_at, created_at")
          .eq("is_active", true)
          .or(`joining_date.is.null,joining_date.gte.${new Date(now.getTime() - 14 * 864e5).toISOString().slice(0, 10)}`)
          .order("created_at", { ascending: false })
          .order("id")
          .range(from, to),
        MAX_VACANCY_ROWS,
      ).catch(() => []),
      pageAll((from, to) =>
        admin
          .from("forum_topics")
          .select("id, title, updated_at, created_at")
          .order("created_at", { ascending: false })
          .order("id")
          .range(from, to),
      ).catch(() => []),
      pageAll((from, to) =>
        admin
          .from("companies")
          .select("id, updated_at, logo_url")
          .order("updated_at", { ascending: false })
          .order("id")
          .range(from, to),
      ).catch(() => []),
      pageAll((from, to) =>
        admin
          .from("news_articles")
          .select("id, title, slugs, body, published_at, created_at, category, cover_url")
          .eq("is_published", true)
          .order("created_at", { ascending: false })
          .order("id")
          .range(from, to),
      ).catch(() => []),
    ]);

    const vacancyRoutes: MetadataRoute.Sitemap = (vacancies ?? []).flatMap((v) =>
      contentLocalizedEntries(`/jobs/${slugId(locTitle(v.title), v.id)}`, {
        lastModified: new Date(v.updated_at ?? v.created_at),
        changeFrequency: "weekly",
        priority: 0.8,
      })
    );

    const forumRoutes: MetadataRoute.Sitemap = (topics ?? []).flatMap((t) =>
      localizedEntries(`/forum/${slugId(locTitle(t.title), t.id)}`, {
        lastModified: new Date(t.updated_at ?? t.created_at),
        changeFrequency: "weekly",
        priority: 0.6,
      })
    );

    const companyRoutes: MetadataRoute.Sitemap = (companies ?? []).flatMap((c) =>
      contentLocalizedEntries(`/companies/${c.id}`, {
        lastModified: c.updated_at ? new Date(c.updated_at) : now,
        changeFrequency: "weekly",
        priority: 0.5,
        images: c.logo_url ? [c.logo_url] : undefined,
      })
    );

    // DB articles (created via the admin) — addressed by "<slug>-<uuid>".
    // Guides go under /guides, the handbook under /handbook, everything else
    // under /news.
    const dbNewsRoutes: MetadataRoute.Sitemap = (dbNews ?? [])
      .filter((n) => n.category !== "guide" && n.category !== "handbook")
      .flatMap((n) =>
        localizedEntries(`/news/${newsSlug(n)}`, {
          lastModified: new Date(n.published_at ?? n.created_at),
          changeFrequency: "monthly",
          priority: 0.6,
          images: n.cover_url ? [n.cover_url] : undefined,
        })
      );

    // One entry per language the guide really has, each at the URL that
    // language's page declares canonical (its own title's slug) — see
    // lib/guideUrls.ts. Untranslated pl/ro variants canonicalise to English,
    // so they are not submitted.
    // The handbook is built the same way under /handbook.
    const guideRoutes: MetadataRoute.Sitemap = (dbNews ?? [])
      .filter((n) => n.category === "guide" || n.category === "handbook")
      .flatMap((n) => {
        const base = n.category === "handbook" ? "/handbook" : "/guides";
        const languages = guideAlternates(n, n.body, base);
        return guideLocales(n.body).map((locale) => ({
          url: guideUrl(n, locale, base),
          lastModified: new Date(n.published_at ?? n.created_at),
          changeFrequency: "monthly" as const,
          priority: 0.7,
          alternates: { languages },
          ...(n.cover_url ? { images: [n.cover_url] } : {}),
        }));
      });

    // Rank × vessel pages, only while they clear the indexing bar — the same
    // rule the pages apply to their own robots tag.
    const comboRoutes: MetadataRoute.Sitemap = liveCombos(
      (vacancies ?? []).map((v) => ({ rank: v.rank, vessel_type: v.vessel_type, title: locTitle(v.title) })),
    ).flatMap((c) =>
      localizedEntries(`/jobs/rank/${c.rank.slug}/${c.vessel.slug}`, {
        lastModified: now,
        changeFrequency: "daily",
        priority: 0.7,
      })
    );

    return [...staticRoutes, ...comboRoutes, ...newsRoutes, ...vacancyRoutes, ...forumRoutes, ...companyRoutes, ...dbNewsRoutes, ...guideRoutes];
  } catch {
    return [...staticRoutes, ...newsRoutes];
  }
}
