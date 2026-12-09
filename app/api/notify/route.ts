import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { sendEmail } from "@/lib/email";
import { buildCvHtml } from "@/lib/cvHtml";
import { dispatchJobAlerts } from "@/lib/jobAlerts";
import { postVacancyToChannel } from "@/lib/telegramFeed";
import { mayUseVacancy } from "@/lib/freeUnlocks";

function getAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  if (!url || !key) throw new Error("Missing Supabase env vars");
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isUuid = (v: unknown): v is string => typeof v === "string" && UUID_RE.test(v);

// Job alerts are the only fan-out here: one email per subscriber per vacancy.
// Left uncapped it could exhaust the provider's daily quota in a single
// Telegram import run (several vacancies × every subscriber for that rank),
// which would then silently drop the emails that actually matter — a CV on its
// way to a crewing agency. So alerts get a bounded share of the daily budget;
// the transactional emails below stay uncapped because they are low volume and
// must not be lost. Everyone still gets the in-app notification either way.

export async function POST(req: Request) {
  try {
    const admin = getAdmin();

    // ── Authenticate caller via their Supabase access token ──────────────────
    const authHeader = req.headers.get("authorization") ?? "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
    if (!token) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });

    const { data: { user: caller }, error: authErr } = await admin.auth.getUser(token);
    if (authErr || !caller) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const { type } = body;

    // ── A seafarer applied → notify the company ──────────────────────────────
    if (type === "application_received") {
      const { vacancyId, seafarerId } = body as { vacancyId: string; seafarerId: string };
      if (!isUuid(vacancyId) || !isUuid(seafarerId)) {
        return NextResponse.json({ ok: false, error: "Bad input" }, { status: 400 });
      }
      // The caller must be the seafarer who applied.
      if (caller.id !== seafarerId) {
        return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
      }
      // Applying comes with the subscription once one is on sale, or with this
      // vacancy opened as one of the week's free ones (lib/freeUnlocks.ts).
      if (!(await mayUseVacancy(admin, caller.id, vacancyId))) {
        return NextResponse.json({ ok: false, error: "SUBSCRIPTION_REQUIRED" }, { status: 403 });
      }
      // And an application must actually exist.
      const { data: appExists } = await admin
        .from("applications").select("id, cover_letter").eq("vacancy_id", vacancyId).eq("seafarer_id", seafarerId).maybeSingle();
      if (!appExists) return NextResponse.json({ ok: false }, { status: 404 });

      const { data: vacancy } = await admin
        .from("vacancies").select("title, company_id, is_imported").eq("id", vacancyId).single();
      if (!vacancy) return NextResponse.json({ ok: false }, { status: 404 });
      // Imported vacancies are answered from the seafarer's own mailbox; the
      // agency behind one has no account here and asked us for nothing.
      if (vacancy.is_imported) return NextResponse.json({ ok: false, error: "MAILBOX_ONLY" }, { status: 410 });

      const { data: { user: seafarerUser } } = await admin.auth.admin.getUserById(seafarerId);
      const cv = await buildCvHtml(admin, seafarerId, seafarerUser?.email ?? caller.email ?? null, appExists.cover_letter);

      await admin.from("notifications").insert({
        user_id: vacancy.company_id,
        type: "application_received",
        title: "New Application",
        body: `${cv.name} applied for "${vacancy.title}"`,
        link: "/company/applications",
      });

      // Recipients: the company's account email + any configured contact emails.
      const { data: companyRow } = await admin
        .from("companies").select("emails").eq("id", vacancy.company_id).single();
      const { data: { user: companyUser } } = await admin.auth.admin.getUserById(vacancy.company_id);

      const recipients = [
        ...(companyUser?.email ? [companyUser.email] : []),
        ...((companyRow?.emails ?? []) as string[]),
      ].filter((e, i, arr) => e && arr.indexOf(e) === i);

      const html =
        `<p>Hello,</p>
<p>You have a new candidate for <strong>${vacancy.title}</strong> on SeaJobs.pro. The full CV is below.</p>
${cv.html}
<p style="margin-top:14px;"><a href="https://seajobs.pro/company/applications">Reply in your SeaJobs.pro cabinet →</a></p>`;

      for (const to of recipients) {
        await sendEmail({
          to,
          subject: `New candidate for "${vacancy.title}" — ${cv.name}`,
          html,
          kind: "application_received",
        });
      }
      return NextResponse.json({ ok: true });
    }

    // ── Retired: SeaJobs.pro no longer mails CVs to imported vacancies ──────
    // An imported vacancy (Telegram collector, screenshot import) is answered
    // from the seafarer's own mailbox (api/cv-share + mailto:). We do not send
    // CVs from our address to agencies that never asked us for them. Only
    // vacancies a company posted from its own account go through the portal.
    if (type === "external_application") {
      return NextResponse.json({ ok: false, error: "MAILBOX_ONLY" }, { status: 410 });
    }

    // ── Company changed an application's status → notify the seafarer ─────────
    if (type === "status_changed") {
      const { applicationId, status } = body as { applicationId: string; status: string };
      if (!isUuid(applicationId) || !["viewed", "accepted", "rejected"].includes(status)) {
        return NextResponse.json({ ok: false, error: "Bad input" }, { status: 400 });
      }
      const { data: application } = await admin
        .from("applications")
        .select("seafarer_id, vacancies(title, company_id)")
        .eq("id", applicationId)
        .single();
      if (!application) return NextResponse.json({ ok: false }, { status: 404 });

      const vac = application.vacancies as unknown as { title: string; company_id: string } | null;
      // The caller must own the vacancy this application is for.
      if (!vac || caller.id !== vac.company_id) {
        return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
      }
      const vacancyTitle = vac.title ?? "a vacancy";

      await admin.from("notifications").insert({
        user_id: application.seafarer_id,
        type: "status_changed",
        title: `Application ${status}`,
        body: `Your application for "${vacancyTitle}" has been ${status}.`,
        link: "/seafarer/applications",
      });

      const { data: { user } } = await admin.auth.admin.getUserById(application.seafarer_id);
      if (user?.email) {
        await sendEmail({
          to: user.email,
          subject: `Application update: "${vacancyTitle}"`,
          html: `<p>Hello,</p><p>Your application for "<strong>${vacancyTitle}</strong>" has been <strong>${status}</strong>.</p><p><a href="https://seajobs.pro/seafarer/applications">View applications →</a></p>`,
          kind: "status_changed",
        });
      }
      return NextResponse.json({ ok: true });
    }

    // ── New vacancy posted → notify seafarers subscribed to that rank ────────
    if (type === "new_vacancy") {
      const { vacancyId } = body as { vacancyId: string };
      if (!isUuid(vacancyId)) return NextResponse.json({ ok: false, error: "Bad input" }, { status: 400 });

      const { data: vacancy } = await admin
        .from("vacancies").select("company_id").eq("id", vacancyId).single();
      if (!vacancy) return NextResponse.json({ ok: false }, { status: 404 });
      // The caller must own this vacancy.
      if (caller.id !== vacancy.company_id) {
        return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
      }

      const result = await dispatchJobAlerts(admin, vacancyId);
      // …and mirror it to the public channel, same as an imported posting.
      const channel = await postVacancyToChannel(admin, vacancyId);
      return NextResponse.json({ ok: true, ...result, channel });
    }

    // ── A chat message was sent → notify the other participant ───────────────
    return NextResponse.json({ ok: false, error: "Unknown type" }, { status: 400 });
  } catch (err) {
    console.error("[notify]", err);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
