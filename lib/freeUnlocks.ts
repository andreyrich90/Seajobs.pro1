import type { SupabaseClient } from "@supabase/supabase-js";
import { FREE_COMPANY_UNLOCKS_PER_WEEK, FREE_UNLOCKS_PER_WEEK } from "@/lib/subscription";
import { hasToolAccess } from "@/lib/subscriptionAccess";
import { kyivToInstant, kyivWall } from "@/lib/publishQueue";
import type { FreeGuard } from "@/lib/freeGuard";

// The free tier under the seafarer subscription: one vacancy and one company
// page a week (three vacancies until 14 December 2026).
//
// A seafarer without a subscription presses "open this vacancy" and spends the
// week's free vacancy; the vacancy then shows the agency's e-mail and phone
// and may be applied to, through the portal or from their own mailbox. It
// stays open for that seafarer for good — coming back to it, or applying a
// day later, costs nothing. Opening is a button, never a page view: browsing
// the board must not use the week up.
//
// The week starts on Monday at 00:00 Kyiv time, like everything else on the
// site that has a calendar. Rows live in `contact_unlocks`
// (20261027000000_contact_unlocks.sql), written only here, with the service
// role. A missing table reads as "nothing opened, nothing can be" — the free
// tier is then closed and the subscription still works.
//
// The company half works the same way over `company_contact_unlocks`
// (20261214020000_company_contact_unlocks.sql): pressing "open contacts" on a
// crewing company's page spends the week's free company and shows its phones,
// e-mails and contact people for good.
//
// One person, one free open — not one per e-mail address (18 December 2026).
// Every free open stores a salted hash of the network address and the
// browser's random device id (lib/freeGuard.ts, lib/deviceId.ts). A free open
// is refused (`shared`) when another account already used a free open of
// either kind this week from the same device, or from the same network — the
// network rule allows FREE_ACCOUNTS_PER_NETWORK accounts, so two seafarers on
// one ship's Wi-Fi are told to subscribe rather than silently counted as one.
// Refusals land in `free_unlock_refusals` for /admin/subscriptions.
//
// Both kinds of free open need a profile that names a person — first name,
// last name, phone and rank (lib/profileGate.ts). The routes check it before
// spending one: an account that is only an e-mail address gets the contacts
// only after saying who it is.

/* eslint-disable @typescript-eslint/no-explicit-any */
type Db = SupabaseClient<any, any, any>;

export type FreeState = {
  limit: number;
  used: number;
  left: number;
  /** When the next week's free opens arrive: Monday 00:00 Kyiv, as ISO. */
  resetsAt: string;
};

/** The Kyiv week `now` falls in: from Monday 00:00 to the next Monday 00:00. */
export function kyivWeek(now: Date): { start: Date; next: Date } {
  const w = kyivWall(now);
  const sinceMonday = (new Date(Date.UTC(w.y, w.m - 1, w.d)).getUTCDay() + 6) % 7;
  // Stepped on the calendar date, not by subtracting hours: a week with a
  // clock change is not 168 hours long.
  const at = (offsetDays: number) => {
    const day = new Date(Date.UTC(w.y, w.m - 1, w.d - sinceMonday + offsetDays));
    return kyivToInstant({ y: day.getUTCFullYear(), m: day.getUTCMonth() + 1, d: day.getUTCDate(), h: 0, mi: 0 });
  };
  return { start: at(0), next: at(7) };
}

export async function freeState(db: Db, seafarerId: string, now = new Date()): Promise<FreeState> {
  const { start, next } = kyivWeek(now);
  const { count, error } = await db
    .from("contact_unlocks")
    .select("id", { count: "exact", head: true })
    .eq("seafarer_id", seafarerId)
    .gte("created_at", start.toISOString());
  if (error) console.error("[free-unlocks] count", error.message);
  // An unreadable table must not hand out free unlocks it cannot record.
  const used = error ? FREE_UNLOCKS_PER_WEEK : count ?? 0;
  return {
    limit: FREE_UNLOCKS_PER_WEEK,
    used,
    left: Math.max(0, FREE_UNLOCKS_PER_WEEK - used),
    resetsAt: next.toISOString(),
  };
}

/** Accounts that may use free opens from one network in one week. */
export const FREE_ACCOUNTS_PER_NETWORK = 1;

export type SharedUse = { reason: "device" | "network"; other: string };

/**
 * Has another account used a free open this week from this device or this
 * network? Reads both tables, so the company half cannot be used to dodge the
 * vacancy one. A read that fails lets the open through — the profile and the
 * weekly count still hold.
 */
export async function sharedFreeUse(db: Db, seafarerId: string, guard: FreeGuard, now = new Date()): Promise<SharedUse | null> {
  if (!guard.ipHash && !guard.deviceId) return null;
  const since = kyivWeek(now).start.toISOString();
  const or = [guard.deviceId && `device_id.eq.${guard.deviceId}`, guard.ipHash && `ip_hash.eq.${guard.ipHash}`].filter(Boolean).join(",");
  const rows: { seafarer_id: string; device_id: string | null; ip_hash: string | null }[] = [];
  for (const table of ["contact_unlocks", "company_contact_unlocks"]) {
    const { data, error } = await db
      .from(table)
      .select("seafarer_id, device_id, ip_hash")
      .neq("seafarer_id", seafarerId)
      .gte("created_at", since)
      .or(or)
      .limit(50);
    if (error) { console.error("[free-unlocks] shared", table, error.message); continue; }
    rows.push(...(data ?? []));
  }
  const byDevice = guard.deviceId ? rows.find((r) => r.device_id === guard.deviceId) : undefined;
  if (byDevice) return { reason: "device", other: byDevice.seafarer_id };
  if (guard.ipHash) {
    const others = [...new Set(rows.filter((r) => r.ip_hash === guard.ipHash).map((r) => r.seafarer_id))];
    if (others.length >= FREE_ACCOUNTS_PER_NETWORK) return { reason: "network", other: others[0] };
  }
  return null;
}

async function logRefusal(db: Db, seafarerId: string, kind: "vacancy" | "company", targetId: string, guard: FreeGuard, shared: SharedUse) {
  const { error } = await db.from("free_unlock_refusals").insert({
    seafarer_id: seafarerId, other_seafarer_id: shared.other, kind, target_id: targetId,
    reason: shared.reason, ip_hash: guard.ipHash, device_id: guard.deviceId,
  });
  if (error) console.error("[free-unlocks] refusal log", error.message);
}

export type UnlockResult = { ok: boolean; state: FreeState; shared?: SharedUse["reason"] };

export async function isUnlocked(db: Db, seafarerId: string, vacancyId: string): Promise<boolean> {
  const { data, error } = await db
    .from("contact_unlocks")
    .select("id")
    .eq("seafarer_id", seafarerId)
    .eq("vacancy_id", vacancyId)
    .limit(1);
  if (error) return false;
  return (data?.length ?? 0) > 0;
}

/**
 * Spend one of the week's free unlocks on a vacancy. Opening one already open
 * succeeds and spends nothing. Two presses landing together could both pass
 * the count and open a second; that is cheaper than a lock, and the unique
 * key still stops the same vacancy being counted twice.
 */
export async function unlockVacancy(
  db: Db,
  seafarerId: string,
  vacancyId: string,
  guard: FreeGuard,
): Promise<UnlockResult> {
  if (await isUnlocked(db, seafarerId, vacancyId)) return { ok: true, state: await freeState(db, seafarerId) };
  const before = await freeState(db, seafarerId);
  if (before.left <= 0) return { ok: false, state: before };
  const shared = await sharedFreeUse(db, seafarerId, guard);
  if (shared) {
    await logRefusal(db, seafarerId, "vacancy", vacancyId, guard, shared);
    return { ok: false, state: before, shared: shared.reason };
  }
  const { error } = await db.from("contact_unlocks").insert({
    seafarer_id: seafarerId, vacancy_id: vacancyId, ip_hash: guard.ipHash, device_id: guard.deviceId,
  });
  if (error && error.code !== "23505") {
    console.error("[free-unlocks] insert", error.message);
    return { ok: false, state: before };
  }
  return { ok: true, state: await freeState(db, seafarerId) };
}

/**
 * May this seafarer act on this vacancy — see its contacts, apply to it, write
 * to it from their own mailbox: a subscription (or nothing on sale yet), this
 * vacancy opened with a free unlock, or an admin. Admins pass here as they do
 * in api/vacancy-contact: the page showed the owner the contacts and the apply
 * window, and the mailbox route then refused to mint the CV link.
 */
export async function mayUseVacancy(db: Db, seafarerId: string, vacancyId: string): Promise<boolean> {
  if (await hasToolAccess(db, seafarerId)) return true;
  if (await isUnlocked(db, seafarerId, vacancyId)) return true;
  const { data: profile } = await db.from("profiles").select("is_admin").eq("id", seafarerId).maybeSingle();
  return !!profile?.is_admin;
}

// ── Company pages ──────────────────────────────────────────────────────────

export async function companyFreeState(db: Db, seafarerId: string, now = new Date()): Promise<FreeState> {
  const { start, next } = kyivWeek(now);
  const { count, error } = await db
    .from("company_contact_unlocks")
    .select("id", { count: "exact", head: true })
    .eq("seafarer_id", seafarerId)
    .gte("created_at", start.toISOString());
  if (error) console.error("[free-unlocks] company count", error.message);
  const used = error ? FREE_COMPANY_UNLOCKS_PER_WEEK : count ?? 0;
  return {
    limit: FREE_COMPANY_UNLOCKS_PER_WEEK,
    used,
    left: Math.max(0, FREE_COMPANY_UNLOCKS_PER_WEEK - used),
    resetsAt: next.toISOString(),
  };
}

export async function isCompanyUnlocked(db: Db, seafarerId: string, companyId: string): Promise<boolean> {
  const { data, error } = await db
    .from("company_contact_unlocks")
    .select("id")
    .eq("seafarer_id", seafarerId)
    .eq("company_id", companyId)
    .limit(1);
  if (error) return false;
  return (data?.length ?? 0) > 0;
}

/** Spend the week's free company on this company's contacts; as unlockVacancy. */
export async function unlockCompany(
  db: Db,
  seafarerId: string,
  companyId: string,
  guard: FreeGuard,
): Promise<UnlockResult> {
  if (await isCompanyUnlocked(db, seafarerId, companyId)) {
    return { ok: true, state: await companyFreeState(db, seafarerId) };
  }
  const before = await companyFreeState(db, seafarerId);
  if (before.left <= 0) return { ok: false, state: before };
  const shared = await sharedFreeUse(db, seafarerId, guard);
  if (shared) {
    await logRefusal(db, seafarerId, "company", companyId, guard, shared);
    return { ok: false, state: before, shared: shared.reason };
  }
  const { error } = await db.from("company_contact_unlocks").insert({
    seafarer_id: seafarerId, company_id: companyId, ip_hash: guard.ipHash, device_id: guard.deviceId,
  });
  if (error && error.code !== "23505") {
    console.error("[free-unlocks] company insert", error.message);
    return { ok: false, state: before };
  }
  return { ok: true, state: await companyFreeState(db, seafarerId) };
}
