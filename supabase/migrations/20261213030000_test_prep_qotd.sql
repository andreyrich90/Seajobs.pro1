-- The test trainer's "question of the day" in the Telegram channel
-- (lib/testPrepQotd.ts): when a question was posted, so it is posted once.
-- Idempotent; ASCII only.

alter table public.test_questions add column if not exists qotd_at timestamptz;
