import Anthropic from "@anthropic-ai/sdk";
import type { SupabaseClient } from "@supabase/supabase-js";

// The test trainer's explanations in the readers' languages
// (test_questions.explanation_i18n, 13 December 2026). The questions and
// options stay English, as on the real tests; a subscriber reads why an
// answer is right in their own language. Filled from /admin/test-prep, a
// batch a press, so a run never outlasts the route. Server only.

/* eslint-disable @typescript-eslint/no-explicit-any */
type Db = SupabaseClient<any, any, any>;

const MODEL = "claude-opus-5-5";
export const TRANSLATE_LANGS = ["ru", "ua", "pl", "ro"] as const;
/** Explanations sent to the model in one request. */
const PER_REQUEST = 25;
/** Requests a press; the route stops early when its time is nearly up. */
const REQUESTS_PER_PRESS = 4;
const BUDGET_MS = 220_000;

const SCHEMA = {
  type: "object",
  properties: {
    items: {
      type: "array",
      items: {
        type: "object",
        properties: {
          id: { type: "string" },
          ru: { type: "string" },
          ua: { type: "string" },
          pl: { type: "string" },
          ro: { type: "string" },
        },
        required: ["id", "ru", "ua", "pl", "ro"],
        additionalProperties: false,
      },
    },
  },
  required: ["items"],
  additionalProperties: false,
};

const SYSTEM = `You translate short explanations from a maritime practice test (Marlins English and CES-style knowledge tests) for seafarers.
Translate each explanation into Russian (ru), Ukrainian (ua), Polish (pl) and Romanian (ro).
Rules:
- Keep the meaning exactly; add nothing and leave nothing out.
- Keep convention and code names, abbreviations, rule numbers, units and figures as they are (COLREG, MARPOL, SOLAS, ISM, ISPS, MLC, STCW, Rule 19(d), Annex VI, 15 ppm, GM, KG, TPC, MCTC, VHF, DSC, EPIRB).
- Write ship ranks in English, whatever the language: Master, Chief Officer, Chief Engineer, Bosun, AB, OS, Motorman, Wiper, Fitter, Cook, Deck Cadet, Engine Cadet and the rest — never a local word for them.
- Where seafarers of that language normally use the English term (for example "ballast", "bosun", "chief officer"), use the usual term; give the English word in brackets only when it helps.
- Quoted English radio phrases or quotes from a recording stay in English inside the quotes.
- Plain, short sentences, as an instructor would say them.
Return every id you were given.`;

export type TranslateResult = { translated: number; left: number; errors: string[] };

const needs = (row: { explanation_i18n: Record<string, string> | null }) =>
  TRANSLATE_LANGS.some((l) => !row.explanation_i18n?.[l]);

/** How many live questions with an explanation still lack a language. */
export async function untranslatedCount(db: Db): Promise<number> {
  const { count } = await db
    .from("test_questions")
    .select("id", { head: true, count: "exact" })
    .eq("status", "live")
    .not("explanation", "is", null)
    // Every language is written in one go, so the last one stands for all.
    .is("explanation_i18n->>ro", null);
  return count ?? 0;
}

/** Translate the next batches of explanations and store them. Throws only when the key is missing. */
export async function translateExplanations(db: Db): Promise<TranslateResult> {
  if (!process.env.ANTHROPIC_API_KEY) throw new Error("ANTHROPIC_API_KEY is not set");
  const client = new Anthropic({ timeout: 200_000, maxRetries: 1 });
  const started = Date.now();
  let translated = 0;
  const errors: string[] = [];

  for (let r = 0; r < REQUESTS_PER_PRESS; r++) {
    if (Date.now() - started > BUDGET_MS - 60_000) break;
    const { data } = await db
      .from("test_questions")
      .select("id, explanation, explanation_i18n")
      .eq("status", "live")
      .not("explanation", "is", null)
      .is("explanation_i18n->>ro", null)
      .order("id")
      .limit(PER_REQUEST);
    const batch = ((data ?? []) as { id: string; explanation: string; explanation_i18n: Record<string, string> | null }[])
      .filter(needs);
    if (!batch.length) break;

    try {
      const response = await client.beta.messages.create({
        model: MODEL,
        max_tokens: 16000,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA as unknown as Record<string, unknown> } },
        system: SYSTEM,
        messages: [{ role: "user", content: JSON.stringify(batch.map((b) => ({ id: b.id, text: b.explanation }))) }],
      });
      if (response.stop_reason === "refusal") throw new Error("refused");
      const text = response.content.map((b) => (b.type === "text" ? b.text : "")).join("");
      const parsed = JSON.parse(text) as { items?: { id: string; ru: string; ua: string; pl: string; ro: string }[] };
      const byId = new Map(batch.map((b) => [b.id, b]));
      for (const it of parsed.items ?? []) {
        const row = byId.get(it.id);
        if (!row) continue;
        const next = { ...(row.explanation_i18n ?? {}) };
        for (const l of TRANSLATE_LANGS) {
          const v = typeof it[l] === "string" ? it[l].trim() : "";
          if (v && !next[l]) next[l] = v.slice(0, 2000);
        }
        const { error } = await db.from("test_questions").update({ explanation_i18n: next }).eq("id", row.id);
        if (!error) translated++;
      }
    } catch (e) {
      errors.push(e instanceof Error ? e.message : "failed");
      break;
    }
  }
  return { translated, left: await untranslatedCount(db), errors };
}

/** The explanation in the reader's language, English when it has none. */
export function explanationFor(
  row: { explanation: string | null; explanation_i18n?: Record<string, string> | null },
  locale: string | null | undefined,
): string | null {
  const t = locale && locale !== "en" ? row.explanation_i18n?.[locale] : null;
  return t || row.explanation;
}
