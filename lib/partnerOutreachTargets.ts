// Who gets the SeaJobs Partner invitation (lib/partnerOutreach.ts), and the
// site figures it quotes. Server only — reads with the service role.
//
// Recipients: every application e-mail printed in an imported vacancy
// (`vacancies.contact_email`, all addresses of the list), and every crewing
// lead the admin approved (`crewing_leads`, lib/crewingLeads.ts), minus
//   - any address that belongs to an account (auth users) or is on a
//     company profile (`companies.emails`),
//   - any address on the domain of such an address, unless the domain is a free
//     mailbox provider: crew@agency.com is not invited when hr@agency.com
//     already has an account,
//   - anyone the CLI/route outreach (`outreach_log`) or any partner letter
//     (`email_log`, kinds containing "partner") already reached,
//   - our own domain.

import type { SupabaseClient } from "@supabase/supabase-js";
import { pageAll, MAX_USER_ROWS, MAX_VACANCY_ROWS } from "@/lib/pageAll";
import { emailList } from "@/lib/emailList";
import { FREE_PROVIDERS } from "@/lib/companyName";
import { getSignupPulse } from "@/lib/signupPulse";
import type { OutreachFigures } from "@/lib/partnerOutreach";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Db = SupabaseClient<any, any, any>;

const domainOf = (e: string) => e.slice(e.lastIndexOf("@") + 1);

/** Every application e-mail printed in an imported vacancy, lower-case, in order. */
async function vacancyEmails(db: Db): Promise<string[]> {
  const vacancies = await pageAll<{ contact_email: string | null }>(
    (from, to) => db.from("vacancies").select("contact_email").eq("is_imported", true).not("contact_email", "is", null).order("id").range(from, to),
    MAX_VACANCY_ROWS * 3,
  );
  const parsed: string[] = [];
  const seen = new Set<string>();
  for (const v of vacancies) for (const e of emailList(v.contact_email)) {
    const k = e.toLowerCase();
    if (!seen.has(k)) { seen.add(k); parsed.push(k); }
  }
  return parsed;
}

/** Approved crewing leads (lib/crewingLeads.ts), oldest first; none before the migration. */
async function approvedLeadEmails(db: Db): Promise<string[]> {
  const { data, error } = await db.from("crewing_leads").select("email").eq("status", "approved").order("decided_at", { ascending: true }).limit(5000);
  if (error) return [];
  return (data ?? []).map((r: { email: string }) => r.email.toLowerCase());
}

/** Addresses with an account or on a company profile, their non-free domains, and everyone a partner letter already reached. */
export async function knownContacts(db: Db): Promise<{ registered: Set<string>; registeredDomains: Set<string>; reached: Set<string> }> {
  const registered = new Set<string>();
  for (let page = 1; page <= 100; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw new Error(error.message);
    for (const u of data.users) if (u.email) registered.add(u.email.trim().toLowerCase());
    if (data.users.length < 1000) break;
  }
  const companies = await pageAll<{ emails: string[] | null }>(
    (from, to) => db.from("companies").select("emails").order("id").range(from, to),
    MAX_USER_ROWS,
  );
  for (const c of companies) for (const e of c.emails ?? []) if (e?.includes("@")) registered.add(e.trim().toLowerCase());
  const registeredDomains = new Set([...registered].map(domainOf).filter((d) => !FREE_PROVIDERS.has(d)));

  const reached = new Set<string>();
  const outreach = await pageAll<{ email: string }>(
    (from, to) => db.from("outreach_log").select("email").order("email").range(from, to),
  );
  for (const r of outreach) if (r.email) reached.add(r.email.toLowerCase());
  const letters = await pageAll<{ to_email: string }>(
    (from, to) => db.from("email_log").select("to_email").like("kind", "%partner%").eq("ok", true).order("id").range(from, to),
  );
  for (const r of letters) if (r.to_email) reached.add(r.to_email.toLowerCase());
  return { registered, registeredDomains, reached };
}

/**
 * Every address the lead search must not offer again: the vacancies' crewing
 * e-mails, accounts and profiles, partner letters already sent, and every lead
 * on file (rejected included). Domains are the non-free ones among them.
 */
export async function knownForLeads(db: Db): Promise<{ emails: Set<string>; domains: Set<string> }> {
  const { registered, reached } = await knownContacts(db);
  const emails = new Set<string>([...registered, ...reached, ...(await vacancyEmails(db))]);
  const leads = await pageAll<{ email: string }>(
    (from, to) => db.from("crewing_leads").select("email").order("email").range(from, to),
  ).catch(() => []);
  for (const l of leads) emails.add(l.email.toLowerCase());
  const domains = new Set([...emails].map(domainOf).filter((d) => !FREE_PROVIDERS.has(d)));
  return { emails, domains };
}

export async function outreachRecipients(db: Db): Promise<string[]> {
  // The vacancies' crewing e-mails first, then the crewing leads the admin
  // approved on /admin/verifications.
  const seen = new Set<string>();
  const parsed = [...(await vacancyEmails(db)), ...(await approvedLeadEmails(db))].filter((e) => !seen.has(e) && !!seen.add(e));
  const { registered, registeredDomains, reached } = await knownContacts(db);
  return parsed.filter((e) => {
    const d = domainOf(e);
    return d !== "seajobs.pro" && !registered.has(e) && !registeredDomains.has(d) && !reached.has(e);
  });
}

/** The letter's figures, read once per run. A failed read is null, and the letter leaves it out. */
export async function outreachFigures(db: Db): Promise<OutreachFigures> {
  const out: OutreachFigures = { liveVacancies: null, liveCompanies: null, vacancyViewsPerDay: null, newSeafarersPerDay: null };

  const { count, error } = await db.from("vacancies").select("id", { count: "exact", head: true }).eq("is_active", true);
  if (!error) out.liveVacancies = count;

  try {
    const live = await pageAll<{ company_id: string | null }>(
      (from, to) => db.from("vacancies").select("company_id").eq("is_active", true).order("id").range(from, to),
      MAX_VACANCY_ROWS,
    );
    out.liveCompanies = new Set(live.map((v) => v.company_id).filter(Boolean)).size;
  } catch { /* left out */ }

  // Views of the vacancies posted in the last 7 days, per day — a floor: older
  // vacancies are opened as well, and their views are not counted here.
  try {
    const since = new Date(Date.now() - 7 * 864e5).toISOString();
    const fresh = await pageAll<{ views_count: number | null }>(
      (from, to) => db.from("vacancies").select("views_count").gte("created_at", since).order("id").range(from, to),
      MAX_VACANCY_ROWS,
    );
    out.vacancyViewsPerDay = Math.floor(fresh.reduce((s, v) => s + (v.views_count ?? 0), 0) / 7);
  } catch { /* left out */ }

  // New seafarers a day: the six full Kyiv days before today (today is partial).
  try {
    const pulse = await getSignupPulse();
    if (pulse) out.newSeafarersPerDay = Math.floor(pulse.days.slice(0, 6).reduce((s, d) => s + d.n, 0) / 6);
  } catch { /* left out */ }

  return out;
}
