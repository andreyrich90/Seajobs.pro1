import { notFound, permanentRedirect } from "next/navigation";
import type { Metadata } from "next";
import { createClient } from "@supabase/supabase-js";
import { extractId } from "@/lib/slug";
import { OG_LOCALE, alternateOgLocales, DEFAULT_OG_IMAGE } from "@/lib/seo";
import { articleSlug, guideAlternates, guideCanonical, type ArticleRef } from "@/lib/guideUrls";
import { testLinkFor } from "@/lib/testPrepLinks";
import { courseLinkFor } from "@/lib/courseLinks";
import { GUIDE_SECTIONS, type GuideSection } from "@/lib/guidesUi";
import type { Lang } from "@/lib/langs";
import GuideArticle, { type ResolvedGuide } from "./GuideArticle";

// One article page for both /guides/[id] and /handbook/[id]. They read the
// same table and differ only in `category`, the base path and the chrome, so
// the route files hold just their segment config and call into here.

const BASE_URL = "https://seajobs.pro";

function loc(field: unknown, locale: string): string {
  if (!field) return "";
  if (typeof field === "string") return field;
  const obj = field as Record<string, string>;
  const uk = locale === "ua" ? obj.uk : undefined;
  return obj[locale] || uk || obj.en || obj.ru || Object.values(obj)[0] || "";
}

function excerpt(text: string, max = 160): string {
  const clean = text
    .replace(/^#{1,6}\s.*$/gm, "")
    .replace(/^(::|!!|\?\?|=>)\s?/gm, "")
    .replace(/[#*_>`]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return clean.length > max ? clean.slice(0, max - 1).trimEnd() + "…" : clean;
}

// The raw multilingual title and body stay on the server: they are needed to
// build every language's URL, and the client component only needs one.
type ServerGuide = ResolvedGuide & {
  rawTitle: Record<string, string> | string;
  rawBody: Record<string, string> | string;
  ref: ArticleRef;
  /** The current slug for this language, when the URL asked for another one. */
  moved: string | null;
};

// The URL is the title alone (/guides/<slug>); the older "<slug>-<uuid>" form,
// a bare uuid and any slug the article had before a title edit still find it,
// and the page then redirects to the current slug. Slugs live in
// article_slugs (one row per slug ever given, read by anyone for published
// articles) — see supabase/migrations/20261213050000_article_slugs.sql.
async function resolveGuide(id: string, locale: string, section: GuideSection): Promise<ServerGuide | null> {
  let param: string;
  try { param = decodeURIComponent(id).toLowerCase(); } catch { return null; }
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
  let uuid = extractId(param);
  if (!uuid) {
    const { data: hit, error: slugErr } = await supabase
      .from("article_slugs").select("article_id").eq("slug", param).maybeSingle();
    if (slugErr) throw new Error(`guide slug lookup failed: ${slugErr.message}`);
    uuid = hit?.article_id ?? null;
  }
  if (!uuid) return null;
  const { data, error } = await supabase.from("news_articles").select("*").eq("id", uuid).single();
  // PGRST116 is "no rows" — genuinely gone, and null here becomes a 404. Every
  // other failure used to be swallowed into that same null, which would now
  // tell Google a live guide had vanished; let it throw instead.
  if (error && error.code !== "PGRST116") {
    throw new Error(`guide lookup failed: ${error.message}`);
  }
  // A guide's id under /handbook (or the reverse) is not that page: 404.
  if (!data || data.category !== section || !data.is_published) return null;
  const ref: ArticleRef = { id: data.id, title: data.title, slugs: data.slugs ?? null };
  const current = articleSlug(ref, locale);
  return {
    // The uuid, not the slug: the comment thread is keyed by it (db-<uuid>).
    id: data.id,
    ref,
    moved: current !== param ? current : null,
    rawTitle: data.title,
    rawBody: data.body,
    title: loc(data.title, locale),
    body: loc(data.body, locale),
    tag: data.tag ?? null,
    gradient: data.cover_gradient ?? "linear-gradient(135deg,#0c4a6e,#155e75)",
    coverUrl: data.cover_url ?? null,
    date: data.published_at ?? data.created_at,
  };
}

export async function guideMetadata(id: string, locale: string, section: GuideSection): Promise<Metadata> {
  const guide = await resolveGuide(id, locale, section);
  if (!guide) return { title: "Guide not found — SeaJobs.pro" };
  const base = GUIDE_SECTIONS[section].path;
  const title = `${guide.title} | SeaJobs.pro`;
  const description = excerpt(guide.body, 160);
  // Every language's URL from its own title, the same way the sitemap and the
  // other language versions build it — see lib/guideUrls.ts. A language the
  // guide has no text in canonicalises to English and is left out of hreflang.
  const canonical = guideCanonical(guide.ref, guide.rawBody, locale, base);
  return {
    title,
    description,
    openGraph: {
      title, description, type: "article", siteName: "SeaJobs.pro", url: canonical,
      locale: OG_LOCALE[locale], alternateLocale: alternateOgLocales(locale),
      images: guide.coverUrl ? [guide.coverUrl] : [DEFAULT_OG_IMAGE],
    },
    twitter: { card: "summary_large_image", title, description },
    alternates: { canonical, languages: guideAlternates(guide.ref, guide.rawBody, base) },
  };
}

export async function GuidePageView({ id, locale, section }: { id: string; locale: string; section: GuideSection }) {
  const guide = await resolveGuide(id, locale, section);
  // 404, not a redirect to the index: a guide that is gone has not moved to
  // /guides, and telling Google it did is what fills the "page with redirect"
  // report. Same reasoning as the vacancy page.
  if (!guide) notFound();

  const { path: base, ui: uiMap } = GUIDE_SECTIONS[section];
  const prefix = locale === "en" ? "" : `/${locale}`;
  // An old URL (with the uuid, or a slug from before a title edit) has moved
  // for good: 308 to the current one, so Google carries it over.
  if (guide.moved) permanentRedirect(`${prefix}${base}/${guide.moved}`);

  const { rawTitle: _t, rawBody: _b, ref: _r, moved: _m, ...clientGuide } = guide;
  void _t; void _b; void _r; void _m;
  const ui = uiMap[locale as Lang] ?? uiMap.en;
  const published = guide.date ? new Date(guide.date).toISOString() : undefined;
  const gCanonical = guideCanonical(guide.ref, guide.rawBody, locale, base);

  const articleLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: guide.title,
    description: excerpt(guide.body, 200),
    ...(published ? { datePublished: published, dateModified: published } : {}),
    ...(guide.coverUrl ? { image: [guide.coverUrl] } : {}),
    author: { "@type": "Organization", name: "SeaJobs.pro", url: BASE_URL },
    publisher: {
      "@type": "Organization",
      name: "SeaJobs.pro",
      logo: { "@type": "ImageObject", url: `${BASE_URL}/logo-oauth.png`, width: 120, height: 120 },
    },
    mainEntityOfPage: { "@type": "WebPage", "@id": gCanonical },
  };
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: ui.home, item: `${BASE_URL}${prefix}/` },
      { "@type": "ListItem", position: 2, name: ui.crumb, item: `${BASE_URL}${prefix}${base}` },
      { "@type": "ListItem", position: 3, name: guide.title, item: gCanonical },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />
      <GuideArticle
        guide={clientGuide}
        shareUrl={gCanonical}
        section={section}
        testLink={testLinkFor(guide.tag, (guide.rawTitle as Record<string, string> | null)?.en ?? guide.title, locale)}
        courseLink={courseLinkFor(guide.tag, (guide.rawTitle as Record<string, string> | null)?.en ?? guide.title, locale)}
      />
    </>
  );
}
