-- Which languages of an article already had their rank names rewritten in
-- English (the owner's rule, 13 December 2026: "a cadet is a cadet in every
-- language"). Written only by api/admin/article-ranks with the service role:
-- { "ru": "<time>", "ua": "<time>", ... }. A language listed here is skipped,
-- so pressing the button again costs nothing for the texts already done.
alter table public.news_articles
  add column if not exists ranks_en jsonb not null default '{}'::jsonb;
