import type { SupabaseClient } from "@supabase/supabase-js";
import { extractId } from "@/lib/slug";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Db = SupabaseClient<any, any, any>;

/** The article a URL segment names: the uuid of the old "<slug>-<uuid>" form,
 *  or any slug the article ever had (article_slugs, readable for published
 *  articles). Null when nothing matches; a failed lookup throws, so an outage
 *  is a 500 and never a 404. */
export async function articleIdFromParam(db: Db, param: string): Promise<string | null> {
  let p: string;
  try { p = decodeURIComponent(param).toLowerCase(); } catch { return null; }
  const uuid = extractId(p);
  if (uuid) return uuid;
  const { data, error } = await db.from("article_slugs").select("article_id").eq("slug", p).maybeSingle();
  if (error) throw new Error(`article slug lookup failed: ${error.message}`);
  return data?.article_id ?? null;
}
