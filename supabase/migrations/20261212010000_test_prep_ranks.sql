-- Test trainer by rank (the owner's wish, 11 December 2026: an AB and a Chief
-- Officer get different tests). A question lists the ranks it suits
-- (lib/testPrepTopics.ts RANKS: os, ab, bosun, 3o, 2o, co, master, wiper,
-- motorman, 4e, 3e, 2e, ce, eto); empty means any rank, as for the Marlins
-- English questions. An attempt remembers the rank it was taken for.
-- Idempotent; ASCII only.

alter table public.test_questions
  add column if not exists ranks text[] not null default '{}';

create index if not exists test_questions_ranks_idx
  on public.test_questions using gin (ranks);

alter table public.test_attempts
  add column if not exists rank text;
