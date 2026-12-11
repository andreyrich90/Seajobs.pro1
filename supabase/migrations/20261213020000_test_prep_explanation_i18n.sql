-- The test trainer's explanations in the reader's language: {ru, ua, pl, ro}
-- next to the English explanation, filled by "Перевести объяснения" on
-- /admin/test-prep (lib/testPrepTranslate.ts). The questions stay English, as
-- the real tests are; only the "why" is shown in the reader's language, with
-- English as the fallback. Idempotent; ASCII only.

alter table public.test_questions
  add column if not exists explanation_i18n jsonb not null default '{}'::jsonb;
