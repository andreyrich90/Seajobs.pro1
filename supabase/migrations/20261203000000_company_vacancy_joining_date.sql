-- A vacancy a company publishes from its own account must carry a joining date
-- (owner's rule, 3 December 2026). The company form already insists, and offers
-- "ASAP - today"; this trigger holds the same line for a hand-made REST call.
--
-- Imported vacancies (Telegram collector, screenshots) are NOT affected: most
-- agency posts give no date or say ASAP, and importVacancy stores those as null.
--
-- Rows already live without a date before this rule keep working: the check
-- runs on INSERT, when a vacancy is switched on, and when its date is cleared,
-- so the view counter and other updates of an old row still pass.
--
-- Idempotent. ASCII only.

create or replace function public.vacancy_requires_joining_date()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.is_imported or not new.is_active or new.joining_date is not null then
    return new;
  end if;
  if tg_op = 'INSERT'
     or not old.is_active
     or old.joining_date is not null then
    raise exception 'vacancy_joining_date_required'
      using hint = 'Set joining_date (use today for ASAP) before publishing.';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_vacancy_requires_joining_date on public.vacancies;
create trigger trg_vacancy_requires_joining_date
  before insert or update on public.vacancies
  for each row execute function public.vacancy_requires_joining_date();
