import type { L5, LessonContent } from "@/lib/course";
import { audioItems } from "@/lib/course";
import trialLesson from "@/content/course/trial-lesson.json";
import joiningTheShip from "@/content/course/joining-the-ship.json";
import crewingInterview from "@/content/course/crewing-interview.json";
import numbersByEar from "@/content/course/numbers-by-ear.json";
import pilotOnBoard from "@/content/course/pilot-on-board.json";
import engineRounds from "@/content/course/engine-rounds.json";
import safetyFamiliarization from "@/content/course/safety-familiarization.json";
import mooringStations from "@/content/course/mooring-stations.json";
import bridgeHandover from "@/content/course/bridge-handover.json";
import breakdownReport from "@/content/course/breakdown-report.json";
import galleyProvisions from "@/content/course/galley-provisions.json";
import galleyHygiene from "@/content/course/galley-hygiene.json";
import gangwayWatch from "@/content/course/gangway-watch.json";
import medicalEmergency from "@/content/course/medical-emergency.json";
import drills from "@/content/course/drills.json";
import permitsPpe from "@/content/course/permits-ppe.json";
import lifeOnBoard from "@/content/course/life-on-board.json";
import pscInspection from "@/content/course/psc-inspection.json";
import deckMaintenance from "@/content/course/deck-maintenance.json";
import vhfReporting from "@/content/course/vhf-reporting.json";
import bunkering from "@/content/course/bunkering.json";
import erHandover from "@/content/course/er-handover.json";
import cargoHatches from "@/content/course/cargo-hatches.json";
import colregVhf from "@/content/course/colreg-vhf.json";
import workshopTools from "@/content/course/workshop-tools.json";
import blackout from "@/content/course/blackout.json";
import cargoTerminal from "@/content/course/cargo-terminal.json";
import weatherWarnings from "@/content/course/weather-warnings.json";
import hotWork from "@/content/course/hot-work.json";
import maintenanceSpares from "@/content/course/maintenance-spares.json";
import tankerCargoWatch from "@/content/course/tanker-cargo-watch.json";
import offshore500mZone from "@/content/course/offshore-500m-zone.json";
import galleyMenuDiets from "@/content/course/galley-menu-diets.json";

// Lessons kept in the repository (content/course/<slug>.json), written in a
// Claude Code session. "Загрузить уроки из репозитория" on /admin/english-course
// upserts them into course_lessons (syncCourseSeed). The free trial is
// trial-lesson (19 December 2026: a short taste of every step); joining-the-ship,
// the trial before it, first went in by SQL, grew, and is now a paid lesson;
// a lesson not listed here is left alone.
// A new lesson: add its JSON file and one line to SEED.

export type SeedLesson = {
  slug: string; module: number; position: number; free: boolean;
  track: "common" | "deck" | "engine" | "tanker" | "offshore" | "galley"; audience: "all" | "ratings" | "officers";
  title: L5; summary: L5; content: LessonContent;
};

export const COURSE_SEED: SeedLesson[] = [
  trialLesson as unknown as SeedLesson,
  joiningTheShip as unknown as SeedLesson,
  crewingInterview as unknown as SeedLesson,
  numbersByEar as unknown as SeedLesson,
  pilotOnBoard as unknown as SeedLesson,
  engineRounds as unknown as SeedLesson,
  safetyFamiliarization as unknown as SeedLesson,
  mooringStations as unknown as SeedLesson,
  bridgeHandover as unknown as SeedLesson,
  breakdownReport as unknown as SeedLesson,
  galleyProvisions as unknown as SeedLesson,
  galleyHygiene as unknown as SeedLesson,
  gangwayWatch as unknown as SeedLesson,
  medicalEmergency as unknown as SeedLesson,
  drills as unknown as SeedLesson,
  permitsPpe as unknown as SeedLesson,
  lifeOnBoard as unknown as SeedLesson,
  pscInspection as unknown as SeedLesson,
  deckMaintenance as unknown as SeedLesson,
  vhfReporting as unknown as SeedLesson,
  bunkering as unknown as SeedLesson,
  erHandover as unknown as SeedLesson,
  cargoHatches as unknown as SeedLesson,
  colregVhf as unknown as SeedLesson,
  workshopTools as unknown as SeedLesson,
  blackout as unknown as SeedLesson,
  cargoTerminal as unknown as SeedLesson,
  weatherWarnings as unknown as SeedLesson,
  hotWork as unknown as SeedLesson,
  maintenanceSpares as unknown as SeedLesson,
  tankerCargoWatch as unknown as SeedLesson,
  offshore500mZone as unknown as SeedLesson,
  galleyMenuDiets as unknown as SeedLesson,
];

/**
 * JSON with object keys sorted. Postgres stores jsonb with its keys reordered,
 * so a row read back never stringifies like the seed file: comparing plain
 * JSON.stringify output marked every lesson "updated" and dropped both
 * dialogue recordings on every press of "Загрузить уроки" (fixed 13 December
 * 2026; the lost URLs were restored from audio_paths).
 */
function stable(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(stable).join(",")}]`;
  if (v && typeof v === "object") {
    const o = v as Record<string, unknown>;
    return `{${Object.keys(o).filter((k) => o[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${stable(o[k])}`).join(",")}}`;
  }
  return JSON.stringify(v ?? null);
}

/** What an audio key reads, so an edited sentence loses its old recording. */
function audioText(c: LessonContent): Map<string, string> {
  return new Map(audioItems(c).map((i) => [i.key, i.kind === "text" ? i.text : stable(i.lines)]));
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export async function syncCourseSeed(db: any): Promise<{ slug: string; result: "created" | "updated" | "unchanged" }[]> {
  const out: { slug: string; result: "created" | "updated" | "unchanged" }[] = [];
  for (const s of COURSE_SEED) {
    const { data: row } = await db.from("course_lessons").select("id, title, summary, content, module, position, free, track, audience, audio").eq("slug", s.slug).maybeSingle();
    const fields = { module: s.module, position: s.position, free: s.free, track: s.track, audience: s.audience, title: s.title, summary: s.summary, content: s.content };
    if (!row) {
      // Live at once: a paid lesson shows its content only to subscribers and
      // admins anyway, and until it is voiced the page reads it aloud with the
      // browser's voice.
      const { error } = await db.from("course_lessons").insert({ slug: s.slug, status: "live", ...fields });
      if (error) throw new Error(`${s.slug}: ${error.message}`);
      out.push({ slug: s.slug, result: "created" });
      continue;
    }
    const same = stable({ m: row.module, p: row.position, f: row.free, k: row.track, a: row.audience, t: row.title, s: row.summary, c: row.content })
      === stable({ m: s.module, p: s.position, f: s.free, k: s.track, a: s.audience, t: s.title, s: s.summary, c: s.content });
    if (same) { out.push({ slug: s.slug, result: "unchanged" }); continue; }
    const before = audioText(row.content as LessonContent);
    const after = audioText(s.content);
    const audio: Record<string, string> = { ...(row.audio ?? {}) };
    for (const [k, v] of after) if (before.get(k) !== v) delete audio[k];
    const { error } = await db.from("course_lessons").update({ ...fields, audio, updated_at: new Date().toISOString() }).eq("id", row.id);
    if (error) throw new Error(`${s.slug}: ${error.message}`);
    out.push({ slug: s.slug, result: "updated" });
  }
  return out;
}
