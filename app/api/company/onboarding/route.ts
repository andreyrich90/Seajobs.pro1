import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { isFreeMail } from "@/lib/freeMail";
import { esc, SITE, tgSendAdmins } from "@/lib/telegramBot";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// A company's first step (20261209000000_company_onboarding.sql).
//
//   GET  → { onboarded, status, note } for the caller's company — what the
//          cabinet shows: the form, the "under review" notice, or nothing.
//          On the first visit it saves the details a company typed on the
//          register page (user_metadata.company), as POST would.
//   POST → the onboarding form. Saved with the service role, because the
//          review fields are closed to the browser (guard_company_access).
//          Every new company is pending (the owner's rule, 9 December 2026):
//          no publishing and no seafarer search until an admin approves it,
//          and the admin chats are told. A free mailbox (lib/freeMail.ts) is
//          only flagged in that message. A company already approved stays
//          approved when it re-submits.
//
// The caller is re-derived from the bearer token.

const NO_STORE = { "Cache-Control": "no-store" };

function db() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
}

async function caller(req: Request) {
  const sb = db();
  if (!sb) return { sb: null, user: null, role: null };
  const token = req.headers.get("authorization")?.replace(/^Bearer /, "");
  if (!token) return { sb, user: null, role: null };
  const { data: { user } } = await sb.auth.getUser(token);
  if (!user) return { sb, user: null, role: null };
  const { data: p } = await sb.from("profiles").select("role").eq("id", user.id).maybeSingle();
  return { sb, user, role: (p?.role as string | undefined) ?? null };
}

const clean = (v: unknown, max = 300) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function GET(req: Request) {
  const { sb, user, role } = await caller(req);
  if (!sb) return NextResponse.json({ ok: false, error: "Server not configured" }, { status: 503, headers: NO_STORE });
  if (!user) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401, headers: NO_STORE });
  if (role !== "company") return NextResponse.json({ ok: true, company: false }, { headers: NO_STORE });
  const pick = "name, location, phones, contact_person, website, registry_no, social_url, description, onboarded_at, access_status, access_note";
  let { data } = await sb.from("companies").select(pick).eq("id", user.id).maybeSingle();
  // A company that registered with e-mail and password typed its details on
  // the register page; they wait in the account's metadata until there is a
  // session. Saved here on the first visit, so the form is not asked twice.
  const fromSignup = (user.user_metadata as Record<string, unknown> | undefined)?.company;
  if (!data?.onboarded_at && fromSignup && typeof fromSignup === "object") {
    const f = readForm(fromSignup as Record<string, unknown>);
    if (!formError(f) && !("error" in await saveForm(sb, user, f))) {
      ({ data } = await sb.from("companies").select(pick).eq("id", user.id).maybeSingle());
    }
  }
  return NextResponse.json({
    ok: true,
    company: true,
    onboarded: !!data?.onboarded_at,
    status: (data?.access_status as string | undefined) ?? "pending",
    note: (data?.access_note as string | null | undefined) ?? null,
    // What the form starts from, for a company that already typed something.
    draft: data ? {
      name: data.name ?? "", country: data.location ?? "", phone: (data.phones as string[] | null)?.[0] ?? "",
      contact: data.contact_person ?? "", website: data.website ?? "", registry: data.registry_no ?? "",
      social: data.social_url ?? "", about: data.description ?? "",
    } : fromSignup && typeof fromSignup === "object" ? readForm(fromSignup as Record<string, unknown>) : null,
  }, { headers: NO_STORE });
}

type Form = { name: string; country: string; phone: string; contact: string; website: string; registry: string; social: string; about: string };
type Db = NonNullable<ReturnType<typeof db>>;
type User = { id: string; email?: string | null };

function readForm(b: Record<string, unknown> | null | undefined): Form {
  return {
    name: clean(b?.name, 120), country: clean(b?.country, 120), phone: clean(b?.phone, 40),
    contact: clean(b?.contact, 120), website: clean(b?.website, 200), registry: clean(b?.registry, 80),
    social: clean(b?.social, 200), about: clean(b?.about, 2000),
  };
}

/** The same rules as the form in CompanyGate and on the register page. */
function formError(f: Form): string | null {
  if (f.name.length < 2 || !f.country || !f.contact) return "REQUIRED";
  if ((f.phone.match(/\d/g) ?? []).length < 7) return "PHONE";
  if (f.about.length < 20) return "ABOUT";
  if (!f.website && !f.registry && !f.social) return "ONE_OF";
  return null;
}

async function saveForm(sb: Db, user: User, f: Form): Promise<{ status: string } | { error: string }> {
  const { data: existing } = await sb.from("companies")
    .select("phones, crew_managers, access_status, onboarded_at").eq("id", user.id).maybeSingle();
  const free = isFreeMail(user.email);
  // Approved stays approved (grandfathered or decided by an admin); everyone
  // else waits for an admin, whatever their mailbox.
  const status = existing?.access_status === "approved" ? "approved" : "pending";
  const phones = [f.phone, ...((existing?.phones as string[] | null) ?? []).filter((p) => p.trim() && p.trim() !== f.phone)];
  const managers = (existing?.crew_managers as unknown[] | null)?.length
    ? existing!.crew_managers
    : [{ name: f.contact, department: "", phone: f.phone, email: user.email ?? "" }];

  const { error } = await sb.from("companies").upsert({
    id: user.id,
    name: f.name,
    location: f.country,
    phones,
    crew_managers: managers,
    contact_person: f.contact,
    website: f.website || null,
    registry_no: f.registry || null,
    social_url: f.social || null,
    description: f.about,
    onboarded_at: new Date().toISOString(),
    access_status: status,
    updated_at: new Date().toISOString(),
  });
  if (error) {
    console.error("[onboarding]", error.message);
    return { error: "SAVE_FAILED" };
  }

  // A new company the admin has to look at: tell the admin chats. Best-effort.
  if (status === "pending" && existing?.access_status !== "pending") {
    const line = (label: string, v: string) => (v ? `${label}: ${esc(v)}` : null);
    try {
      await tgSendAdmins([
        "🏢 <b>Нова компанія на перевірці</b>", "",
        `<b>${esc(f.name)}</b> — ${esc(f.country)}`,
        `✉️ ${esc(user.email ?? "")}${free ? " (публічна пошта)" : ""}`, `📞 ${esc(f.phone)}`, `👤 ${esc(f.contact)}`,
        line("🌐 Сайт", f.website), line("📄 Реєстр/ліцензія", f.registry), line("🔗 Сторінка", f.social), "",
        esc(f.about.slice(0, 500)), "",
        "Поки не схвалите, компанія може лише готувати вакансії (неактивні): публікація й пошук моряків закриті.",
      ].filter((l) => l !== null).join("\n"), { buttonText: "Перевірити в адмінці", buttonUrl: `${SITE}/admin/verifications#companies` });
    } catch (e) {
      console.error("[onboarding] telegram", e instanceof Error ? e.message : e);
    }
  }
  return { status };
}

export async function POST(req: Request) {
  const { sb, user, role } = await caller(req);
  if (!sb) return NextResponse.json({ ok: false, error: "Server not configured" }, { status: 503 });
  if (!user) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  if (role !== "company") return NextResponse.json({ ok: false, error: "NOT_COMPANY" }, { status: 403 });

  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const f = readForm(b);
  const bad = formError(f);
  if (bad) return NextResponse.json({ ok: false, error: bad }, { status: 400 });
  const r = await saveForm(sb, user, f);
  if ("error" in r) return NextResponse.json({ ok: false, error: r.error }, { status: 500 });
  return NextResponse.json({ ok: true, status: r.status });
}
