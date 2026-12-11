-- Test trainer (/test-prep): practice questions written for SeaJobs.pro in
-- the format of the Marlins English test and CES, and the attempts of
-- signed-in seafarers. The correct answers must never reach a browser before
-- a test is finished, so both tables are service-role only: no policies, and
-- no grants to anon or authenticated. api/test-prep serves questions without
-- their answers and grades on the server.
-- Idempotent; ASCII only.

create table if not exists public.test_questions (
  id uuid primary key default gen_random_uuid(),
  test text not null check (test in ('marlins', 'ces')),
  topic text not null,
  level text not null default 'medium' check (level in ('easy', 'medium', 'hard')),
  question text not null,
  options jsonb not null check (jsonb_typeof(options) = 'array' and jsonb_array_length(options) = 4),
  correct smallint not null check (correct between 0 and 3),
  explanation text,
  -- draft until an admin publishes it; off is taken out of tests.
  status text not null default 'draft' check (status in ('draft', 'live', 'off')),
  created_at timestamptz not null default now()
);

create index if not exists test_questions_topic_live_idx
  on public.test_questions (topic) where status = 'live';

create table if not exists public.test_attempts (
  id uuid primary key default gen_random_uuid(),
  seafarer_id uuid not null references public.profiles (id) on delete cascade,
  test text not null,
  topic text,
  full_test boolean not null default false,
  question_ids uuid[] not null,
  answers smallint[] not null,
  score integer not null,
  total integer not null,
  created_at timestamptz not null default now()
);

create index if not exists test_attempts_seafarer_idx
  on public.test_attempts (seafarer_id, created_at desc);

alter table public.test_questions enable row level security;
alter table public.test_attempts enable row level security;

revoke all on public.test_questions from anon, authenticated;
revoke all on public.test_attempts from anon, authenticated;
