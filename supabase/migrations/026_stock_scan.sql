-- Natlig scanning til "Find aktier": ca. 700 aktier (Danmark, Norden, Europa, S&P 500) med seneste kurser og score.
-- Offentlige kursdata – alle indloggede må læse, kun serveren skriver. Serveren kører hvert 5. minut kl. 22–23 UTC
-- mandag-fredag og tager en portion ad gangen; dagen efter hentes kun de nye kurser. Kan køres flere gange.
create table if not exists public.stock_scan (
  symbol text primary key,
  region text not null default '',
  name text not null default '',
  currency text not null default '',
  exchange text not null default '',
  price numeric(16, 4),
  bar date,
  change1d numeric(10, 4),
  change1m numeric(10, 4),
  change1y numeric(10, 4),
  from_high numeric(10, 4),
  rsi numeric(6, 1),
  score integer,
  trend text,
  vol_ratio numeric(10, 2),
  hist jsonb,                                           -- seneste ~320 handelsdage { d, c, v } – kun til serveren
  updated_at timestamptz not null default now()
);
alter table public.stock_scan enable row level security;
do $$ begin
  create policy read_stock_scan on public.stock_scan for select to authenticated using (true);
exception when duplicate_object then null; end $$;

do $$
declare cmd text;
begin
  if exists (select 1 from cron.job where jobname = 'stock-scan') then perform cron.unschedule('stock-scan'); end if;
  select command into cmd from cron.job where jobname = 'nightly-bank-sync';
  if cmd is null or position('''{}''::jsonb' in cmd) = 0 then
    raise notice 'Den natlige hentning (nightly-bank-sync) blev ikke fundet – aktiescanningen er ikke sat op.';
  else
    perform cron.schedule('stock-scan', '*/5 22-23 * * 1-5', replace(cmd, '''{}''::jsonb', '''{"action":"stockscan"}''::jsonb'));
  end if;
exception when undefined_table or invalid_schema_name then
  raise notice 'pg_cron findes ikke – aktiescanningen er ikke sat op.';
end $$;
