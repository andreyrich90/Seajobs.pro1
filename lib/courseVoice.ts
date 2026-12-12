import { randomUUID } from "crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { audioItems, type LessonContent } from "@/lib/course";
import { castVoices, listVoices, narrator, voiceDialogue, voiceText } from "@/lib/elevenlabs";

// Voices a course lesson with ElevenLabs, from /admin/english-course. Words,
// example sentences and listening items are read by one British narrator; the
// dialogue gets a voice per speaker by accent, as the test trainer's clips do.
// Files go to the public test-audio bucket under course/, a fresh random name
// each time so a cached old take is never served.

/* eslint-disable @typescript-eslint/no-explicit-any */
type Db = SupabaseClient<any, any, any>;

const AUDIO_BUCKET = "test-audio";
/** Stop starting new items after this, well inside the route's maxDuration. */
const BUDGET_MS = 200_000;

export type VoiceResult = { voiced: number; failed: number; left: number; total: number; errors: string[] };

export async function voiceLesson(db: Db, lessonId: string, redo = false): Promise<VoiceResult> {
  const { data: row, error } = await db
    .from("course_lessons").select("id, slug, content, audio, audio_paths").eq("id", lessonId).maybeSingle();
  if (error || !row) throw new Error(error?.message ?? "lesson not found");

  const items = audioItems(row.content as LessonContent);
  const audio: Record<string, string> = redo ? {} : { ...(row.audio ?? {}) };
  const paths: Record<string, string> = { ...(row.audio_paths ?? {}) };
  const todo = items.filter((i) => !audio[i.key]);
  const result: VoiceResult = { voiced: 0, failed: 0, left: todo.length, total: items.length, errors: [] };
  if (!todo.length) return result;

  const voices = await listVoices();
  const reader = narrator(voices);
  const started = Date.now();
  const old: string[] = [];

  for (const item of todo) {
    if (Date.now() - started > BUDGET_MS) break;
    try {
      const mp3 = item.kind === "dialogue"
        ? await voiceDialogue(item.lines, castVoices(item.lines, voices))
        : await voiceText(item.text, reader);
      const path = `course/${row.slug}/${randomUUID()}.mp3`;
      const up = await db.storage.from(AUDIO_BUCKET).upload(path, mp3, { contentType: "audio/mpeg", upsert: false });
      if (up.error) throw new Error(`storage: ${up.error.message}`);
      if (paths[item.key]) old.push(paths[item.key]);
      paths[item.key] = path;
      audio[item.key] = db.storage.from(AUDIO_BUCKET).getPublicUrl(path).data.publicUrl;
      result.voiced++;
    } catch (e) {
      const msg = e instanceof Error ? e.message : "failed";
      result.failed++;
      result.errors.push(`${item.key}: ${msg}`);
      console.error("[course] voice", row.slug, item.key, msg);
      if (/ElevenLabs (401|402|403|429)/.test(msg)) break;
    }
  }

  // Keys no longer in the lesson (a word removed) lose their file too.
  const keys = new Set(items.map((i) => i.key));
  for (const k of Object.keys(paths)) {
    if (!keys.has(k)) { old.push(paths[k]); delete paths[k]; delete audio[k]; }
  }

  await db.from("course_lessons").update({
    audio, audio_paths: paths,
    voice_error: result.errors[0]?.slice(0, 500) ?? null,
    updated_at: new Date().toISOString(),
  }).eq("id", row.id);
  if (old.length) await db.storage.from(AUDIO_BUCKET).remove(old);

  result.left = items.filter((i) => !audio[i.key]).length;
  return result;
}
