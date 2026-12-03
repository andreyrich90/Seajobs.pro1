-- A company's own vacancy cannot be published with a joining date in the past
-- (owner's rule, 3 December 2026). Replaces the function behind
-- trg_vacancy_requires_joining_date (20261203000000): the date is required, as
-- before, and is also refused when it lies before yesterday (UTC) - one day of
-- slack for a company west of Greenwich, whose "today" can still be
-- yesterday in UTC. The company form refuses any day before the browser's own
-- today.
--
-- Checked only on insert, on switching a vacancy on, and when the date
-- changes, so a vacancy whose date has since passed keeps taking other
-- updates (the view counter) until the nightly sweep takes it down.
-- Imported vacancies are exempt. Idempotent. ASCII only.

create or replace function public.vacancy_requires_joining_date()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  checking boolean;
begin
  if new.is_imported or not new.is_active then
    return new;
  end if;
  checking := tg_op = 'INSERT'
    or not old.is_active
    or new.joining_date is distinct from old.joining_date;
  if not checking then
    return new;
  end if;
  if new.joining_date is null then
    raise exception 'vacancy_joining_date_required'
      using hint = 'Set joining_date (use today for ASAP) before publishing.';
  end if;
  if new.joining_date < current_date - 1 then
    raise exception 'vacancy_joining_date_past'
      using hint = 'The joining date cannot be in the past.';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_vacancy_requires_joining_date on public.vacancies;
create trigger trg_vacancy_requires_joining_date
  before insert or update on public.vacancies
  for each row execute function public.vacancy_requires_joining_date();
