import { getServerSupabase } from "@/lib/supabase/admin";
import type { L5, LessonContent } from "@/lib/course";

// Server reads of the course (service role: course_lessons has no grants).
// A missing table reads as an empty course rather than an error page.

export type LessonRow = {
  id: string;
  slug: string;
  module: number;
  position: number;
  free: boolean;
  track: string;
  audience: string;
  title: L5;
  summary: L5 | null;
  content: LessonContent;
  audio: Record<string, string> | null;
};

export type LessonListItem = Pick<LessonRow, "slug" | "module" | "position" | "free" | "track" | "audience" | "title" | "summary">;

export async function liveLessons(): Promise<LessonListItem[]> {
  const { data, error } = await getServerSupabase()
    .from("course_lessons")
    .select("slug, module, position, free, track, audience, title, summary")
    .eq("status", "live")
    .order("module")
    .order("position");
  if (error) {
    console.error("[course] list", error.message);
    return [];
  }
  return (data ?? []) as LessonListItem[];
}

/** A live lesson by slug; null when there is none (the page answers 404). */
export async function lessonBySlug(slug: string): Promise<LessonRow | null> {
  const { data, error } = await getServerSupabase()
    .from("course_lessons")
    .select("id, slug, module, position, free, track, audience, title, summary, content, audio")
    .eq("slug", slug)
    .eq("status", "live")
    .maybeSingle();
  if (error) throw new Error(`[course] lesson ${slug}: ${error.message}`);
  return (data as LessonRow | null) ?? null;
}
