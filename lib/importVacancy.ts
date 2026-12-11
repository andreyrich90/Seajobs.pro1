import { cleanEmails } from "@/lib/emailList";
import { toWholeNumber } from "@/lib/wholeNumber";
import type { SupabaseClient } from "@supabase/supabase-js";
import { companyFromEmail } from "@/lib/companyName";
import { normalizeContractDuration } from "@/lib/contract";
import { dispatchJobAlerts, type AlertResult } from "@/lib/jobAlerts";
import { postVacancyToChannel, type ChannelPostResult } from "@/lib/telegramFeed";
import { PLACEHOLDER_DELAY_MIN } from "@/lib/publishQueue";

// Shared "upsert one vacancy" used by the admin Import route and by approving a
// scraped draft. Finds/creates the company by name, then either refreshes a
// recurring posting (same company + title) or inserts a new one. Imported rows
// are flagged is_imported and carry the crewing contact_email so applications
// forward our CV straight to the agency.

/**
 * A joining date that has already passed is stored as "ASAP" (null).
 *
 * The parser is told to use the first day of the month when a post gives only
 * "joining September", so a post written late in September arrives carrying a
 * date three weeks old. Stored as-is, it met the auto-close rule
 * (`joining_date` older than 14 days) on the very next nightly run, and a
 * vacancy published today went Inactive overnight — the whole imported batch
 * at once, since one post gives one date to every rank in it.
 *
 * Null is also the more honest reading: an agency posting today is crewing now,
 * not retroactively. The check lives here rather than in the prompt because
 * every import route passes through this function, and a rule the model has to
 * remember is not a rule.
 */
function joiningDateOrAsap(raw: string | null | undefined): string | null {
  const d = raw?.trim();
  if (!d) return null;
  // The parser emits YYYY-MM-DD, which compares correctly as a string. Anything
  // else is left alone rather than guessed at — same as before this check.
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return d;
  return d < new Date().toISOString().slice(0, 10) ? null : d;
}

export type ImportVacancyInput = {
  companyName?: string | null;
  companyLocation?: string | null;
  companyWebsite?: string | null;
  title?: string | null;
  rank?: string | null;
  vesselType?: string | null;
  salaryFrom?: number | string | null;
  salaryTo?: number | string | null;
  salaryPeriod?: string | null;
  currency?: string | null;
  contractDuration?: string | null;
  joiningDate?: string | null;
  description?: string | null;
  sourceUrl?: string | null;
  contactEmail?: string | null;
  contactPhone?: string | null;
  /** The agency's own application page, when it takes applications only there. */
  applyUrl?: string | null;
};

export type ImportVacancyResult = {
  vacancyId: string;
  companyId: string;
  refreshed: boolean;
  // True when this screenshot had no crewing email and we reused the one from a
  // previous posting of the same company (so the admin can see/verify it).
  contactEmailInherited: boolean;
  contactEmail: string | null;
  /** Job-alert fan-out for this posting; all zeros for a refreshed duplicate. */
  alerts?: AlertResult;
  /** Telegram channel mirror. Absent for a refreshed duplicate. */
  channel?: ChannelPostResult;
  /**
   * Imported hidden into the publish queue (lib/publishQueue.ts) and waiting
   * for scheduleQueued() to give it a slot. Alerts and the channel post happen
   * when it is released, not here.
   */
  queued?: boolean;
};

// The `vacancies` trigger blocks a publish when the owning company has no name
// or no way to be reached (see the 20260812000000 migration). Service-role
// clients are not exempt, so translate the code into something an admin can act
// on instead of leaking a Postgres error into the import form.
function readableDbError(message: string): string {
  if (message.includes("vacancy_apply_route_required")) {
    return "This vacancy has no crewing e-mail and no apply link. Seafarers apply by e-mail or on the agency's site, so a phone number alone is not enough — add an e-mail or a link.";
  }
  if (message.includes("company_contact_required")) {
    return "This vacancy has no crewing email or phone, and the company profile has none either — add a contact before importing.";
  }
  if (message.includes("company_name_required")) {
    return "The company has no name — set one before importing.";
  }
  return message;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export async function importVacancy(
  admin: SupabaseClient<any, any, any>,
  input: ImportVacancyInput,
  /**
   * `queue`: import hidden into the publish queue instead of publishing now.
   * Only the Telegram collector asks for it; a person importing by hand gets
   * the vacancy live at once.
   */
  opts: { queue?: boolean } = {},
): Promise<ImportVacancyResult> {
  const title = input.title?.trim();
  // Fall back to the crewing email's domain when no company name was parsed
  // (e.g. cv@ariesnav.com → "Ariesnav").
  const companyName = input.companyName?.trim() || companyFromEmail(input.contactEmail) || "";
  if (!title || !companyName) throw new Error("Title and company name are required");

  // Find or create company by name (case-insensitive).
  let companyId: string;
  const { data: existing } = await admin
    .from("companies")
    .select("id")
    .ilike("name", companyName)
    .maybeSingle();

  if (existing) {
    companyId = existing.id;
  } else {
    const newId = crypto.randomUUID();
    await admin.from("companies").insert({
      id: newId,
      name: companyName,
      location: input.companyLocation?.trim() || null,
      website: input.companyWebsite?.trim() || null,
    });
    companyId = newId;
  }

  // Crewing contact email. When this screenshot didn't carry one, reuse the
  // email from the same company's most recent posting that had one — otherwise
  // applications to the new vacancy would have nowhere to forward the CV (and a
  // re-import of a recurring posting would wipe its existing email).
  // One address or several ("a@x.com, b@y.com"), normalised; text without a
  // valid address counts as none.
  let contactEmail = cleanEmails(input.contactEmail);
  let contactEmailInherited = false;
  // A posting that sends candidates to the agency's own site carries no
  // address on purpose; borrowing one would mail CVs somewhere it never asked
  // for them. (Borrowing is how a CP Marine address once spread to a dozen
  // Bernhard Schulte postings.)
  // And the other way round: a posting with an e-mail takes applications
  // through us, so a link beside it is not kept. That link once was the job
  // board the screenshot was taken from, and the page told seafarers they
  // could apply only on "the company's site".
  const applyUrl = contactEmail ? null : cleanApplyUrl(input.applyUrl);
  if (!contactEmail && !applyUrl) {
    const { data: prior } = await admin
      .from("vacancies")
      .select("contact_email")
      .eq("company_id", companyId)
      .not("contact_email", "is", null)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (prior?.contact_email) {
      contactEmail = prior.contact_email;
      contactEmailInherited = true;
    }
  }

  const fields = {
    rank: input.rank || null,
    vessel_type: input.vesselType || null,
    // Integer columns: "7800.5" is rounded rather than refused (lib/wholeNumber.ts).
    salary_from: toWholeNumber(input.salaryFrom) || null,
    salary_to: toWholeNumber(input.salaryTo) || null,
    // Offshore, tug and yacht postings quote a DAY rate. Storing it as monthly
    // made a 450/day rate read as a 450/month wage, which wrecked the offshore
    // column of the salary table.
    salary_period: input.salaryPeriod === "day" ? "day" : "month",
    currency: input.currency || "USD",
    // The parser turns a tolerance like "4 +/- 1 month" into "4+-1 months";
    // clean it on the way in so the stored value is presentable too.
    contract_duration: normalizeContractDuration(input.contractDuration),
    joining_date: joiningDateOrAsap(input.joiningDate),
    description: input.description?.trim() || null,
    is_active: true,
    is_imported: true,
    source_url: input.sourceUrl?.trim() || null,
    contact_email: contactEmail,
    contact_phone: input.contactPhone?.trim() || null,
    // Only when there is one, so imports keep working on a database that does
    // not have the column yet (20261102000000_vacancy_apply_url.sql).
    ...(applyUrl ? { apply_url: applyUrl } : {}),
  };

  // A queued vacancy is hidden, and the publish check (an imported vacancy
  // needs an e-mail or an apply link, 20261112000000) only looks at visible
  // rows — so it would first fail at release, where nobody sees it. Apply it
  // now instead, so the collector falls back to a pending draft exactly as it
  // does for an immediate publish that the check refuses.
  if (opts.queue && !contactEmail && !applyUrl) {
    throw new Error(readableDbError("vacancy_apply_route_required"));
  }
  const placeholder = new Date(Date.now() + PLACEHOLDER_DELAY_MIN * 60_000).toISOString();

  // Recurring posting (same company + title) → refresh instead of cloning.
  // publish_at only in queue mode: before its migration the column does not
  // exist, and a hand import must keep working regardless.
  // The parser prefixes an urgent vacancy with "ASAP: " (lib/parseVacancy.ts),
  // so the same posting is matched with and without it, and a refresh takes
  // the new title: the mark follows the latest post.
  const baseTitle = title.replace(/^ASAP:\s*/i, "");
  let duplicate: { id: string; publish_at?: string | null } | null = null;
  for (const t of [title, baseTitle === title ? `ASAP: ${title}` : baseTitle]) {
    const { data: duplicateRow } = await admin
      .from("vacancies")
      .select((opts.queue ? "id, publish_at" : "id") as "id")
      .eq("company_id", companyId)
      .ilike("title", t)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    duplicate = duplicateRow as { id: string; publish_at?: string | null } | null;
    if (duplicate) break;
  }

  if (duplicate && opts.queue) {
    // Re-advertised: refresh the text now, but let the queue decide when it
    // moves back to the top. One already waiting keeps its slot.
    const { is_active: _keepVisibility, ...rest } = fields;
    void _keepVisibility;
    const waiting = Boolean(duplicate.publish_at);
    const { error: updErr } = await admin
      .from("vacancies")
      .update({ ...rest, title, updated_at: new Date().toISOString(), ...(waiting ? {} : { publish_at: placeholder, publish_alerts: false }) })
      .eq("id", duplicate.id);
    if (updErr) throw new Error(readableDbError(updErr.message));
    return { vacancyId: duplicate.id, companyId, refreshed: true, contactEmailInherited, contactEmail, queued: !waiting };
  }

  if (duplicate) {
    const now = new Date().toISOString();
    const { error: updErr } = await admin
      .from("vacancies")
      .update({ ...fields, title, created_at: now, updated_at: now })
      .eq("id", duplicate.id);
    if (updErr) throw new Error(readableDbError(updErr.message));
    return { vacancyId: duplicate.id, companyId, refreshed: true, contactEmailInherited, contactEmail };
  }

  const { data: vacancy, error: vacErr } = await admin
    .from("vacancies")
    .insert({
      company_id: companyId,
      title,
      ...fields,
      // Queued: hidden until its slot; publish_alerts makes the release send
      // the alerts and the channel post this function sends below otherwise.
      ...(opts.queue ? { is_active: false, publish_at: placeholder, publish_alerts: true } : {}),
    })
    .select("id")
    .single();
  if (vacErr) throw new Error(readableDbError(vacErr.message));
  if (opts.queue) {
    return { vacancyId: vacancy.id, companyId, refreshed: false, contactEmailInherited, contactEmail, queued: true };
  }

  // Fire job alerts here rather than at the call sites: imported postings are
  // most of the board and reach it through three different routes (the admin
  // form, the drafts queue and the Telegram collector). Alerts used to be sent
  // only by /api/notify, which none of them calls, so subscribers heard about
  // vacancies posted by a company through its own dashboard and nothing else.
  // Refreshing a recurring posting above is not new, so it stays silent.
  const alerts = await dispatchJobAlerts(admin, vacancy.id);

  // Mirror to the public Telegram channel. Best-effort: if this fails the
  // hourly sweeper picks the row up, because telegram_message_id stays null.
  // The reason travels back to the caller — a post that silently did not happen
  // is exactly the failure an admin has no other way to notice.
  const channel = await postVacancyToChannel(admin, vacancy.id);

  return { vacancyId: vacancy.id, companyId, refreshed: false, contactEmailInherited, contactEmail, alerts, channel };
}

/** An http(s) URL, with the scheme added when the source left it off; null otherwise. */
export function cleanApplyUrl(raw: string | null | undefined): string | null {
  const v = raw?.trim();
  if (!v) return null;
  const withScheme = /^https?:\/\//i.test(v) ? v : `https://${v}`;
  try {
    const u = new URL(withScheme);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
}
