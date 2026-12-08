-- monobank's EUR/UAH rate, for the subscription's hryvnia prices: the euro
-- price times this rate, rounded up to a whole hryvnia (lib/fxRate.ts).
-- Refreshed weekly by api/cron/fx-rate, and whenever a reader finds it more
-- than seven days old. One row per pair.
--
-- Public figures, so anyone may read them; only the service role writes.
-- Idempotent and ASCII only.

create table if not exists fx_rates (
  pair        text primary key,          -- 'EUR/UAH'
  rate        numeric not null,          -- the rate prices are computed with
  rate_buy    numeric,
  rate_sell   numeric,
  source      text not null default 'monobank',
  source_date timestamptz,               -- the bank's own timestamp
  fetched_at  timestamptz not null default now()
);

alter table fx_rates enable row level security;
drop policy if exists "Anyone reads fx rates" on fx_rates;
create policy "Anyone reads fx rates" on fx_rates for select using (true);

notify pgrst, 'reload schema';
