import type { SupabaseClient } from "@supabase/supabase-js";
import { alertVesselOk } from "@/lib/vesselFilter";
import { sendEmail, sentTodayCount } from "@/lib/email";
import { alertMessage, botLang, telegramConfigured, tgSend, TG_COPY, vacancyUrl, type TgVacancy } from "@/lib/telegramBot";

// Job-alert fan-out for a newly posted vacancy. Shared by every path that puts
// a vacancy on the board: the company dashboard (via /api/notify) and the admin
// importer. It used to live inside /api/notify only, so imported vacancies —
// which is most of the board — never triggered a single alert.

// Resend's free tier allows 100 mails a day and the whole product shares it, so
// alerts get a slice rather than the lot. Subscribers skipped by the budget
// still get the in-app notification.
export const ALERT_DAILY_BUDGET = 50;
export const ALERT_PER_VACANCY_CAP = 25;

/**
 * Job-alert emails, paused.
 *
 * They are the one high-volume mail the site sends, and they compete for the
 * same daily quota as the mail that actually matters — a seafarer's CV on its
 * way to a crewing agency. Telegram now covers the same job instantly and for
 * free, so alerts go there and nowhere else for the time being.
 *
 * Nothing else changes: everyone who matches still gets the in-app
 * notification, and every other kind of email (applications, CVs, status
 * changes, messages, digests) is untouched.
 *
 * Flip this back to `true` to resume — it is the only switch.
 */
export const ALERT_EMAIL_ENABLED = false;

/* eslint-disable @typescript-eslint/no-explicit-any */
type Admin = SupabaseClient<any, any, any>;

type Alert = { seafarer_id: string; rank: string | null };

/**
 * Ranks are free text on both sides — a vacancy's rank comes from the screenshot
 * parser, an alert's from the seafarer's profile — so compare them on a
 * normalised form: lowercased, parenthetical qualifiers dropped, punctuation and
 * repeated spaces collapsed. "Master (Captain)" and "master" then agree.
 */
function normRank(s: string | null | undefined): string {
  return (s ?? "")
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/**
 * Does this vacancy match a subscriber's alert?
 *
 * Primary: the normalised ranks are equal. Fallback: when the parser could not
 * map the posting to a known rank at all (`rank` empty), look for the alert's
 * rank as a whole phrase in the title — that is how an "AB Excavator Operator"
 * posting still reaches its subscribers. The fallback needs a multi-word rank,
 * so a single common word like "cook" can never match half the board.
 */
export function alertMatchesVacancy(
  alertRank: string | null,
  vacancyRank: string | null,
  vacancyTitle: string | null,
): boolean {
  const a = normRank(alertRank);
  if (!a) return false;

  const v = normRank(vacancyRank);
  if (v) return v === a;

  if (a.split(" ").length < 2) return false;
  const title = normRank(vacancyTitle);
  return title === a || title.startsWith(`${a} `) || title.endsWith(` ${a}`) || title.includes(` ${a} `);
}

export type AlertResult = { matched: number; emailed: number; telegrammed: number; skipped: number };

type TelegramSubscriber = { seafarer_id: string; chat_id: number };

/**
 * Sends the alert over Telegram to every matched seafarer who linked their
 * account. Returns the set of ids that were reached, so the caller knows who
 * still needs another channel.
 *
 * A 403 means the seafarer blocked the bot or deleted the chat. The binding is
 * dropped rather than retried forever — from our side that is a silent
 * unsubscribe, and the next alert reaches them in-app only.
 */
async function dispatchTelegram(
  admin: Admin,
  vacancy: TgVacancy,
  seafarerIds: string[],
): Promise<Set<string>> {
  const reached = new Set<string>();
  if (!telegramConfigured() || seafarerIds.length === 0) return reached;

  const { data } = await admin
    .from("seafarer_telegram")
    .select("seafarer_id, chat_id")
    .in("seafarer_id", seafarerIds);

  const lang = botLang();
  const subs = (data ?? []) as TelegramSubscriber[];
  for (const [i, s] of subs.entries()) {
    // Telegram allows ~30 messages a second across all chats; pace well under.
    if (i > 0) await new Promise((r) => setTimeout(r, 60));

    const sent = await tgSend(s.chat_id, alertMessage(vacancy, lang), {
      buttonText: TG_COPY[lang].view,
      buttonUrl: vacancyUrl(vacancy, lang),
    });

    if (sent.ok) {
      reached.add(s.seafarer_id);
    } else if (sent.blocked) {
      await admin.from("seafarer_telegram").delete().eq("seafarer_id", s.seafarer_id);
    }
  }
  return reached;
}

/** Notifies every seafarer subscribed to this vacancy's rank. Never throws. */
export async function dispatchJobAlerts(admin: Admin, vacancyId: string): Promise<AlertResult> {
  const empty: AlertResult = { matched: 0, emailed: 0, telegrammed: 0, skipped: 0 };
  try {
    const { data: vacancy } = await admin
      .from("vacancies")
      .select(
        "id, title, rank, vessel_type, salary_from, salary_to, salary_period, currency, contract_duration, joining_date, companies(name)",
      )
      .eq("id", vacancyId)
      .single();
    if (!vacancy) return empty;

    // PostgREST caps a response at 1000 rows, and job_alerts holds one row per
    // subscribed seafarer — so an unpaged read would silently stop alerting
    // everyone past the thousandth subscriber, with nothing in the logs.
    const alerts: Alert[] = [];
    for (let from = 0; ; from += 1000) {
      const { data: page } = await admin
        .from("job_alerts")
        .select("seafarer_id, rank")
        .range(from, from + 999);
      const rows = (page ?? []) as Alert[];
      alerts.push(...rows);
      if (rows.length < 1000) break;
    }

    // One seafarer can follow several ranks, and a posting can satisfy more
    // than one of them — a "Master" vacancy matching both their Master and
    // their Master (Captain) alert. Without collapsing to one row per person
    // they would get the same vacancy twice: two in-app notifications, two
    // Telegram messages, two emails off a budget of fifty a day.
    const seen = new Set<string>();
    let matched = alerts.filter((a) => {
      if (seen.has(a.seafarer_id)) return false;
      if (!alertMatchesVacancy(a.rank, vacancy.rank, vacancy.title)) return false;
      seen.add(a.seafarer_id);
      return true;
    });
    if (matched.length === 0) return empty;

    // Vessel types (job_alert_vessels): a seafarer who chose some gets only
    // vacancies on those ships, or ones that name no ship. A missing table
    // reads as "no preference", so nothing is lost before the migration.
    const vesselText = `${vacancy.vessel_type ?? ""} ${vacancy.title}`;
    const prefs = new Map<string, string[]>();
    const ids = matched.map((a) => a.seafarer_id);
    for (let i = 0; i < ids.length; i += 200) {
      const { data: rows } = await admin
        .from("job_alert_vessels")
        .select("seafarer_id, vessel_key")
        .in("seafarer_id", ids.slice(i, i + 200));
      for (const r of (rows ?? []) as { seafarer_id: string; vessel_key: string }[]) {
        prefs.set(r.seafarer_id, [...(prefs.get(r.seafarer_id) ?? []), r.vessel_key]);
      }
    }
    matched = matched.filter((a) => alertVesselOk(prefs.get(a.seafarer_id) ?? [], vesselText));
    if (matched.length === 0) return empty;

    const companyName =
      (vacancy.companies as unknown as { name: string | null } | null)?.name ?? "A company";
    const rankLabel = vacancy.rank?.trim() || vacancy.title;

    // In-app notifications go to everyone who matched — they cost nothing.
    await admin.from("notifications").insert(
      matched.map((a) => ({
        user_id: a.seafarer_id,
        type: "new_vacancy",
        title: "New Job Match",
        body: `${companyName} posted a new ${rankLabel} position: "${vacancy.title}"`,
        link: `/jobs/${vacancyId}`,
      })),
    );

    // Telegram first, and to everyone who linked: it is instant, free, and
    // unmetered, so each seafarer it reaches leaves one more slot in the daily
    // email budget for someone who has not connected a Telegram account.
    const reached = await dispatchTelegram(
      admin,
      vacancy as unknown as TgVacancy,
      matched.map((a) => a.seafarer_id),
    );

    // Everyone Telegram could not reach. While ALERT_EMAIL_ENABLED is off they
    // get the in-app notification and nothing else.
    const byEmail = matched.filter((a) => !reached.has(a.seafarer_id));

    if (!ALERT_EMAIL_ENABLED) {
      if (byEmail.length > 0) {
        console.info(
          `[job-alerts] "${vacancy.title}": ${reached.size}/${matched.length} reached on Telegram; ${byEmail.length} have no Telegram and job-alert email is paused (in-app notifications went to all).`,
        );
      }
      return { matched: matched.length, emailed: 0, telegrammed: reached.size, skipped: byEmail.length };
    }

    // Email only within the daily budget, and only to those Telegram missed.
    const alreadySent = await sentTodayCount("new_vacancy");
    const remainingToday =
      alreadySent === null
        ? ALERT_PER_VACANCY_CAP // can't read the log → fall back to the per-vacancy cap
        : Math.max(0, ALERT_DAILY_BUDGET - alreadySent);
    const quota = Math.min(ALERT_PER_VACANCY_CAP, remainingToday);

    const recipients = byEmail.slice(0, quota);
    const skipped = byEmail.length - recipients.length;
    if (skipped > 0) {
      console.warn(
        `[job-alerts] "${vacancy.title}": ${reached.size}/${matched.length} reached on Telegram, emailed ${recipients.length}/${byEmail.length} of the rest — ${skipped} skipped to stay within the daily alert budget (in-app notifications still went to all).`,
      );
    }

    for (const a of recipients) {
      const { data: { user } } = await admin.auth.admin.getUserById(a.seafarer_id);
      if (!user?.email) continue;
      await sendEmail({
        to: user.email,
        subject: `New ${rankLabel} job: "${vacancy.title}"`,
        kind: "new_vacancy",
        html: `<p>Hello,</p>
<p><strong>${companyName}</strong> posted a new <strong>${rankLabel}</strong> position:</p>
<p style="font-size:18px"><strong>${vacancy.title}</strong></p>
<p><a href="https://seajobs.pro/jobs/${vacancyId}" style="background:#c9a227;color:#000;padding:10px 20px;border-radius:6px;text-decoration:none;font-weight:bold;">View Vacancy →</a></p>
<hr style="margin:24px 0;border:none;border-top:1px solid #eee"/>
<p style="color:#999;font-size:12px;">You receive this because you set up a job alert for <strong>${a.rank ?? rankLabel}</strong> on SeaJobs.pro. <a href="https://seajobs.pro/seafarer/dashboard">Manage alerts →</a></p>`,
      });
    }

    return { matched: matched.length, emailed: recipients.length, telegrammed: reached.size, skipped };
  } catch (e) {
    // An alert failure must never fail the import or the vacancy creation.
    console.error("[job-alerts] dispatch failed:", e instanceof Error ? e.message : e);
    return empty;
  }
}
