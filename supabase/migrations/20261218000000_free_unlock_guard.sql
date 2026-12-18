-- One free vacancy a week per person, not per e-mail address (18 December
-- 2026, the owner's request): a seafarer could register a second and a third
-- address and open a vacancy's contacts from each. Every free open now
-- records a salted hash of the caller's network address and a random device
-- id kept in the browser; api/vacancy-contact and api/company-contacts refuse
-- a free open when another account already used one this week from the same
-- device or network (lib/freeUnlocks.ts). Refused attempts are kept in
-- free_unlock_refusals for /admin/subscriptions. Service role only.

alter table public.contact_unlocks add column if not exists ip_hash text;
alter table public.contact_unlocks add column if not exists device_id text;
alter table public.company_contact_unlocks add column if not exists ip_hash text;
alter table public.company_contact_unlocks add column if not exists device_id text;

create index if not exists contact_unlocks_ip_idx on public.contact_unlocks (ip_hash, created_at desc) where ip_hash is not null;
create index if not exists contact_unlocks_device_idx on public.contact_unlocks (device_id, created_at desc) where device_id is not null;
create index if not exists company_contact_unlocks_ip_idx on public.company_contact_unlocks (ip_hash, created_at desc) where ip_hash is not null;
create index if not exists company_contact_unlocks_device_idx on public.company_contact_unlocks (device_id, created_at desc) where device_id is not null;

create table if not exists public.free_unlock_refusals (
  id uuid primary key default gen_random_uuid(),
  seafarer_id uuid not null references public.seafarers(id) on delete cascade,
  other_seafarer_id uuid references public.seafarers(id) on delete set null,
  kind text not null check (kind in ('vacancy', 'company')),
  target_id uuid,
  reason text not null check (reason in ('device', 'network')),
  ip_hash text,
  device_id text,
  created_at timestamptz not null default now()
);
create index if not exists free_unlock_refusals_created_idx on public.free_unlock_refusals (created_at desc);
alter table public.free_unlock_refusals enable row level security;
