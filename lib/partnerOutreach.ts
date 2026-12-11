// The invitation to become a SeaJobs Partner, for crewing agencies that have no
// account on SeaJobs.pro — the application e-mails printed in the vacancies the
// collector and the screenshot importer brought in (`vacancies.contact_email`),
// and the crewing agencies found on the web that the admin approved
// (`crewing_leads`, lib/crewingLeads.ts).
// English, from the Brevo sender (news@seajobs.pro), replies to
// partners@seajobs.pro. Sent in daily batches from /admin/verifications
// (api/admin/company-verifications, action "outreach"); every send is logged in
// `email_log` under PARTNER_OUTREACH_KIND, so nobody gets it twice.
//
// One letter for everybody, by the owner's choice: an invitation, not a report
// on the agency's own vacancies. The figures describe the site and are read at
// send time as floors, so the letter never claims more than is true that day:
//   - live vacancies (rounded down to 100),
//   - vacancy views a day: the views of vacancies posted in the last 7 days,
//     divided by 7 — older vacancies are opened too, so the real figure is higher,
//   - new seafarers a day: the average of the last 7 full Kyiv days (to 10).
// The size of the seafarer base itself is never quoted (the owner's wish).
// A figure that cannot be read, or is too small to be worth printing, is left out.

export const PARTNER_OUTREACH_KIND = "brevo_partner_outreach";
export const PARTNER_OUTREACH_SUBJECT = "Invitation to SeaJobs Partners — a fast-growing maritime job board, free for crewing agencies";

export type OutreachFigures = {
  liveVacancies: number | null;
  liveCompanies: number | null;
  vacancyViewsPerDay: number | null;
  newSeafarersPerDay: number | null;
};

const fmt = (n: number) => n.toLocaleString("en-US");
const floorTo = (n: number, step: number) => Math.floor(n / step) * step;

function row(icon: string, title: string, body: string): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:14px;"><tr>
<td width="44" valign="top" style="font-size:24px;padding-top:2px;">${icon}</td>
<td valign="top"><div style="font-size:15px;font-weight:bold;color:#0d1f33;margin-bottom:2px;">${title}</div>
<div style="font-size:14px;line-height:1.5;color:#3d4b5c;">${body}</div></td>
</tr></table>`;
}

function step(n: number, title: string, body: string): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:10px;"><tr>
<td width="34" valign="top"><div style="width:26px;height:26px;border-radius:13px;background:#f2b134;color:#0d1f33;font-weight:bold;font-size:14px;text-align:center;line-height:26px;">${n}</div></td>
<td valign="top"><div style="font-size:15px;font-weight:bold;color:#0d1f33;margin-bottom:2px;">${title}</div>
<div style="font-size:14px;line-height:1.5;color:#3d4b5c;">${body}</div></td>
</tr></table>`;
}

export function partnerOutreachEmail(f: OutreachFigures): { subject: string; html: string } {
  const live = f.liveVacancies && f.liveVacancies >= 100 ? floorTo(f.liveVacancies, 100) : null;
  const companies = f.liveCompanies && f.liveCompanies >= 100 ? floorTo(f.liveCompanies, 50) : null;
  const views = f.vacancyViewsPerDay && f.vacancyViewsPerDay >= 100 ? floorTo(f.vacancyViewsPerDay, 100) : null;
  const joins = f.newSeafarersPerDay && f.newSeafarersPerDay >= 10 ? floorTo(f.newSeafarersPerDay, 10) : null;

  const cells = [
    live ? [`${fmt(live)}+`, "live vacancies"] : null,
    views ? [`${fmt(views)}+`, "vacancy views every day"] : null,
    joins ? [`${fmt(joins)}+`, "new seafarers join every day"] : null,
  ].filter(Boolean) as [string, string][];

  const strip = cells.length
    ? `<tr><td style="padding:22px 32px 0 32px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0d1f33;border-radius:10px;"><tr>
${cells.map(([n, l]) => `<td align="center" width="${Math.floor(100 / cells.length)}%" style="padding:18px 6px;"><div style="font-size:26px;font-weight:bold;color:#f2b134;">${n}</div><div style="font-size:12px;color:#aebccb;margin-top:4px;line-height:1.4;">${l}</div></td>`).join("")}
</tr></table>
${companies ? `<div style="font-size:13px;line-height:1.5;color:#6b7785;margin-top:8px;text-align:center;">Vacancies from ${fmt(companies)}+ crewing companies are on the board today.</div>` : ""}
</td></tr>`
    : "";

  const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background-color:#f0f2f5;font-family:Arial,Helvetica,sans-serif;">
<div style="display:none;max-height:0;overflow:hidden;">A fast-growing maritime job board, free for crewing agencies. We would be glad to see you among SeaJobs Partners.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f0f2f5;padding:24px 0;">
<tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(13,31,51,.12);">
<tr><td style="background:#0d1f33;padding:28px 32px;text-align:center;">
<div style="font-size:26px;font-weight:bold;color:#ffffff;letter-spacing:.5px;">Sea<span style="color:#f2b134;">Jobs</span>.pro</div>
<div style="color:#7fd1c8;font-size:13px;margin-top:6px;">Jobs at sea with Europe's crewing agencies</div>
</td></tr>
<tr><td style="padding:32px 32px 4px 32px;">
<p style="margin:0 0 14px 0;font-size:15px;line-height:1.6;color:#3d4b5c;">Dear crewing team,</p>
<h1 style="margin:0 0 12px 0;font-size:23px;line-height:1.3;color:#0d1f33;">We would be glad to see your agency among SeaJobs Partners</h1>
<p style="margin:0;font-size:15px;line-height:1.6;color:#3d4b5c;"><b>SeaJobs.pro</b> is a fast-growing job board that connects seafarers with crewing agencies in Europe and worldwide. It grows every day:</p>
</td></tr>
${strip}
<tr><td style="padding:26px 32px 4px 32px;">
<div style="font-size:13px;font-weight:bold;letter-spacing:1px;color:#b08d1b;text-transform:uppercase;margin-bottom:14px;">What SeaJobs Partners get</div>
${row("⬆️", "A place at the top of the site", "Partners' newest vacancies open the home page and the job board in the “SeaJobs Partners” block — the first thing seafarers see.")}
${row("✅", "The ✓ badge on every vacancy", "It tells seafarers that your licence and company documents were checked. Serious candidates look for it before they send a CV.")}
${row("📥", "Applications and candidates in one place", "Post a vacancy in 2 minutes, receive CVs in your company account, and search seafarers by rank and vessel type.")}
${row("🆓", "Free for crewing agencies", "Posting vacancies, receiving applications, searching seafarers and the Partner status cost nothing.")}
</td></tr>
<tr><td style="padding:10px 32px 4px 32px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f3e6;border:1px solid #ecdfb6;border-radius:10px;"><tr><td style="padding:18px 20px 10px 20px;">
<div style="font-size:13px;font-weight:bold;letter-spacing:1px;color:#b08d1b;text-transform:uppercase;margin-bottom:14px;">How to join — about 5 minutes</div>
${step(1, "Register your agency", "Create a free company account and fill in your company profile.")}
${step(2, "Open “SeaJobs Partner” in the menu", "Upload your crewing / manning licence, MLC 2006 (RPS) certificate or company registration extract — up to 3 files.")}
${step(3, "We check and confirm", "Within 2 working days, by e-mail. Your documents are never published — only the SeaJobs team sees them.")}
</td></tr></table>
</td></tr>
<tr><td style="padding:26px 32px 8px 32px;text-align:center;">
<a href="https://seajobs.pro/auth/register?role=company&amp;utm_source=brevo&amp;utm_campaign=partner_outreach" style="display:inline-block;background:#f2b134;color:#0d1f33;font-size:16px;font-weight:bold;text-decoration:none;padding:15px 40px;border-radius:8px;">Register and become a Partner</a>
<p style="margin:12px 0 0 0;font-size:13px;color:#6b7785;">Have a look first: <a href="https://seajobs.pro/jobs?utm_source=brevo&amp;utm_campaign=partner_outreach" style="color:#0e6f68;font-weight:bold;">seajobs.pro/jobs</a></p>
</td></tr>
<tr><td style="padding:18px 32px 26px 32px;">
<p style="margin:0;font-size:14px;line-height:1.6;color:#3d4b5c;">Questions? Just reply to this e-mail — we will be happy to help.<br>Kind regards,<br><b style="color:#0d1f33;">The SeaJobs.pro team</b></p>
</td></tr>
<tr><td style="background:#0d1f33;padding:20px 32px;text-align:center;">
<p style="margin:0;font-size:12px;color:#aebccb;line-height:1.6;">You get this one-time invitation because this address is published for crew applications.<br>Don't want e-mails from us? Reply “unsubscribe” and we will not write again.<br>
<a href="mailto:partners@seajobs.pro" style="color:#7fd1c8;text-decoration:none;">partners@seajobs.pro</a> &nbsp;•&nbsp;
<a href="https://seajobs.pro" style="color:#7fd1c8;text-decoration:none;">seajobs.pro</a></p>
</td></tr>
</table>
</td></tr></table>
</body></html>`;

  return { subject: PARTNER_OUTREACH_SUBJECT, html };
}
