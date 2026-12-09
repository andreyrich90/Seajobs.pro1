-- Company onboarding and review (9 December 2026, the owner's decision).
--
-- Of 138 company accounts, 91 used a free mailbox (Gmail and the like) and 80
-- of those never filled a profile; 72 had come through Google, most likely
-- seafarers who picked the wrong role. So:
--
--   1. A company fills a short form (name, country, phone, contact person,
--      website / registry number / social page, about) before its cabinet
--      opens. api/company/onboarding writes it with the service role and sets
--      onboarded_at.
--   2. A company on a free mailbox is 'pending' until an admin approves it: it
--      may write vacancies but not publish them (they stay inactive), may not
--      start a conversation or send a message (the triggers below), and the
--      cabinet hides the seafarer search. A company on its own domain is
--      'approved' at once.
--
-- Existing companies with a name are grandfathered: approved and onboarded.
-- Idempotent and ASCII only.

alter table companies
  add column if not exists registry_no      text,
  add column if not exists social_url       text,
  add column if not exists contact_person   text,
  add column if not exists onboarded_at     timestamptz,
  add column if not exists access_status    text not null default 'pending',
  add column if not exists access_note      text,
  add column if not exists access_decided_at timestamptz;

alter table companies drop constraint if exists companies_access_status_check;
alter table companies add constraint companies_access_status_check
  check (access_status in ('pending', 'approved', 'rejected'));

-- Grandfather: every company that already has a name is approved and
-- onboarded; one that posted its own vacancy without a name is approved but
-- still fills the form.
update companies
   set access_status = 'approved',
       onboarded_at = coalesce(onboarded_at, updated_at, now())
 where onboarded_at is null
   and coalesce(trim(name), '') <> '';
update companies c
   set access_status = 'approved'
 where c.access_status = 'pending'
   and exists (select 1 from vacancies v where v.company_id = c.id and not v.is_imported);

-- Only the service role, an admin or the SQL editor may set the review fields.
-- A company saving its own profile over REST keeps whatever it had; a company
-- inserting its own row starts pending and not onboarded.
create or replace function public.guard_company_access()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(auth.role(), '') = 'service_role'
     or session_user in ('postgres', 'supabase_admin')
     or coalesce(public.is_admin(), false) then
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.access_status := 'pending';
    new.onboarded_at := null;
    new.access_note := null;
    new.access_decided_at := null;
  else
    new.access_status := old.access_status;
    new.onboarded_at := old.onboarded_at;
    new.access_note := old.access_note;
    new.access_decided_at := old.access_decided_at;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_company_access on public.companies;
create trigger trg_guard_company_access
  before insert or update on public.companies
  for each row execute function public.guard_company_access();

-- True when this account is a company that has not been approved: a company
-- role with no approved companies row.
create or replace function public.company_not_approved(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from profiles p where p.id = uid and p.role = 'company')
     and not exists (select 1 from companies c where c.id = uid and c.access_status = 'approved');
$$;

-- A company under review may not open a conversation...
create or replace function public.block_unapproved_company_conversation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(auth.role(), '') = 'service_role' or coalesce(public.is_admin(), false) then
    return new;
  end if;
  if new.company_id = (select auth.uid()) and public.company_not_approved(new.company_id) then
    raise exception 'company_review_pending' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_block_unapproved_company_conversation on public.conversations;
create trigger trg_block_unapproved_company_conversation
  before insert on public.conversations
  for each row execute function public.block_unapproved_company_conversation();

-- ...nor send a message in one. Seafarers are untouched.
create or replace function public.block_unapproved_company_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(auth.role(), '') = 'service_role' or coalesce(public.is_admin(), false) then
    return new;
  end if;
  if public.company_not_approved(new.sender_id) then
    raise exception 'company_review_pending' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_block_unapproved_company_message on public.chat_messages;
create trigger trg_block_unapproved_company_message
  before insert on public.chat_messages
  for each row execute function public.block_unapproved_company_message();

-- ...nor publish a vacancy: one it writes stays inactive until it is
-- approved. Only the company's own account is stopped; imports (no company
-- account behind them), the service role and admins pass.
create or replace function public.block_unapproved_company_vacancy()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(auth.role(), '') = 'service_role' or coalesce(public.is_admin(), false) then
    return new;
  end if;
  if new.is_active
     and (tg_op = 'INSERT' or not coalesce(old.is_active, false))
     and public.company_not_approved(new.company_id) then
    raise exception 'company_review_pending' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_block_unapproved_company_vacancy on public.vacancies;
create trigger trg_block_unapproved_company_vacancy
  before insert or update on public.vacancies
  for each row execute function public.block_unapproved_company_vacancy();

revoke execute on function public.company_not_approved(uuid) from anon;

notify pgrst, 'reload schema';
