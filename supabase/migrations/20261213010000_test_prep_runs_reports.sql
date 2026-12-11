-- The test trainer's measurements and its error reports.
--
-- test_runs: one row per test handed out, signed in or not, so the admin can
-- see how many start, how many finish, the scores, where they came from
-- (?from= on /test-prep: vacancy, landing, article...) and how many then
-- pressed "subscribe". No user id, no IP: only whether the reader was signed
-- in. test_attempts stays the signed-in reader's own history.
--
-- test_reports: "report a mistake" under a question, read and closed from
-- /admin/test-prep. ip_hash only rate-limits; it is a salted hash, never the
-- address.
--
-- Both service role only. Idempotent; ASCII only.

create table if not exists public.test_runs (
  id uuid primary key default gen_random_uuid(),
  test text not null,
  topic text,
  rank text,
  full_test boolean not null default false,
  signed_in boolean not null default false,
  locale text,
  source text,
  total integer,
  score integer,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  sub_click_at timestamptz
);

create index if not exists test_runs_started_idx on public.test_runs (started_at desc);

create table if not exists public.test_reports (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.test_questions (id) on delete cascade,
  seafarer_id uuid references public.profiles (id) on delete set null,
  message text not null check (char_length(message) between 3 and 1000),
  status text not null default 'open' check (status in ('open', 'closed')),
  ip_hash text,
  created_at timestamptz not null default now()
);

create index if not exists test_reports_open_idx on public.test_reports (created_at desc) where status = 'open';
create index if not exists test_reports_ip_idx on public.test_reports (ip_hash, created_at desc);

alter table public.test_runs enable row level security;
alter table public.test_reports enable row level security;
revoke all on public.test_runs from anon, authenticated;
revoke all on public.test_reports from anon, authenticated;
