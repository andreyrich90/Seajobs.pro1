// The SeaJobs Partner letter sent once to every registered crewing company,
// through Brevo from the marketing sender (BREVO_SENDER_EMAIL, news@seajobs.pro),
// replies to partners@seajobs.pro. Sent from /admin/verifications
// (api/admin/company-verifications, action "campaign").
//
// It goes through Brevo, not Resend, so it does not take Resend's 100 a day
// from the CVs seafarers send. Sends are logged in `email_log` under
// PARTNER_CAMPAIGN_KIND so nobody gets it twice; every Resend budget counter
// skips kinds starting with BREVO_KIND_PREFIX.
//
// English only, by the owner's choice: one letter for every agency. The two
// figures are read at send time and quoted as floors ("800+"), so the letter
// never claims more than is true on the day it goes out. The seafarer base
// itself is deliberately not quoted (the owner's wish).

export const BREVO_KIND_PREFIX = "brevo_";
export const PARTNER_CAMPAIGN_KIND = "brevo_partner_campaign";

export const PARTNER_CAMPAIGN_SUBJECT = "Become a SeaJobs Partner — verified agencies are shown to seafarers first";

const floor100 = (n: number) => Math.floor(n / 100) * 100;
const fmt = (n: number) => n.toLocaleString("en-US");

function row(icon: string, title: string, body: string): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:14px;"><tr>
<td width="44" valign="top" style="font-size:24px;padding-top:2px;">${icon}</td>
<td valign="top"><div style="font-size:15px;font-weight:bold;color:#0d1f33;margin-bottom:2px;">${title}</div>
<div style="font-size:14px;line-height:1.5;color:#3d4b5c;">${body}</div></td>
</tr></table>`;
}

/**
 * The letter. `newSeafarers30d` and `liveVacancies` are today's counts; a
 * count below 100 (or a failed read, passed as null) drops that figure rather
 * than printing "0+".
 */
export function partnerCampaignEmail(stats: { newSeafarers30d: number | null; liveVacancies: number | null }): { subject: string; html: string } {
  const joined = stats.newSeafarers30d && stats.newSeafarers30d >= 100 ? floor100(stats.newSeafarers30d) : null;
  const live = stats.liveVacancies && stats.liveVacancies >= 100 ? floor100(stats.liveVacancies) : null;

  const cells = [
    joined ? [`${fmt(joined)}+`, "seafarers joined in the last 30 days"] : null,
    live ? [`${fmt(live)}+`, "live vacancies on the site"] : null,
  ].filter(Boolean) as [string, string][];
  const strip = cells.length
    ? `<tr><td style="padding:20px 32px 0 32px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0d1f33;border-radius:10px;"><tr>
${cells.map(([n, l]) => `<td align="center" style="padding:16px 6px;"><div style="font-size:22px;font-weight:bold;color:#f2b134;">${n}</div><div style="font-size:12px;color:#aebccb;margin-top:4px;">${l}</div></td>`).join("")}
</tr></table></td></tr>`
    : "";

  const topBody = `Your newest vacancies appear in the “SeaJobs Partners” block — the first thing seafarers see on the home page and the job board${live ? `, above more than ${fmt(live)} other postings` : ""}.`;

  const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background-color:#f0f2f5;font-family:Arial,Helvetica,sans-serif;">
<div style="display:none;max-height:0;overflow:hidden;">Free and takes 2 minutes: upload your licence, get the ✓ badge and a place at the top of the site.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f0f2f5;padding:24px 0;">
<tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(13,31,51,.12);">
<tr><td style="background:#0d1f33;padding:28px 32px;text-align:center;">
<div style="font-size:26px;font-weight:bold;color:#ffffff;letter-spacing:.5px;">Sea<span style="color:#f2b134;">Jobs</span>.pro</div>
<div style="color:#7fd1c8;font-size:13px;margin-top:6px;">SeaJobs Partners</div>
</td></tr>
<tr><td style="padding:32px 32px 8px 32px;">
<p style="margin:0 0 14px 0;font-size:15px;line-height:1.6;color:#3d4b5c;">Dear crewing team,</p>
<h1 style="margin:0 0 12px 0;font-size:22px;line-height:1.3;color:#0d1f33;">Verified crewing agencies are now shown to seafarers first</h1>
<p style="margin:0 0 12px 0;font-size:15px;line-height:1.6;color:#3d4b5c;">Seafarers have become careful — too many of them have been asked to pay for a “guaranteed contract”. So we have launched <b>SeaJobs Partners</b>: crewing agencies whose licence and company registration our team has checked.</p>
<p style="margin:0;font-size:15px;line-height:1.6;color:#3d4b5c;">Verification is <b>free</b> and takes about <b>2 minutes</b>: upload your licence or certificate in your company account, and we do the rest.</p>
</td></tr>
${strip}
<tr><td style="padding:24px 32px 4px 32px;">
<div style="font-size:13px;font-weight:bold;letter-spacing:1px;color:#b08d1b;text-transform:uppercase;margin-bottom:14px;">What you get as a SeaJobs Partner</div>
${row("⬆️", "Your vacancies at the top of the site", topBody)}
${row("✅", "The ✓ badge on every vacancy", "The ✓ next to your company name tells seafarers that your documents were checked — “SeaJobs Partner — documents checked”.")}
${row("🤝", "Trust that brings serious candidates", "Experienced officers and ratings check who they are dealing with before they send a CV. The ✓ answers that question before they ask it.")}
${row("🆓", "Everything stays free", "Posting vacancies, receiving applications with CVs in your account, searching the seafarer database — all free, partner or not.")}
</td></tr>
<tr><td style="padding:8px 32px 4px 32px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f3e6;border:1px solid #ecdfb6;border-radius:10px;"><tr><td style="padding:18px 20px;">
<div style="font-size:13px;font-weight:bold;letter-spacing:1px;color:#b08d1b;text-transform:uppercase;margin-bottom:10px;">How to get verified</div>
<div style="font-size:14px;line-height:1.7;color:#3d4b5c;">
<b style="color:#0d1f33;">1.</b> Log in to your company account — or register for free if you don't have one yet.<br>
<b style="color:#0d1f33;">2.</b> Open <b>“SeaJobs Partner”</b> in the menu.<br>
<b style="color:#0d1f33;">3.</b> Upload up to 3 files (PDF, JPG or PNG): your crewing / manning agency licence, an MLC 2006 Regulation 1.4 (RPS) certificate, or a company registration extract. Add the country and registry number.
</div>
<div style="font-size:13px;line-height:1.6;color:#6b7785;margin-top:10px;">🔒 Your documents are never published — only the SeaJobs team sees them. We check them within 2 working days and let you know by e-mail.</div>
</td></tr></table>
</td></tr>
<tr><td style="padding:24px 32px;text-align:center;">
<a href="https://seajobs.pro/company/verification?utm_source=brevo&amp;utm_campaign=partner" style="display:inline-block;background:#f2b134;color:#0d1f33;font-size:16px;font-weight:bold;text-decoration:none;padding:14px 40px;border-radius:8px;">Become a SeaJobs Partner</a>
<p style="margin:12px 0 0 0;font-size:13px;color:#6b7785;">No account yet? <a href="https://seajobs.pro/auth/register?role=company&amp;utm_source=brevo&amp;utm_campaign=partner" style="color:#0e6f68;font-weight:bold;">Register your agency for free</a></p>
</td></tr>
<tr><td style="padding:0 32px 26px 32px;">
<p style="margin:0;font-size:14px;line-height:1.6;color:#3d4b5c;">Questions? Just reply to this e-mail.<br>Kind regards,<br><b style="color:#0d1f33;">The SeaJobs.pro team</b></p>
</td></tr>
<tr><td style="background:#0d1f33;padding:20px 32px;text-align:center;">
<p style="margin:0;font-size:12px;color:#aebccb;line-height:1.6;">You get this e-mail because your company has an account on SeaJobs.pro.<br>Don't want such e-mails? Reply “unsubscribe” and we will not write again.<br>
<a href="mailto:partners@seajobs.pro" style="color:#7fd1c8;text-decoration:none;">partners@seajobs.pro</a> &nbsp;•&nbsp;
<a href="https://seajobs.pro" style="color:#7fd1c8;text-decoration:none;">seajobs.pro</a></p>
</td></tr>
</table>
</td></tr></table>
</body></html>`;

  return { subject: PARTNER_CAMPAIGN_SUBJECT, html };
}
