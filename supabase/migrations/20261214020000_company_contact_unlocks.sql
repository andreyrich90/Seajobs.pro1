-- Free company-contact unlocks (lib/freeUnlocks.ts).
--
-- Since 14 December 2026 the free tier is one vacancy and one company page a
-- week: a seafarer without a subscription may open the contacts of one
-- crewing company each week (Monday 00:00 Kyiv time, in code), beside the one
-- vacancy counted in contact_unlocks. One row per company opened; once opened
-- it stays open for that seafarer.
--
-- Every write goes through the service role (api/company-contacts); the owner
-- may read their own rows and nothing else.

create table if not exists public.company_contact_unlocks (
  id          uuid primary key default gen_random_uuid(),
  seafarer_id uuid not null references public.seafarers(id) on delete cascade,
  company_id  uuid not null references public.companies(id) on delete cascade,
  created_at  timestamptz not null default now(),
  unique (seafarer_id, company_id)
);

create index if not exists company_contact_unlocks_seafarer_created_idx
  on public.company_contact_unlocks (seafarer_id, created_at desc);

alter table public.company_contact_unlocks enable row level security;

drop policy if exists "Seafarers read own company unlocks" on public.company_contact_unlocks;
create policy "Seafarers read own company unlocks" on public.company_contact_unlocks
  for select using (seafarer_id = (select auth.uid()) or (select public.is_admin()));

notify pgrst, 'reload schema';
