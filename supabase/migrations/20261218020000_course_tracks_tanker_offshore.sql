-- The course gains two tracks: tanker and offshore (18 December 2026).
alter table public.course_lessons drop constraint if exists course_lessons_track_check;
alter table public.course_lessons add constraint course_lessons_track_check
  check (track in ('common', 'deck', 'engine', 'tanker', 'offshore', 'galley'));
