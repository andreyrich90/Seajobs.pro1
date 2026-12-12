import Anthropic from "@anthropic-ai/sdk";
import type { SupabaseClient } from "@supabase/supabase-js";

// Rank names in English in every language's article text (the owner's rule,
// 13 December 2026: "a cadet is a cadet in every language, a wiper is a
// wiper"). The guides and the handbook were written or machine-translated
// with local words — «старпом», «Praktykant pokładowy», «Ștersul» — that
// decline and that cannot be swapped by a regex: «marynarz» and «marinar»
// also mean any seafarer. So Claude reads each text and lists the phrases
// that name a rank, each with the English rank it stands for (chosen from a
// fixed list, so it cannot invent one), and this code swaps exactly those
// phrases, never inside a link target. The rest of the text is untouched.
// Driven from /admin/news, a batch a press. Server only.

/* eslint-disable @typescript-eslint/no-explicit-any */
type Db = SupabaseClient<any, any, any>;

const MODEL = "claude-opus-5-5";
export const RANK_LANGS = ["ru", "ua", "pl", "ro"] as const;
type RankLang = (typeof RANK_LANGS)[number];
const LANG_NAME: Record<RankLang, string> = { ru: "Russian", ua: "Ukrainian", pl: "Polish", ro: "Romanian" };
const CATEGORIES = ["guide", "handbook"];

/** (article, language) pairs handled a press, and how many at once. */
const PER_PRESS = 24;
const PARALLEL = 6;
const BUDGET_MS = 200_000;

/** The only English names a phrase may become. */
export const EN_RANKS = [
  "Master", "Chief Officer", "Second Officer", "Third Officer", "OOW",
  "Chief Engineer", "Second Engineer", "Third Engineer", "Fourth Engineer",
  "ETO", "Electrician", "Fitter", "Welder", "Pumpman",
  "Bosun", "AB", "OS", "Deckhand", "Motorman", "Oiler", "Wiper",
  "Chief Cook", "Cook", "Messman", "Steward", "Stewardess",
  "Deck Cadet", "Engine Cadet", "ETO Cadet", "Cadet",
  "DPO", "Crane Operator",
] as const;

const SCHEMA = {
  type: "object",
  properties: {
    replacements: {
      type: "array",
      items: {
        type: "object",
        properties: {
          from: { type: "string" },
          to: { type: "string", enum: [...EN_RANKS] },
        },
        required: ["from", "to"],
        additionalProperties: false,
      },
    },
  },
  required: ["replacements"],
  additionalProperties: false,
};

const system = (lang: RankLang) => `You read an article for seafarers written in ${LANG_NAME[lang]}: its title and its Markdown text.
The site now writes ship ranks (positions on board) in English in every language, as the industry does. List every phrase in the title or the text that names a ship rank in ${LANG_NAME[lang]}, with the English rank it stands for, so that the phrase can be replaced by the English rank.
Rules:
- Go through the whole title and text, sentence by sentence, and miss no form. Plurals and every case count: "кадетов", "с мотористами", "со стармехом", "матросы", "кадетів", "z bosmanem", "pe comandant" are all ranks to list.
- "from" is copied exactly as it appears (same letters, same case), every inflected form separately: "старпом", "старпома", "старпому" are three entries. Take the whole phrase that names the rank, with an adjective that is part of the name ("старший помощник", "Praktykant pokładowy") and with a bracketed code that belongs to it ("Матрос 1 класса (AB)", "Fitter (lăcătuș)").
- "to" is the English rank from the allowed list. A deck cadet is "Deck Cadet", an engine cadet "Engine Cadet", a cadet of either department "Cadet"; a ship's cook "Cook"; a rating of the navigational watch "AB" or "OS" as the text means.
- An adjective made from a rank ("кадетский стаж", "кадетские программы", "боцманская кладовая") is not a rank: leave it out. So is a student of a maritime school who is not on board ("курсант академии").
- Only ranks. Never a word for seafarers or crew in general (моряк, моряки, член экипажа, marynarz, marinar, echipaj), a department (палуба, машинное отделение, maszynownia), a certificate, diploma or course name, a company name, or people outside a ship's crew (harbour master, капитан порта, лоцман, pilot, superintendent, crewing manager).
- Leave out ranks the text already writes in English, and any phrase you are not sure about. A phrase that means different ranks in different places is left out.
- Nothing inside a link target (the URL in parentheses after ](...).
Return an empty list when the text names no rank in ${LANG_NAME[lang]}.`;

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Swap each phrase for its English rank outside link targets and inline code; returns the new text and the swaps made. */
export function applyRankReplacements(text: string, reps: { from: string; to: string }[]): { text: string; swaps: number } {
  if (!text || !reps.length) return { text, swaps: 0 };
  const sorted = [...reps].sort((a, b) => b.from.length - a.from.length);
  let swaps = 0;
  // Odd parts are link targets and inline code, kept as they are.
  const parts = text.split(/(\]\([^)]*\)|`[^`]*`)/);
  for (let i = 0; i < parts.length; i += 2) {
    let p = parts[i];
    for (const r of sorted) {
      const re = new RegExp(`(?<![\\p{L}\\p{N}])${escapeRe(r.from)}(?![\\p{L}\\p{N}])`, "gu");
      p = p.replace(re, () => { swaps++; return r.to; });
    }
    // "старпом (Chief Officer)" became "Chief Officer (Chief Officer)": keep one.
    for (const en of EN_RANKS) {
      const e = escapeRe(en);
      p = p.replace(new RegExp(`\\b${e} \\(${e}\\)`, "gi"), en).replace(new RegExp(`\\b${e} / ${e}\\b`, "gi"), en);
    }
    parts[i] = p;
  }
  return { text: parts.join(""), swaps };
}

type Row = { id: string; title: Record<string, string> | null; body: Record<string, string> | null; ranks_en: Record<string, string> | null };

async function pendingPairs(db: Db): Promise<{ id: string; lang: RankLang }[]> {
  const { data } = await db.from("news_articles").select("id, ranks_en").in("category", CATEGORIES).order("id");
  const out: { id: string; lang: RankLang }[] = [];
  for (const r of (data ?? []) as { id: string; ranks_en: Record<string, string> | null }[]) {
    for (const l of RANK_LANGS) if (!r.ranks_en?.[l]) out.push({ id: r.id, lang: l });
  }
  return out;
}

export type RanksResult = { done: number; swaps: number; left: number; errors: string[] };

/** Rewrite the next pairs and store them. Throws only when the key is missing. */
export async function rewriteRanks(db: Db): Promise<RanksResult> {
  if (!process.env.ANTHROPIC_API_KEY) throw new Error("ANTHROPIC_API_KEY is not set");
  const client = new Anthropic({ timeout: 150_000, maxRetries: 1 });
  const started = Date.now();
  const queue = (await pendingPairs(db)).slice(0, PER_PRESS);
  let done = 0;
  let swaps = 0;
  const errors: string[] = [];
  let stop = false;

  async function one(pair: { id: string; lang: RankLang }) {
    const { data } = await db.from("news_articles").select("id, title, body, ranks_en").eq("id", pair.id).single();
    const row = data as Row | null;
    if (!row) return;
    const l = pair.lang;
    const title = row.title?.[l] ?? "";
    const body = row.body?.[l] ?? "";
    let newTitle = title;
    let newBody = body;
    if (body.trim()) {
      const response = await client.beta.messages.create({
        model: MODEL,
        max_tokens: 8000,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA as unknown as Record<string, unknown> } },
        system: system(l),
        messages: [{ role: "user", content: `TITLE:\n${title}\n\nTEXT:\n${body}` }],
      });
      if (response.stop_reason === "refusal") throw new Error("refused");
      if (response.stop_reason === "max_tokens") throw new Error("answer cut off");
      const raw = response.content.map((b) => (b.type === "text" ? b.text : "")).join("");
      const parsed = JSON.parse(raw) as { replacements?: { from: string; to: string }[] };
      const allowed = new Set<string>(EN_RANKS);
      const reps = (parsed.replacements ?? []).filter(
        (r) => typeof r.from === "string" && r.from.trim().length >= 2 && allowed.has(r.to)
          && r.from.trim() !== r.to && (title.includes(r.from) || body.includes(r.from)),
      ).map((r) => ({ from: r.from.trim(), to: r.to }));
      const t = applyRankReplacements(title, reps);
      const b = applyRankReplacements(body, reps);
      newTitle = t.text;
      newBody = b.text;
      swaps += t.swaps + b.swaps;
    }
    const update: Record<string, unknown> = { ranks_en: { ...(row.ranks_en ?? {}), [l]: new Date().toISOString() } };
    if (newTitle !== title) update.title = { ...(row.title ?? {}), [l]: newTitle };
    if (newBody !== body) update.body = { ...(row.body ?? {}), [l]: newBody };
    // Re-read ranks_en is not needed: one press never handles the same
    // article and language twice, and the jsonb merge above keeps the others.
    const { error } = await db.from("news_articles").update(update).eq("id", row.id);
    if (error) throw new Error(error.message);
    done++;
  }

  // Pairs of one article run one after another, so two languages of the same
  // row never overwrite each other's update.
  const byArticle = new Map<string, { id: string; lang: RankLang }[]>();
  for (const p of queue) byArticle.set(p.id, [...(byArticle.get(p.id) ?? []), p]);
  const groups = [...byArticle.values()];
  async function worker() {
    while (!stop && groups.length) {
      if (Date.now() - started > BUDGET_MS) return;
      const group = groups.shift()!;
      for (const pair of group) {
        if (stop || Date.now() - started > BUDGET_MS) return;
        try {
          await one(pair);
        } catch (e) {
          const status = e instanceof Anthropic.APIError ? e.status : undefined;
          errors.push(`${pair.id.slice(0, 8)} ${pair.lang}: ${e instanceof Error ? e.message : "failed"}`);
          if (status && [401, 402, 403, 429].includes(status)) stop = true;
        }
      }
    }
  }
  await Promise.all(Array.from({ length: PARALLEL }, worker));
  return { done, swaps, left: (await pendingPairs(db)).length, errors };
}

/** Pairs still waiting. */
export async function ranksLeft(db: Db): Promise<number> {
  return (await pendingPairs(db)).length;
}
