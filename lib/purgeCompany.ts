import { revalidatePath } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import { routing } from "@/i18n/routing";
import { slugId } from "@/lib/slug";

/**
 * Drop the cached pages a company's SeaJobs Partner badge shows on, right after
 * an admin switches it on or off: the home page (its Partners block, 15-minute
 * cache), the company's own page and each of its live vacancies (both cached a
 * day). Without this an approval reached the home page within 15 minutes and
 * the badge on a vacancy within a day. `/jobs` renders per request and needs
 * nothing.
 *
 * English is served without a prefix but cached under /en, so both forms are
 * named, as in api/revalidate-vacancy. Server-only (service-role client).
 * Best-effort: a failure here only means the pages catch up on their own clock.
 */
export async function purgeCompanyPages(db: SupabaseClient, companyId: string): Promise<number> {
  const paths = new Set<string>(["/"]);
  const add = (p: string) => {
    for (const locale of routing.locales) paths.add(`/${locale}${p}`);
    if (p) paths.add(p);
  };
  add("");
  add(`/companies/${companyId}`);

  try {
    const { data } = await db
      .from("vacancies")
      .select("id, title")
      .eq("company_id", companyId)
      .eq("is_active", true)
      .order("id")
      .limit(1000);
    for (const v of (data ?? []) as { id: string; title: string | null }[]) {
      if (v.title) add(`/jobs/${slugId(v.title, v.id)}`);
    }
  } catch (e) {
    console.error("[purgeCompanyPages] vacancies", e);
  }

  for (const p of paths) {
    try { revalidatePath(p); } catch (e) { console.error("[purgeCompanyPages]", p, e); }
  }
  return paths.size;
}
