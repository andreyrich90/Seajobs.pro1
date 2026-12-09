import { NextResponse } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { sendEmail } from "@/lib/email";
import { brevoConfigured, brevoSend } from "@/lib/brevo";
import { companyLang } from "@/lib/partners";
import { onboardingCopy } from "@/lib/companyOnboardingCopy";
import { emailShell } from "@/lib/emailShell";
import { pageAll, MAX_USER_ROWS } from "@/lib/pageAll";

export const runtime = "nodejs";
export const maxDuration = 120;

// New companies, from the admin's side (/admin/verifications, "Новые компании").
//
//   GET                             — companies waiting for review (free
//                                     mailbox, onboarding filled), and the
//                                     count of empty company accounts.
//   POST {action:"decide", id, decision:"approve"|"reject", note}
//                                   — sets companies.access_status, tells the
//                                     company in the bell and by e-mail.
//   POST {action:"remind", send}    — empty company accounts (no onboarding,
//                                     no vacancies) older than 3 days and never
//                                     reminded: one letter from news@ through
//                                     Brevo (kind brevo_company_reminder),
//                                     which also tells a seafarer how to switch.
//   POST {action:"cleanup", send}   — deletes empty company accounts older than
//                                     30 days that were reminded at least 7 days
//                                     ago. Nothing is deleted without `send`.
//
// An empty account: role company, no onboarded companies row, no vacancies, no
// Partner documents, no conversations.

const REMIND_KIND = "brevo_company_reminder";
const REMIND_AFTER_DAYS = 3;
const DELETE_AFTER_DAYS = 30;
const DELETE_GRACE_DAYS = 7;
const REMIND_MAX = 100;

/* eslint-disable @typescript-eslint/no-explicit-any */
type Db = SupabaseClient<any, any, any>;

async function adminCaller(req: Request): Promise<{ db: Db } | NextResponse> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return NextResponse.json({ ok: false, error: "Server not configured" }, { status: 503 });
  const db = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
  const token = req.headers.get("authorization")?.replace(/^Bearer /, "");
  if (!token) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  const { data: { user } } = await db.auth.getUser(token);
  if (!user) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  const { data: p } = await db.from("profiles").select("is_admin").eq("id", user.id).maybeSingle();
  if (!p?.is_admin) return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
  return { db };
}

async function emailsById(db: Db): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  for (let page = 1; page <= 100; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw new Error(error.message);
    for (const u of data.users) if (u.email) out.set(u.id, u.email.toLowerCase());
    if (data.users.length < 1000) break;
  }
  return out;
}

type Empty = { id: string; created_at: string; email: string | null; reminded_at: string | null };

/** Company accounts that never onboarded and own nothing. */
async function emptyAccounts(db: Db): Promise<Empty[]> {
  const profiles = await pageAll<{ id: string; created_at: string; is_admin: boolean | null }>(
    (from, to) => db.from("profiles").select("id, created_at, is_admin").eq("role", "company").order("id").range(from, to),
    MAX_USER_ROWS,
  );
  const ids = new Set(profiles.filter((p) => !p.is_admin).map((p) => p.id));
  const drop = async (q: PromiseLike<{ data: { id?: string; company_id?: string }[] | null }>, key: "id" | "company_id") => {
    const { data } = await q;
    for (const r of data ?? []) ids.delete(String(r[key]));
  };
  await drop(db.from("companies").select("id").not("onboarded_at", "is", null), "id");
  const owners = await pageAll<{ company_id: string }>(
    (from, to) => db.from("vacancies").select("company_id").not("company_id", "is", null).order("id").range(from, to),
    MAX_USER_ROWS,
  );
  for (const o of owners) ids.delete(o.company_id);
  await drop(db.from("company_verifications").select("company_id"), "company_id");
  await drop(db.from("conversations").select("company_id"), "company_id");

  const emails = await emailsById(db);
  const { data: reminded } = await db.from("email_log").select("to_email, created_at").eq("kind", REMIND_KIND).eq("ok", true);
  const remindedAt = new Map((reminded ?? []).map((r) => [String(r.to_email).toLowerCase(), r.created_at as string]));
  return profiles
    .filter((p) => ids.has(p.id))
    .map((p) => {
      const email = emails.get(p.id) ?? null;
      return { id: p.id, created_at: p.created_at, email, reminded_at: email ? remindedAt.get(email) ?? null : null };
    });
}

const daysAgo = (iso: string) => (Date.now() - new Date(iso).getTime()) / 86_400_000;

export async function GET(req: Request) {
  const who = await adminCaller(req);
  if (who instanceof NextResponse) return who;
  const { db } = who;
  const { data: rows, error } = await db.from("companies")
    .select("id, name, location, phones, contact_person, website, registry_no, social_url, description, onboarded_at, access_status, access_note")
    .in("access_status", ["pending", "rejected"])
    .not("onboarded_at", "is", null)
    .order("onboarded_at", { ascending: false })
    .limit(200);
  if (error) return NextResponse.json({ ok: false, error: error.message, unavailable: true });
  const items = [];
  for (const r of rows ?? []) {
    const { data } = await db.auth.admin.getUserById(r.id as string);
    items.push({ ...r, email: data?.user?.email ?? null });
  }
  let empty: Empty[] = [];
  try { empty = await emptyAccounts(db); } catch (e) { console.error("[company-access] empty", e instanceof Error ? e.message : e); }
  return NextResponse.json({
    ok: true,
    items,
    empty: {
      total: empty.length,
      toRemind: empty.filter((e) => e.email && !e.reminded_at && daysAgo(e.created_at) >= REMIND_AFTER_DAYS).length,
      toDelete: empty.filter((e) => e.reminded_at && daysAgo(e.created_at) >= DELETE_AFTER_DAYS && daysAgo(e.reminded_at) >= DELETE_GRACE_DAYS).length,
    },
  });
}

export async function POST(req: Request) {
  const who = await adminCaller(req);
  if (who instanceof NextResponse) return who;
  const { db } = who;
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const action = body?.action;

  if (action === "decide") {
    const id = String(body?.id ?? "");
    const approve = body?.decision === "approve";
    const note = typeof body?.note === "string" ? body.note.trim().slice(0, 1000) : "";
    const { data: co } = await db.from("companies").select("id, name, location").eq("id", id).maybeSingle();
    if (!co) return NextResponse.json({ ok: false, error: "not_found" }, { status: 404 });
    const { error } = await db.from("companies").update({
      access_status: approve ? "approved" : "rejected",
      access_note: approve ? null : note || null,
      access_decided_at: new Date().toISOString(),
    }).eq("id", id);
    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });

    const { data: u } = await db.auth.admin.getUserById(id);
    const email = u?.user?.email ?? null;
    const lang = companyLang(email, co.location as string | null);
    const c = onboardingCopy(lang);
    const name = (co.name as string | null) || "your company";
    // The bell, stored in English and re-worded per language by NotificationBell.
    await db.from("notifications").insert({
      user_id: id,
      type: approve ? "company_access_approved" : "company_access_rejected",
      title: approve ? "Your company is approved" : "We could not confirm your company",
      body: approve ? "Publishing vacancies, seafarer search and messages are open." : note ? `Reason: ${note}` : null,
      link: approve ? "/company/dashboard" : "/company/profile",
    });
    let mailed = false;
    if (email) {
      const prefix = lang === "en" ? "" : `/${lang}`;
      const html = emailShell(
        lang, "SeaJobs.pro",
        approve ? c.mailApprovedSubject : c.mailRejectedSubject,
        (approve ? c.mailApprovedBody : c.mailRejectedBody).replace("{name}", name) + (!approve && note ? `<br><br>${c.reason}: ${note.replace(/</g, "&lt;")}` : ""),
        [], c.mailCta, "", "partners@seajobs.pro",
        `https://seajobs.pro${prefix}/company/dashboard`,
      );
      const r = await sendEmail({ to: email, subject: approve ? c.mailApprovedSubject : c.mailRejectedSubject, html, kind: "company_access", replyTo: "partners@seajobs.pro" });
      mailed = r.ok;
    }
    return NextResponse.json({ ok: true, mailed });
  }

  if (action === "remind" || action === "cleanup") {
    const send = body?.send === true;
    let empty: Empty[];
    try { empty = await emptyAccounts(db); } catch (e) {
      return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : "read failed" }, { status: 500 });
    }

    if (action === "remind") {
      const due = empty.filter((e) => e.email && !e.reminded_at && daysAgo(e.created_at) >= REMIND_AFTER_DAYS);
      if (!send) return NextResponse.json({ ok: true, count: due.length });
      if (!brevoConfigured()) return NextResponse.json({ ok: false, error: "BREVO_API_KEY is not set" }, { status: 503 });
      let mailed = 0, failed = 0, stopped: string | null = null;
      for (const e of due.slice(0, REMIND_MAX)) {
        const lang = companyLang(e.email, null);
        const c = onboardingCopy(lang);
        const prefix = lang === "en" ? "" : `/${lang}`;
        const html = emailShell(
          lang, "SeaJobs.pro", c.remindSubject, `${c.remindBody}<br><br>${c.remindSeafarer}`,
          [], c.remindCta, "", "partners@seajobs.pro", `https://seajobs.pro${prefix}/company/dashboard`,
        );
        const r = await brevoSend({ to: { email: e.email! }, subject: c.remindSubject, html, tags: ["company-reminder"] });
        await db.from("email_log").insert({
          to_email: e.email, kind: REMIND_KIND, ok: r.ok,
          error: r.ok ? null : `HTTP ${r.status} ${typeof r.body === "string" ? r.body : JSON.stringify(r.body)}`.slice(0, 500),
        });
        if (r.ok) { mailed++; continue; }
        failed++;
        if ([401, 402, 403, 429].includes(r.status)) { stopped = `Brevo HTTP ${r.status}`; break; }
      }
      return NextResponse.json({ ok: true, mailed, failed, stopped, left: Math.max(0, due.length - mailed - failed) });
    }

    const due = empty.filter((e) => e.reminded_at && daysAgo(e.created_at) >= DELETE_AFTER_DAYS && daysAgo(e.reminded_at) >= DELETE_GRACE_DAYS);
    if (!send) return NextResponse.json({ ok: true, count: due.length });
    let deleted = 0, failed = 0;
    for (const e of due) {
      // profiles cascades to everything the account owns (an empty one owns
      // nothing but maybe a bare companies row and notifications).
      const { error: pErr } = await db.from("profiles").delete().eq("id", e.id);
      const { error: uErr } = await db.auth.admin.deleteUser(e.id);
      if (pErr || uErr) { failed++; console.error("[company-access] delete", e.id, pErr?.message ?? uErr?.message); }
      else deleted++;
    }
    return NextResponse.json({ ok: true, deleted, failed });
  }

  return NextResponse.json({ ok: false, error: "bad_action" }, { status: 400 });
}
