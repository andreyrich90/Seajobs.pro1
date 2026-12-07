// The invitation to crewing agencies that have no account on SeaJobs.pro but
// whose vacancies are on the board — imported from their public Telegram
// channels or screenshots, with their crewing e-mail in `vacancies.contact_email`.
// English, from the Brevo sender (news@seajobs.pro), replies to
// partners@seajobs.pro. Sent in daily batches from /admin/verifications
// (api/admin/company-verifications, action "outreach"); every send is logged in
// `email_log` under PARTNER_OUTREACH_KIND, so nobody gets it twice.
//
// Personal: it quotes what the board did for that address — how many of its
// vacancies were published, how often they were opened, and how many seafarers
// pressed "Apply". Applications to imported vacancies go from the seafarer's own
// mailbox, so we know the button was pressed, not that the letter was sent: the
// wording says exactly that. Small numbers are left out rather than shown.
//
// This address never asked for our mail, so the letter says where we found it
// and offers both ways out: "unsubscribe", or taking their vacancies down.

export const PARTNER_OUTREACH_KIND = "brevo_partner_outreach";

export type OutreachStats = {
  vacancies: number;      // imported vacancies carrying this address, ever
  live: number;           // of them, live today
  views: number;          // their views_count, summed
  applies: number;        // applications rows on them
  since: string | null;   // ISO date of the first one
};

const floor100 = (n: number) => Math.floor(n / 100) * 100;
const fmt = (n: number) => n.toLocaleString("en-US");
const month = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { timeZone: "UTC", month: "long", year: "numeric" });

function row(icon: string, title: string, body: string): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:14px;"><tr>
<td width="44" valign="top" style="font-size:24px;padding-top:2px;">${icon}</td>
<td valign="top"><div style="font-size:15px;font-weight:bold;color:#0d1f33;margin-bottom:2px;">${title}</div>
<div style="font-size:14px;line-height:1.5;color:#3d4b5c;">${body}</div></td>
</tr></table>`;
}

export function partnerOutreachEmail(s: OutreachStats, site: { liveVacancies: number | null }): { subject: string; html: string } {
  const showViews = s.views >= 50;
  const showApplies = s.applies >= 3;
  const live = site.liveVacancies && site.liveVacancies >= 100 ? floor100(site.liveVacancies) : null;

  const subject = showApplies
    ? `${fmt(s.applies)} seafarers pressed “Apply” on your vacancies at SeaJobs.pro`
    : showViews
      ? `Your vacancies on SeaJobs.pro were opened ${fmt(s.views)} times`
      : "Your vacancies are on SeaJobs.pro — take them over for free";

  const cells = [
    [fmt(s.vacancies), s.vacancies === 1 ? "vacancy published" : "vacancies published"],
    showViews ? [fmt(s.views), "times opened by seafarers"] : null,
    showApplies ? [fmt(s.applies), "seafarers pressed “Apply”"] : null,
  ].filter(Boolean) as [string, string][];

  const strip = `<tr><td style="padding:20px 32px 0 32px;">
<div style="font-size:13px;font-weight:bold;letter-spacing:1px;color:#b08d1b;text-transform:uppercase;margin-bottom:10px;">Your vacancies on SeaJobs.pro${s.since ? ` since ${month(s.since)}` : ""}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0d1f33;border-radius:10px;"><tr>
${cells.map(([n, l]) => `<td align="center" style="padding:16px 6px;"><div style="font-size:24px;font-weight:bold;color:#f2b134;">${n}</div><div style="font-size:12px;color:#aebccb;margin-top:4px;">${l}</div></td>`).join("")}
</tr></table>
${showApplies ? `<div style="font-size:12px;line-height:1.5;color:#6b7785;margin-top:8px;">Seafarers apply to these vacancies by e-mail, straight to your address — you did not need an account on SeaJobs.pro for that.</div>` : ""}
</td></tr>`;

  const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background-color:#f0f2f5;font-family:Arial,Helvetica,sans-serif;">
<div style="display:none;max-height:0;overflow:hidden;">Seafarers already find your vacancies on SeaJobs.pro. Register for free to post them yourself and get the SeaJobs Partner ✓.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f0f2f5;padding:24px 0;">
<tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(13,31,51,.12);">
<tr><td style="background:#0d1f33;padding:28px 32px;text-align:center;">
<div style="font-size:26px;font-weight:bold;color:#ffffff;letter-spacing:.5px;">Sea<span style="color:#f2b134;">Jobs</span>.pro</div>
<div style="color:#7fd1c8;font-size:13px;margin-top:6px;">Jobs at sea with Europe's crewing agencies</div>
</td></tr>
<tr><td style="padding:32px 32px 8px 32px;">
<p style="margin:0 0 14px 0;font-size:15px;line-height:1.6;color:#3d4b5c;">Dear crewing team,</p>
<h1 style="margin:0 0 12px 0;font-size:22px;line-height:1.3;color:#0d1f33;">Seafarers already find your vacancies on SeaJobs.pro</h1>
<p style="margin:0 0 12px 0;font-size:15px;line-height:1.6;color:#3d4b5c;">SeaJobs.pro is a free job board for seafarers${live ? ` with more than ${fmt(live)} live vacancies` : ""}. We collect openings that crewing agencies publish in their public channels, so seafarers can find them in one place — and yours are among them, with your e-mail for applications.</p>
<p style="margin:0;font-size:15px;line-height:1.6;color:#3d4b5c;">Here is what they have done so far:</p>
</td></tr>
${strip}
<tr><td style="padding:24px 32px 4px 32px;">
<div style="font-size:13px;font-weight:bold;letter-spacing:1px;color:#b08d1b;text-transform:uppercase;margin-bottom:14px;">With a free company account you can</div>
${row("📝", "Post vacancies yourself, in 2 minutes", "Exactly as you want them worded, with salary, joining date and your contacts — and keep them up to date. Update a vacancy and it goes back to the top.")}
${row("📥", "Receive applications in your account", "CVs come into your company dashboard, where you can sort candidates and message them.")}
${row("🔎", "Search the seafarer database", "Filter by rank, vessel type and experience, and write to candidates first.")}
${row("✅", "Become a SeaJobs Partner", "Upload your licence and get the ✓ badge on every vacancy, plus a place in the Partners block at the top of the home page and the job board.")}
<div style="font-size:14px;line-height:1.5;color:#3d4b5c;margin:4px 0 0 0;">All of it is <b>free</b> for crewing agencies.</div>
</td></tr>
<tr><td style="padding:24px 32px 8px 32px;text-align:center;">
<a href="https://seajobs.pro/auth/register?role=company&amp;utm_source=brevo&amp;utm_campaign=partner_outreach" style="display:inline-block;background:#f2b134;color:#0d1f33;font-size:16px;font-weight:bold;text-decoration:none;padding:14px 40px;border-radius:8px;">Register your agency for free</a>
<p style="margin:12px 0 0 0;font-size:13px;color:#6b7785;">Then open <b>“SeaJobs Partner”</b> in the menu to get the ✓.</p>
</td></tr>
<tr><td style="padding:16px 32px 26px 32px;">
<p style="margin:0 0 12px 0;font-size:14px;line-height:1.6;color:#3d4b5c;">If you would rather we did not show your vacancies, just reply and we will take them down.</p>
<p style="margin:0;font-size:14px;line-height:1.6;color:#3d4b5c;">Kind regards,<br><b style="color:#0d1f33;">The SeaJobs.pro team</b></p>
</td></tr>
<tr><td style="background:#0d1f33;padding:20px 32px;text-align:center;">
<p style="margin:0;font-size:12px;color:#aebccb;line-height:1.6;">We write to you once, because this address is given for applications in your vacancies.<br>Don't want e-mails from us? Reply “unsubscribe” and we will not write again.<br>
<a href="mailto:partners@seajobs.pro" style="color:#7fd1c8;text-decoration:none;">partners@seajobs.pro</a> &nbsp;•&nbsp;
<a href="https://seajobs.pro" style="color:#7fd1c8;text-decoration:none;">seajobs.pro</a></p>
</td></tr>
</table>
</td></tr></table>
</body></html>`;

  return { subject, html };
}
