-- The maritime English course (/english-course): lessons and the runs that
-- measure them. A lesson is one row whose content (words, a dialogue, a rule,
-- exercises and a short test) is JSON written in a Claude Code session; its
-- audio is made on the server from /admin/english-course with ElevenLabs and
-- kept as key -> public URL in `audio`. Both tables are service-role only:
-- the pages read them on the server, and a paid lesson's content must never
-- be readable over REST.
-- Idempotent; ASCII only.

create table if not exists public.course_lessons (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  module integer not null,
  position integer not null,
  -- a free lesson is open to everyone; the rest will come with the subscription.
  free boolean not null default false,
  status text not null default 'draft' check (status in ('draft', 'live')),
  title jsonb not null,
  summary jsonb not null default '{}'::jsonb,
  content jsonb not null,
  -- audio key ("w:gangway", "d:main", "p:0", "x:1") -> public URL, and the
  -- storage paths, so a re-voiced file replaces the old one.
  audio jsonb not null default '{}'::jsonb,
  audio_paths jsonb not null default '{}'::jsonb,
  voice_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.course_runs (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid references public.course_lessons (id) on delete cascade,
  lang text,
  signed_in boolean not null default false,
  source text,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  score integer,
  total integer,
  -- "I want the next lessons": the interest the trial lesson exists to measure.
  more_click_at timestamptz
);

create index if not exists course_runs_started_idx on public.course_runs (started_at desc);

alter table public.course_lessons enable row level security;
alter table public.course_runs enable row level security;

revoke all on public.course_lessons from anon, authenticated;
revoke all on public.course_runs from anon, authenticated;
