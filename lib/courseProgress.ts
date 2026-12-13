// The reader's own progress through the course, kept in this browser only
// (13 December 2026): the best test score per lesson and the lesson opened
// last. It is a convenience — the course page shows ✓ and "continue" from it —
// so it lives in localStorage and every read and write survives blocked storage.
// Nothing here reaches the server; course_runs keeps the anonymous counts.

const DONE_KEY = "seajobs:course-done";
const LAST_KEY = "seajobs:course-last";

export type CourseDone = Record<string, { pct: number; at: number }>;

export function readCourseDone(): CourseDone {
  try {
    const v = JSON.parse(localStorage.getItem(DONE_KEY) || "{}");
    return v && typeof v === "object" ? (v as CourseDone) : {};
  } catch {
    return {};
  }
}

/** Keeps the best score: a second, weaker try does not take a ✓ back. */
export function saveCourseDone(slug: string, pct: number): void {
  try {
    const all = readCourseDone();
    const prev = all[slug]?.pct ?? -1;
    all[slug] = { pct: Math.max(prev, pct), at: Date.now() };
    localStorage.setItem(DONE_KEY, JSON.stringify(all));
  } catch { /* storage blocked */ }
}

export function readCourseLast(): string | null {
  try {
    return localStorage.getItem(LAST_KEY);
  } catch {
    return null;
  }
}

export function saveCourseLast(slug: string): void {
  try { localStorage.setItem(LAST_KEY, slug); } catch { /* storage blocked */ }
}
