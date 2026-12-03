-- A company may bring its vacancy back to the top of the board once a day
-- (owner's rule, 3 December 2026). The board sorts by created_at, and saving a
-- live vacancy from the company form renews it; this trigger is the boundary,
-- since a browser session could otherwise write any created_at over REST,
-- including one in the future that would pin a vacancy to the top.
--
-- For a signed-in caller who is not an admin:
--   INSERT  - created_at is always now().
--   UPDATE  - a changed created_at becomes now() if the last one is at least
--             24 hours old; otherwise the old value is kept (the rest of the
--             edit is saved, the vacancy just does not move).
-- The service role (cron, imports, API routes) and admins are not touched.
--
-- Idempotent. ASCII only.

create or replace function public.vacancy_bump_guard()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if coalesce(auth.role(), '') <> 'authenticated' or public.is_admin() then
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.created_at := now();
  elsif new.created_at is distinct from old.created_at then
    if old.created_at <= now() - interval '24 hours' then
      new.created_at := now();
    else
      new.created_at := old.created_at;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_vacancy_bump_guard on public.vacancies;
create trigger trg_vacancy_bump_guard
  before insert or update on public.vacancies
  for each row execute function public.vacancy_bump_guard();
