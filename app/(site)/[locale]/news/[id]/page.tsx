import { createClient } from "@supabase/supabase-js";
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { NEWS } from "@/lib/data";
import { OG_LOCALE, alternateOgLocales, hreflangAlternates, canonicalUrl } from "@/lib/seo";
import { articleIdFromParam } from "@/lib/articleLookup";
import { newsSlug } from "@/lib/articleSlug";
import ArticleClient from "./ArticleClient";

// An hour (it was ten minutes), and the same fix as the vacancy page: without
// it an article rendered once was cached until the next deployment.
export const revalidate = 3600;

export const dynamicParams = true;

export async function generateStaticParams() {
  return NEWS.map((n) => ({ id: n.slug }));
}

function loc(field: unknown, lang = "en"): string {
  if (!field) return "";
  if (typeof field === "string") return field;
  if (typeof field === "object") {
    const obj = field as Record<string, unknown>;
    // Legacy rows may store Ukrainian text under the old "ua" key.
    const ukFallback = lang === "ua" ? obj.uk : undefined;
    return loc(obj[lang] ?? ukFallback ?? obj.en ?? obj.ru ?? Object.values(obj)[0], lang);
  }
  return "";
}

function excerpt(text: string, max = 160): string {
  const clean = text
    .replace(/^#+ .*/gm, "")
    .replace(/\*\*/g, "")
    .replace(/\n+/g, " ")
    .trim();
  return clean.length > max ? clean.slice(0, max - 1).trimEnd() + "…" : clean;
}

export async function generateMetadata(
  { params }: { params: Promise<{ id: string; locale: string }> }
): Promise<Metadata> {
  const { id, locale } = await params;
  // Static news (lib/data) are addressed by their own slug; DB articles by the
  // slug of their English title (article_slugs), or an old "<slug>-<uuid>".
  const staticItem = NEWS.find((n) => n.slug === id);
  let uuid: string | null = null;
  let slug = "";
  if (!staticItem) {
    try { uuid = await articleIdFromParam(anonDb(), id); } catch { uuid = null; }
  }

  let titleLoc = "";
  let titleEn = "";
  let bodyLoc = "";
  let bodyEn = "";
  let date = "";
  let cover = "";

  if (staticItem) {
    titleLoc = loc(staticItem.title, locale);
    titleEn = loc(staticItem.title, "en");
    bodyLoc = loc(staticItem.body, locale);
    bodyEn = loc(staticItem.body, "en");
    date = staticItem.date;
    cover = staticItem.coverUrl ?? "";
  } else if (uuid) {
    // DB articles are addressed by UUID
    try {
      const { data } = await anonDb()
        .from("news_articles")
        .select("id, title, slugs, body, published_at, created_at, cover_url")
        .eq("id", uuid)
        .single();
      if (data) {
        slug = newsSlug(data);
        titleLoc = loc(data.title, locale);
        titleEn = loc(data.title, "en");
        bodyLoc = loc(data.body, locale);
        bodyEn = loc(data.body, "en");
        date = data.published_at ?? data.created_at ?? "";
        cover = data.cover_url ?? "";
      }
    } catch {
      /* fall through to default */
    }
  }

  if (!titleLoc && !titleEn) {
    return {
      title: "Maritime News for Seafarers | SeaJobs.pro",
      description:
        "Latest maritime industry news, regulations and crewing updates. / Свежие морские новости, регуляции и обновления для моряков.",
    };
  }

  const title = `${titleLoc || titleEn} | SeaJobs.pro`;
  const description = excerpt(bodyLoc || bodyEn, 160);
  // One canonical per article in every language: the English title's slug.
  const path = slug ? `/news/${slug}` : `/news/${id}`;
  const languages = hreflangAlternates(path);

  return {
    title,
    description,
    keywords: [titleLoc, titleEn, "maritime news", "морские новости", "seafarer news", "новости для моряков"]
      .filter(Boolean)
      .join(", "),
    openGraph: {
      title,
      description,
      type: "article",
      siteName: "SeaJobs.pro",
      url: canonicalUrl(path, locale),
      locale: OG_LOCALE[locale],
      alternateLocale: alternateOgLocales(locale),
      ...(date ? { publishedTime: new Date(date).toISOString() } : {}),
      // og:image comes from the file-based opengraph-image.tsx (generated card).
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
    alternates: {
      canonical: canonicalUrl(path, locale),
      languages,
    },
  };
}

function anonDb() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
}

type InitialArticle = {
  id: string;
  title: string;
  /** The current URL segment: the static slug, or the DB article's newsSlug(). */
  slug: string;
  /** The DB article's uuid (comments are keyed by it); null for static news. */
  uuid: string | null;
  body: string;
  tag: string;
  gradient: string;
  coverUrl: string | null;
  date: string;
} | null;

async function resolveArticle(id: string, locale: string): Promise<InitialArticle> {
  const found = NEWS.find((n) => n.slug === id || `static-${n.id}` === id || String(n.id) === id);
  if (found) {
    return {
      id,
      title: loc(found.title, locale),
      slug: found.slug,
      uuid: null,
      body: loc(found.body, locale),
      tag: found.tag,
      gradient: found.gradient,
      coverUrl: found.coverUrl ?? null,
      date: found.date,
    };
  }
  const uuid = await articleIdFromParam(anonDb(), id);
  if (uuid) {
    const { data, error } = await anonDb().from("news_articles").select("*").eq("id", uuid).single();
    // PGRST116 is "no rows" — the article is gone and the page must 404.
    // Any other error is ours; it must not be reported as a missing article.
    if (error && error.code !== "PGRST116") {
      throw new Error(`news lookup failed: ${error.message}`);
    }
    if (data) {
      const slug = newsSlug(data);
      return {
        id: slug,
        title: loc(data.title, locale),
        slug,
        uuid: data.id,
        body: loc(data.body, locale),
        tag: data.tag ?? "News",
        gradient: data.cover_gradient ?? "linear-gradient(135deg,#0c4a6e,#155e75)",
        coverUrl: data.cover_url ?? null,
        date: data.published_at ?? data.created_at,
      };
    }
  }
  return null;
}

const BASE_URL = "https://seajobs.pro";

export default async function NewsArticlePage({ params }: { params: Promise<{ id: string; locale: string }> }) {
  const { id, locale } = await params;
  const initialArticle = await resolveArticle(id, locale);
  // An article that cannot be resolved answers 404 rather than rendering an
  // empty shell with a 200. A soft 404 is worse than a hard one: Google keeps
  // recrawling the URL, and may treat the empty page as a duplicate of another.
  if (!initialArticle) notFound();

  const prefix = locale === "en" ? "" : `/${locale}`;
  // An old URL (with the uuid, or a slug from before a title edit) has moved
  // for good: 308 to the current one, so Google carries it over.
  if (initialArticle.slug !== id) permanentRedirect(`${prefix}/news/${initialArticle.slug}`);
  const canonicalPath = `/news/${initialArticle.slug}`;

  const publishedDate = initialArticle.date ? new Date(initialArticle.date) : null;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    "headline": initialArticle.title,
    "description": excerpt(initialArticle.body, 200),
    ...(publishedDate ? { "datePublished": publishedDate.toISOString(), "dateModified": publishedDate.toISOString() } : {}),
    ...(initialArticle.coverUrl ? { "image": [initialArticle.coverUrl] } : {}),
    "author": { "@type": "Organization", "name": "SeaJobs.pro", "url": BASE_URL },
    "publisher": {
      "@type": "Organization",
      "name": "SeaJobs.pro",
      "logo": { "@type": "ImageObject", "url": `${BASE_URL}/logo-oauth.png`, "width": 120, "height": 120 },
    },
    "mainEntityOfPage": { "@type": "WebPage", "@id": canonicalUrl(canonicalPath, locale) },
  };

  const NEWS_CRUMB: Record<string, { home: string; news: string }> = {
    en: { home: "Home", news: "News" },
    ru: { home: "Главная", news: "Новости" },
    ua: { home: "Головна", news: "Новини" },
    pl: { home: "Strona główna", news: "Aktualności" },
    ro: { home: "Acasă", news: "Știri" },
  };
  const nc = NEWS_CRUMB[locale] ?? NEWS_CRUMB.en;
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: nc.home, item: `${BASE_URL}${prefix}/` },
      { "@type": "ListItem", position: 2, name: nc.news, item: `${BASE_URL}${prefix}/news` },
      { "@type": "ListItem", position: 3, name: initialArticle.title, item: canonicalUrl(canonicalPath, locale) },
    ],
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
      <ArticleClient id={initialArticle.slug} uuid={initialArticle.uuid} initialArticle={initialArticle} />
    </>
  );
}

