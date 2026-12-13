import { slugId } from "@/lib/slug";

// An article's path segment, kept apart from lib/guideUrls.ts (which pulls in
// the routing) so client components can build a guide link too.

type Localized = Record<string, string> | string | null | undefined;

function pickTitle(field: Localized, locale: string): string {
  if (!field) return "";
  if (typeof field === "string") return field;
  const uk = locale === "ua" ? field.uk : undefined;
  return field[locale] || uk || field.en || field.ru || Object.values(field)[0] || "";
}

/** What every URL helper needs of an article row. `slugs` is the current slug
 *  per language (news_articles.slugs, kept by a trigger); until a row has one,
 *  the old "<slug>-<uuid>" form is used. */
export type ArticleRef = { id: string; title: Localized; slugs?: Record<string, string> | null };

/** The article's path segment in `locale`: its own slug, with the same fallbacks
 *  as pick() — a language without its own title uses the English slug. */
export function articleSlug(row: ArticleRef, locale: string): string {
  const s = row.slugs;
  if (s && typeof s === "object") {
    const uk = locale === "ua" ? s.uk : undefined;
    const v = s[locale] || uk || s.en || s.ru || Object.values(s)[0];
    if (v) return v;
  }
  return slugId(pickTitle(row.title, locale), row.id);
}


/** A news article has one URL segment in every language — the slug of its
 *  English title, as its canonical always was (the hreflang map points every
 *  language at the same path). */
export function newsSlug(row: ArticleRef): string {
  const s = row.slugs;
  if (s && typeof s === "object") {
    const v = s.en || s.ru || s.ua || s.uk || Object.values(s)[0];
    if (v) return v;
  }
  return slugId(pickTitle(row.title, "en"), row.id);
}
