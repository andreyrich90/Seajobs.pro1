import type { SupabaseClient } from "@supabase/supabase-js";
import { botLang, channelDigest, channelId, jobsUrl, telegramConfigured, tgSend, TG_COPY, type TgVacancy } from "@/lib/telegramBot";
import { isQuiet } from "@/lib/publishQueue";

// The public vacancy channel: every posting that goes live on the site reaches
// it — in digests, not one by one (the owner's wish, 12 December 2026: about
// 43 posts a day read as spam).
//
// Nothing posts at publish time any more. `api/cron/telegram-channel` runs every
// 15 minutes and sends one message listing the vacancies not yet in the channel
// once DIGEST_MIN have gathered or the oldest has waited DIGEST_WAIT_H hours,
// never more than DIGEST_MAX in one message and nothing between 23:00 and 08:00
// Kyiv. `vacancies.telegram_message_id` (the digest's message id, shared by all
// the vacancies in it) is the interlock: set on success, so nothing is posted
// twice.

/* eslint-disable @typescript-eslint/no-explicit-any */
type Admin = SupabaseClient<any, any, any>;

const SELECT =
  "id, title, rank, vessel_type, salary_from, salary_to, salary_period, currency, contract_duration, joining_date, created_at, companies(name)";

/** A digest goes out once this many vacancies are waiting… */
export const DIGEST_MIN = 7;
/** …or once the oldest of them has waited this long. */
export const DIGEST_WAIT_H = 3;
/** At most this many vacancies in one message. */
export const DIGEST_MAX = 10;
/** At most this many messages a run (the morning after a quiet night). */
export const DIGESTS_PER_RUN = 3;

type Pending = TgVacancy & { created_at: string };

/**
 * Sizes for the digests to send now from `n` waiting vacancies, or none when
 * nothing is due. A backlog is split evenly — 12 go out as 6 + 6, not 10 + 2.
 * Pure, so it can be checked without a database.
 */
export function planDigests(n: number, oldestWaitMs: number): number[] {
  if (n === 0) return [];
  if (n < DIGEST_MIN && oldestWaitMs < DIGEST_WAIT_H * 3_600_000) return [];
  const k = Math.min(n, DIGEST_MAX * DIGESTS_PER_RUN);
  const count = Math.ceil(k / DIGEST_MAX);
  const size = Math.ceil(k / count);
  const sizes: number[] = [];
  for (let left = k; left > 0; left -= size) sizes.push(Math.min(size, left));
  return sizes;
}

export type DigestRun = {
  digests: number;
  vacancies: number;
  pending: number;
  reason?: string;
};

/**
 * Sends whatever digests are due. `days` bounds how far back it looks (two by
 * default), so switching the channel on does not dump the whole board into it.
 * Never throws: a Telegram outage leaves the rows for the next run.
 */
export async function postChannelDigests(
  admin: Admin,
  opts: { days?: number; now?: Date } = {},
): Promise<DigestRun> {
  const now = opts.now ?? new Date();
  try {
    if (!telegramConfigured()) return { digests: 0, vacancies: 0, pending: 0, reason: "TELEGRAM_BOT_TOKEN not set" };
    const chat = channelId();
    if (!chat) return { digests: 0, vacancies: 0, pending: 0, reason: "TELEGRAM_CHANNEL_ID not set" };

    const since = new Date(now.getTime() - (opts.days ?? 2) * 864e5).toISOString();
    const { data, error } = await admin
      .from("vacancies")
      .select(SELECT)
      .is("telegram_message_id", null)
      .eq("is_active", true)
      .gte("created_at", since)
      // Oldest first: the channel then reads in the order things were posted.
      .order("created_at", { ascending: true })
      .limit(DIGEST_MAX * DIGESTS_PER_RUN + 20);
    if (error) return { digests: 0, vacancies: 0, pending: 0, reason: error.message };

    let pending = (data ?? []) as unknown as Pending[];
    if (isQuiet(now)) return { digests: 0, vacancies: 0, pending: pending.length, reason: "night in Kyiv" };

    const oldest = pending[0] ? now.getTime() - new Date(pending[0].created_at).getTime() : 0;
    const sizes = planDigests(pending.length, oldest);
    if (!sizes.length) return { digests: 0, vacancies: 0, pending: pending.length, reason: "not due yet" };

    const lang = botLang();
    let digests = 0;
    let vacancies = 0;
    for (const [i, size] of sizes.entries()) {
      // Telegram throttles posts to one channel; a pause between them is enough.
      if (i > 0) await new Promise((r) => setTimeout(r, 3500));
      const { text, used } = channelDigest(pending.slice(0, size), lang);
      const sent = await tgSend(chat, text, { buttonText: TG_COPY[lang].allJobs, buttonUrl: jobsUrl(lang) });
      if (!sent.ok) {
        console.error("[telegram-channel] digest failed:", sent.error);
        return { digests, vacancies, pending: pending.length, reason: sent.error };
      }
      const ids = pending.slice(0, used).map((v) => v.id);
      await admin.from("vacancies").update({ telegram_message_id: sent.result.message_id }).in("id", ids);
      digests++;
      vacancies += used;
      pending = pending.slice(used);
    }
    return { digests, vacancies, pending: pending.length };
  } catch (e) {
    const reason = e instanceof Error ? e.message : "unknown error";
    console.error("[telegram-channel] digest failed:", reason);
    return { digests: 0, vacancies: 0, pending: 0, reason };
  }
}
