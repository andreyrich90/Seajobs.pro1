-- The maritime English course splits into tracks (the owner's wish, 14 December
-- 2026): common lessons for everyone (the gangway, the crewing call, safety),
-- deck and engine, each for ratings, officers or both, and the galley.
-- Idempotent; ASCII only.

alter table public.course_lessons
  add column if not exists track text not null default 'common',
  add column if not exists audience text not null default 'all';

do $$ begin
  alter table public.course_lessons
    add constraint course_lessons_track_check check (track in ('common', 'deck', 'engine', 'galley'));
exception when duplicate_object then null; end $$;

do $$ begin
  alter table public.course_lessons
    add constraint course_lessons_audience_check check (audience in ('all', 'ratings', 'officers'));
exception when duplicate_object then null; end $$;

-- The lessons written before the split.
update public.course_lessons set track = 'common', audience = 'all'
  where slug in ('joining-the-ship', 'crewing-interview', 'numbers-by-ear');
update public.course_lessons set track = 'deck', audience = 'all'
  where slug = 'pilot-on-board';
