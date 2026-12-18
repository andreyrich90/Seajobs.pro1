-- "Report a mistake" in the English course's lessons, like the test trainer's
-- test_reports. Written by api/english-course with the service role only;
-- read and closed on /admin/english-course. No policies: service role only.
create table if not exists public.course_reports (
  id uuid primary key default gen_random_uuid(),
  lesson_slug text not null,
  step text,
  lang text,
  message text not null,
  seafarer_id uuid references public.profiles(id) on delete set null,
  ip_hash text,
  status text not null default 'open' check (status in ('open', 'closed')),
  created_at timestamptz not null default now()
);
create index if not exists course_reports_created_idx on public.course_reports (created_at desc);
create index if not exists course_reports_ip_idx on public.course_reports (ip_hash, created_at);
alter table public.course_reports enable row level security;
