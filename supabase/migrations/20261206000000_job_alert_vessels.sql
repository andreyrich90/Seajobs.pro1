-- Job alerts by vessel type as well as by position (owner's request,
-- 6 December 2026). A seafarer may pick any number of vessel types on the
-- dashboard; the keys are the item keys of lib/vesselFilter.ts ("bulk",
-- "container", "gas", ...), the same ones the /jobs vessel filter uses.
--
-- No row = any vessel. With rows, an alert fires only when the vacancy's
-- vessel type or title names one of the chosen types - or names no vessel
-- type at all, so a posting that does not say the ship is never lost
-- (alertVesselOk in lib/vesselFilter.ts).
--
-- Owner-only, like job_alerts. Idempotent. ASCII only.

create table if not exists public.job_alert_vessels (
  seafarer_id uuid not null references public.profiles(id) on delete cascade,
  vessel_key  text not null,
  created_at  timestamptz not null default now(),
  primary key (seafarer_id, vessel_key)
);

alter table public.job_alert_vessels enable row level security;

drop policy if exists "Seafarers manage own alert vessels" on public.job_alert_vessels;
create policy "Seafarers manage own alert vessels" on public.job_alert_vessels
  for all
  using (seafarer_id = (select auth.uid()))
  with check (seafarer_id = (select auth.uid()));

grant select, insert, delete on public.job_alert_vessels to authenticated;
