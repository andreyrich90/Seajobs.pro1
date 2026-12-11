// Crewing agencies found on the web, for the SeaJobs Partner invitation
// (11 December 2026, the owner's wish: "find crewing companies for us on
// autopilot"). Server only.
//
// One search is one country: Claude, with web search and web fetch, looks for
// crewing / manning agencies based there and reads each one's own site for the
// recruitment e-mail it publishes. Nothing is invented — an address must have
// been seen on a page, and that page is kept as `source_url`. The finds are
// checked here (format, own domain, not already known anywhere on the site)
// and stored as 'pending' in `crewing_leads`; the admin approves or rejects
// them on /admin/verifications, and only approved ones join the invitation
// (lib/partnerOutreachTargets.ts). Nothing is mailed from here.
//
// Cost per search: the model's tokens (search results are long) plus web
// search at $10 per 1,000 searches — MAX_SEARCHES caps it.

import Anthropic from "@anthropic-ai/sdk";
import type { SupabaseClient } from "@supabase/supabase-js";
import { knownForLeads } from "@/lib/partnerOutreachTargets";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Db = SupabaseClient<any, any, any>;

/** The weekly cron walks this list, one country a run (api/cron/crewing-leads). */
export const LEAD_COUNTRIES = [
  "Ukraine", "Poland", "Romania", "Bulgaria", "Latvia", "Lithuania", "Estonia", "Croatia",
  "Montenegro", "Georgia", "Greece", "Cyprus", "Turkey", "Germany", "Netherlands", "Norway",
  "Denmark", "Malta", "United Kingdom", "Philippines", "India",
] as const;

const MODEL = "claude-opus-5-5";
const MAX_SEARCHES = 8;
const MAX_FETCHES = 15;
/** How many agencies one search asks for. */
const WANT = 15;
/** Domains sent to the model to skip: enough to steer it, few enough to stay cheap. */
const MAX_EXCLUDED_DOMAINS = 400;

export type Lead = {
  company: string;
  country: string | null;
  city: string | null;
  website: string | null;
  email: string;
  phone: string | null;
  about: string | null;
  source_url: string | null;
};

const EMAIL_RE = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/;
const domainOf = (e: string) => e.slice(e.lastIndexOf("@") + 1);
const clean = (v: unknown, max = 300): string | null => {
  if (typeof v !== "string") return null;
  const s = v.trim().slice(0, max);
  return s || null;
};
const httpUrl = (v: unknown): string | null => {
  const s = clean(v, 500);
  return s && /^https?:\/\//i.test(s) ? s : null;
};

function systemPrompt(): string {
  return [
    "You research crewing and manning agencies for SeaJobs.pro, a maritime job board, which will invite them to post vacancies for free.",
    "Use web search and web fetch. Only list a company that recruits seafarers for ships (a crewing agency, manning agency or ship manager with its own crewing department).",
    "Leave out job boards, aggregators, training centres, schools, unions, government bodies and recruiters for jobs ashore.",
    "For each company give the recruitment or general business e-mail published on the company's own website, copied exactly as written there.",
    "Never guess, construct or complete an address (no info@ added to a domain on your own), and never take one from a directory or a job board.",
    "If you could not see an address on the company's own site, leave the company out.",
    "Put the exact page where you saw the address in source_url.",
    "Your final answer is only a JSON object, with no text around it:",
    '{"leads":[{"company":"","country":"","city":"","website":"https://...","email":"","phone":"","about":"one short line: what fleet or ranks they crew","source_url":"https://..."}]}',
    "Use null for anything you did not find, except company, email and source_url, which every entry needs.",
  ].join("\n");
}

function userPrompt(country: string, exclude: string[]): string {
  const skip = exclude.length
    ? `\n\nAlready known — skip any company on these domains:\n${exclude.join(", ")}`
    : "";
  return `Find up to ${WANT} crewing or manning agencies based in ${country} that hire seafarers for merchant, offshore or passenger ships, with the recruitment e-mail each one publishes on its own website.${skip}`;
}

/** The first JSON object or array in the model's text. */
function parseLeads(text: string): unknown[] {
  const cleaned = text.replace(/```json|```/g, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start < 0 || end <= start) return [];
  try {
    const obj = JSON.parse(cleaned.slice(start, end + 1)) as { leads?: unknown };
    return Array.isArray(obj?.leads) ? obj.leads : [];
  } catch {
    return [];
  }
}

/**
 * Asks Claude for agencies in one country. Throws on an API error; returns the
 * candidates as the model gave them, before the checks in `searchAndStore`.
 */
export async function searchCrewingLeads(country: string, excludeDomains: string[]): Promise<{ leads: Lead[]; searches: number }> {
  if (!process.env.ANTHROPIC_API_KEY) throw new Error("ANTHROPIC_API_KEY is not set");
  // One run must fit the route's 300 s: one retry at most, and the client
  // timeout below the function's limit.
  const client = new Anthropic({ timeout: 240_000, maxRetries: 1 });

  const messages: Anthropic.Beta.BetaMessageParam[] = [
    { role: "user", content: userPrompt(country, excludeDomains.slice(0, MAX_EXCLUDED_DOMAINS)) },
  ];
  let container: string | undefined;
  let searches = 0;
  let response: Anthropic.Beta.BetaMessage | null = null;

  // Server tools run their own loop; a long one stops with pause_turn and is
  // resumed by sending the turn back unchanged (capped).
  for (let i = 0; i < 4; i++) {
    response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      // On a safety decline the API re-runs the request on a fallback model.
      fallbacks: "default",
      output_config: { effort: "medium" },
      system: systemPrompt(),
      tools: [
        { type: "web_search_20260318", name: "web_search", max_uses: MAX_SEARCHES },
        { type: "web_fetch_20260318", name: "web_fetch", max_uses: MAX_FETCHES },
      ],
      ...(container ? { container } : {}),
      messages,
    });
    if (response.container?.id) container = response.container.id;
    searches += response.usage.server_tool_use?.web_search_requests ?? 0;
    if (response.stop_reason !== "pause_turn") break;
    messages.push({ role: "assistant", content: response.content });
  }

  if (!response) return { leads: [], searches };
  if (response.stop_reason === "refusal") throw new Error("refused");
  if (response.stop_reason === "pause_turn") throw new Error("still paused after 4 resumes");

  const text = response.content
    .map((b) => (b.type === "text" ? b.text : ""))
    .join("");

  const leads: Lead[] = [];
  for (const raw of parseLeads(text)) {
    if (!raw || typeof raw !== "object") continue;
    const r = raw as Record<string, unknown>;
    const email = clean(r.email, 200)?.toLowerCase().replace(/^mailto:/, "") ?? null;
    const company = clean(r.company, 160);
    if (!email || !company) continue;
    leads.push({
      company,
      country: clean(r.country, 80) ?? country,
      city: clean(r.city, 80),
      website: httpUrl(r.website),
      email,
      phone: clean(r.phone, 40),
      about: clean(r.about, 300),
      source_url: httpUrl(r.source_url),
    });
  }
  return { leads, searches };
}

export type SearchResult = { country: string; found: number; stored: number; skipped: number; searches: number };

/**
 * One country: search, drop what fails the checks or is already known, store
 * the rest as pending. The checks: a valid address, never our own domain, a
 * source page, and neither the address nor its (non-free) domain known to the
 * site already — an account, a company profile, a vacancy, a partner letter,
 * or an earlier lead, rejected ones included.
 */
export async function searchAndStore(db: Db, country: string): Promise<SearchResult> {
  const known = await knownForLeads(db);
  const { leads, searches } = await searchCrewingLeads(country, [...known.domains]);

  const fresh: Lead[] = [];
  const seen = new Set<string>();
  for (const l of leads) {
    const d = domainOf(l.email);
    if (!EMAIL_RE.test(l.email) || d === "seajobs.pro" || !l.source_url) continue;
    if (known.emails.has(l.email) || known.domains.has(d) || seen.has(l.email)) continue;
    seen.add(l.email);
    fresh.push(l);
  }

  let stored = 0;
  if (fresh.length) {
    const { data, error } = await db
      .from("crewing_leads")
      .upsert(fresh.map((l) => ({ ...l, query: country })), { onConflict: "email", ignoreDuplicates: true })
      .select("id");
    if (error) throw new Error(error.message);
    stored = data?.length ?? 0;
  }
  return { country, found: leads.length, stored, skipped: leads.length - stored, searches };
}

/** The cron's country this week: the list in order, one per ISO-week-ish step. */
export function countryForWeek(now = new Date()): string {
  const week = Math.floor(now.getTime() / (7 * 864e5));
  return LEAD_COUNTRIES[week % LEAD_COUNTRIES.length];
}
