-- Crewing agencies found automatically (11 December 2026, the owner's wish:
-- "find crewing companies for us on autopilot"). lib/crewingLeads.ts asks
-- Claude, with web search, for crewing / manning agencies in one country and
-- the business e-mail each publishes on its own site; every find lands here as
-- 'pending' and waits for the admin on /admin/verifications. An approved lead
-- joins the SeaJobs Partner invitation (lib/partnerOutreachTargets.ts); a
-- rejected one is never offered again, since the e-mail stays unique.
--
-- Service role only: no policies, the admin reads and decides through
-- api/admin/crewing-leads. Idempotent and ASCII only.

create table if not exists crewing_leads (
  id          uuid primary key default gen_random_uuid(),
  company     text not null,
  country     text,
  city        text,
  website     text,
  email       text not null check (email = lower(email)),
  phone       text,
  about       text,
  source_url  text,
  query       text,                      -- the country searched
  status      text not null default 'pending',
  created_at  timestamptz not null default now(),
  decided_at  timestamptz,
  decided_by  uuid
);

alter table crewing_leads drop constraint if exists crewing_leads_status_check;
alter table crewing_leads add constraint crewing_leads_status_check
  check (status in ('pending', 'approved', 'rejected'));

-- Stored lower-case, so a plain unique index can back the insert's on conflict.
create unique index if not exists crewing_leads_email_key on crewing_leads (email);
create index if not exists crewing_leads_status_idx on crewing_leads (status, created_at desc);

alter table crewing_leads enable row level security;
revoke all on crewing_leads from anon, authenticated;

notify pgrst, 'reload schema';
