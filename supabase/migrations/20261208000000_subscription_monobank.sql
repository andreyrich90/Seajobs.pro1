-- The seafarer subscription moves to monobank acquiring (December 2026).
--
-- Plans on sale become 1, 3 and 12 months (EUR 5 / 8 / 12, also in USD and
-- UAH); the old Buy Me a Coffee plans (3, 6, 12 months) stay valid for rows
-- already stored and for the one-week offer below.
--
-- A checkout row now records which provider it was opened with, the currency
-- and price shown, and monobank's invoice id, which is how the webhook finds
-- it: nothing is matched by e-mail or by time for monobank.
--
-- subscription_offers: seafarers who opened a checkout before the switch and
-- never paid get the old prices for one week after the reminder e-mail
-- (api/admin/subscription, action "offer"). One row per seafarer.
--
-- Idempotent and ASCII only. Run it before the code that uses it is live.

alter table seafarer_subscriptions drop constraint if exists seafarer_subscriptions_plan_check;
alter table seafarer_subscriptions add constraint seafarer_subscriptions_plan_check
  check (plan in ('1m', '3m', '6m', '12m'));
alter table seafarer_subscriptions drop constraint if exists seafarer_subscriptions_months_check;
alter table seafarer_subscriptions add constraint seafarer_subscriptions_months_check
  check (months in (1, 3, 6, 12));

-- A euro or hryvnia checkout has no dollar price.
alter table seafarer_subscriptions alter column price_usd drop not null;

alter table seafarer_subscriptions
  add column if not exists provider   text not null default 'buymeacoffee',
  add column if not exists currency   text,
  add column if not exists price      numeric,
  add column if not exists invoice_id text,
  add column if not exists offer      boolean not null default false;

alter table seafarer_subscriptions drop constraint if exists seafarer_subscriptions_provider_check;
alter table seafarer_subscriptions add constraint seafarer_subscriptions_provider_check
  check (provider in ('buymeacoffee', 'monobank', 'manual'));

create unique index if not exists idx_seafarer_subscriptions_invoice
  on seafarer_subscriptions (invoice_id) where invoice_id is not null;

create table if not exists subscription_offers (
  seafarer_id uuid primary key references seafarers(id) on delete cascade,
  email       text not null,
  lang        text not null default 'en',
  sent_at     timestamptz not null default now(),
  expires_at  timestamptz not null
);

-- Service role only: the offer is read and written by API routes.
alter table subscription_offers enable row level security;

notify pgrst, 'reload schema';
