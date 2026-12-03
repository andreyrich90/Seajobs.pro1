// "How your vacancies get into the SeaJobs Partners block" — a letter to one
// approved partner, in English, from the Brevo sender (news@seajobs.pro),
// replies to partners@seajobs.pro. Sent by hand from /admin/verifications
// (api/admin/company-verifications, action "rules"), usually when a freshly
// approved company's vacancies are too old for the block.
//
// The rules it states are the code's, not prose: the block shows the freshest
// PARTNER_BLOCK_MAX live vacancies of verified companies posted within
// PARTNER_BLOCK_DAYS (lib/partners.ts); saving a live vacancy renews its
// created_at at most once a day (trg_vacancy_bump_guard); a joining date is
// required and the vacancy closes about two weeks after it
// (close-expired-vacancies). Change the letter with them.
//
// Personal: it lists the company's live vacancies and marks which are in the
// block window today and which need an update.

import { PARTNER_BLOCK_DAYS, PARTNER_BLOCK_MAX } from "@/lib/partners";

export const PARTNER_RULES_KIND = "brevo_partner_rules";
export const PARTNER_RULES_SUBJECT = "SeaJobs Partner — how your vacancies get into the Partners block";

export type RulesVacancy = { title: string; created_at: string; joining_date: string | null };

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" });

function step(n: number, title: string, body: string): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:12px;"><tr>
<td width="34" valign="top"><div style="width:26px;height:26px;border-radius:13px;background:#f2b134;color:#0d1f33;font-weight:bold;font-size:14px;text-align:center;line-height:26px;">${n}</div></td>
<td valign="top"><div style="font-size:15px;font-weight:bold;color:#0d1f33;margin-bottom:2px;">${title}</div>
<div style="font-size:14px;line-height:1.5;color:#3d4b5c;">${body}</div></td>
</tr></table>`;
}

export function partnerRulesEmail(opts: { companyName: string | null; vacancies: RulesVacancy[]; now?: number }): { subject: string; html: string; fresh: number; stale: number } {
  const now = opts.now ?? Date.now();
  const since = now - PARTNER_BLOCK_DAYS * 864e5;
  const rows = [...opts.vacancies].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
  const fresh = rows.filter((v) => Date.parse(v.created_at) >= since).length;
  const stale = rows.length - fresh;
  const name = opts.companyName?.trim() ? esc(opts.companyName.trim()) : "team";

  const table = rows.length
    ? `<tr><td style="padding:4px 32px 8px 32px;">
<div style="font-size:13px;font-weight:bold;letter-spacing:1px;color:#b08d1b;text-transform:uppercase;margin-bottom:10px;">Your live vacancies today</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e3e7ec;border-radius:10px;border-collapse:separate;font-size:13px;">
<tr style="background:#f5f7f9;color:#6b7785;"><td style="padding:9px 12px;">Vacancy</td><td style="padding:9px 12px;">Posted</td><td style="padding:9px 12px;">Joining</td><td style="padding:9px 12px;">Partners block</td></tr>
${rows.map((v) => {
  const ok = Date.parse(v.created_at) >= since;
  return `<tr style="border-top:1px solid #e3e7ec;"><td style="padding:9px 12px;color:#0d1f33;border-top:1px solid #e3e7ec;">${esc(v.title)}</td>
<td style="padding:9px 12px;color:#3d4b5c;border-top:1px solid #e3e7ec;white-space:nowrap;">${day(v.created_at)}</td>
<td style="padding:9px 12px;color:${v.joining_date ? "#3d4b5c" : "#a9491f"};border-top:1px solid #e3e7ec;white-space:nowrap;">${v.joining_date ? day(v.joining_date) : "not set"}</td>
<td style="padding:9px 12px;border-top:1px solid #e3e7ec;white-space:nowrap;font-weight:bold;color:${ok ? "#0e6f68" : "#a9491f"};">${ok ? "✓ eligible" : "update needed"}</td></tr>`;
}).join("")}
</table></td></tr>`
    : "";

  const situation = !rows.length
    ? `You have no live vacancies at the moment, so there is nothing for the block to show yet. Post one from your company account and it will appear there.`
    : stale && !fresh
      ? `Right now <b>none of your vacancies are in the block</b>: all of them were posted more than ${PARTNER_BLOCK_DAYS} days ago. They are still live on the board as usual — they only need an update to come back to the top.`
      : stale
        ? `${fresh} of your vacancies ${fresh === 1 ? "is" : "are"} eligible for the block today; ${stale} ${stale === 1 ? "was" : "were"} posted more than ${PARTNER_BLOCK_DAYS} days ago and need${stale === 1 ? "s" : ""} an update.`
        : `All your live vacancies are eligible for the block today.`;

  const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background-color:#f0f2f5;font-family:Arial,Helvetica,sans-serif;">
<div style="display:none;max-height:0;overflow:hidden;">Update a vacancy with a joining date and it goes back to the top — and into the Partners block.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f0f2f5;padding:24px 0;">
<tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(13,31,51,.12);">
<tr><td style="background:#0d1f33;padding:28px 32px;text-align:center;">
<div style="font-size:26px;font-weight:bold;color:#ffffff;letter-spacing:.5px;">Sea<span style="color:#f2b134;">Jobs</span>.pro</div>
<div style="color:#7fd1c8;font-size:13px;margin-top:6px;">SeaJobs Partners</div>
</td></tr>
<tr><td style="padding:32px 32px 8px 32px;">
<p style="margin:0 0 14px 0;font-size:15px;line-height:1.6;color:#3d4b5c;">Dear ${name},</p>
<h1 style="margin:0 0 12px 0;font-size:22px;line-height:1.3;color:#0d1f33;">Welcome to SeaJobs Partners ✓</h1>
<p style="margin:0 0 12px 0;font-size:15px;line-height:1.6;color:#3d4b5c;">Thank you for sending your documents. Your company is now a <b>SeaJobs Partner</b>, and the ✓ badge is shown next to your name on every vacancy.</p>
<p style="margin:0;font-size:15px;line-height:1.6;color:#3d4b5c;">Here is how the <b>SeaJobs Partners</b> block works — the block at the top of our home page and of the job board.</p>
</td></tr>
<tr><td style="padding:16px 32px 4px 32px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f3e6;border:1px solid #ecdfb6;border-radius:10px;"><tr><td style="padding:18px 20px;">
<div style="font-size:13px;font-weight:bold;letter-spacing:1px;color:#b08d1b;text-transform:uppercase;margin-bottom:10px;">Which vacancies get into the block</div>
<div style="font-size:14px;line-height:1.7;color:#3d4b5c;">
• <b style="color:#0d1f33;">Live</b> vacancies of SeaJobs Partners only.<br>
• <b style="color:#0d1f33;">Posted or updated within the last ${PARTNER_BLOCK_DAYS} days.</b><br>
• The block shows the <b style="color:#0d1f33;">${PARTNER_BLOCK_MAX} freshest</b> vacancies of all partners together, newest first — so recently updated ones are the ones seafarers see.<br>
• The same vacancies also stay in the main list below, as usual.
</div>
</td></tr></table>
</td></tr>
<tr><td style="padding:18px 32px 8px 32px;">
<p style="margin:0;font-size:15px;line-height:1.6;color:#3d4b5c;">${situation}</p>
</td></tr>
${table}
<tr><td style="padding:16px 32px 4px 32px;">
<div style="font-size:13px;font-weight:bold;letter-spacing:1px;color:#b08d1b;text-transform:uppercase;margin-bottom:14px;">How to bring a vacancy back to the top</div>
${step(1, "Open your vacancies", "Log in to your company account → <b>Vacancies</b> → open the vacancy to edit it.")}
${step(2, "Set the joining date", "The joining date is now required. If the seafarer is needed right away, press <b>“ASAP — today”</b>.")}
${step(3, "Save", `A live vacancy you save goes to the top of the board and counts as fresh for another ${PARTNER_BLOCK_DAYS} days — so it enters the Partners block.`)}
</td></tr>
<tr><td style="padding:4px 32px 4px 32px;">
<div style="font-size:13px;font-weight:bold;letter-spacing:1px;color:#6b7785;text-transform:uppercase;margin-bottom:8px;">Good to know</div>
<div style="font-size:14px;line-height:1.7;color:#3d4b5c;">
• Each vacancy can be raised to the top <b>once every 24 hours</b>.<br>
• A vacancy closes automatically about <b>2 weeks after its joining date</b>. It is not deleted: set a new date, switch it on and save — it runs for another 2 weeks from that date.<br>
• Posting vacancies and receiving applications stay <b>free</b>.
</div>
</td></tr>
<tr><td style="padding:24px 32px;text-align:center;">
<a href="https://seajobs.pro/company/vacancies?utm_source=brevo&amp;utm_campaign=partner_rules" style="display:inline-block;background:#f2b134;color:#0d1f33;font-size:16px;font-weight:bold;text-decoration:none;padding:14px 40px;border-radius:8px;">Update my vacancies</a>
</td></tr>
<tr><td style="padding:0 32px 26px 32px;">
<p style="margin:0;font-size:14px;line-height:1.6;color:#3d4b5c;">Questions? Just reply to this e-mail.<br>Kind regards,<br><b style="color:#0d1f33;">The SeaJobs.pro team</b></p>
</td></tr>
<tr><td style="background:#0d1f33;padding:20px 32px;text-align:center;">
<p style="margin:0;font-size:12px;color:#aebccb;line-height:1.6;">You get this e-mail because your company is a SeaJobs Partner on SeaJobs.pro.<br>
<a href="mailto:partners@seajobs.pro" style="color:#7fd1c8;text-decoration:none;">partners@seajobs.pro</a> &nbsp;•&nbsp;
<a href="https://seajobs.pro" style="color:#7fd1c8;text-decoration:none;">seajobs.pro</a></p>
</td></tr>
</table>
</td></tr></table>
</body></html>`;

  return { subject: PARTNER_RULES_SUBJECT, html, fresh, stale };
}
