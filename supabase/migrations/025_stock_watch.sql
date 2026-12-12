-- Smart Watchlist: gemte aktier med egne noter/niveauer og alarmer, som serveren tjekker automatisk.
-- Serveren kører kl. 17:45 og 22:15 UTC mandag-fredag (efter de europæiske og amerikanske børser lukker).
-- Genbruger den natlige hentnings opsætning (adresse og hemmelig nøgle). Kan køres flere gange.
create table if not exists public.stock_watch (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  symbol text not null,
  name text not null default '',
  currency text not null default '',
  status text not null default 'interessant',         -- interessant | afventer | ejer
  note text not null default '',
  buy_price numeric(14, 4),
  target_price numeric(14, 4),
  stop_loss numeric(14, 4),
  active boolean not null default true,
  last_analysis jsonb,                                  -- seneste fulde analyse: score, anbefaling, dato, AI-forslag til alarmer
  signal jsonb,                                         -- serverens seneste tjek: teknisk score, trend, sete nyheder, seneste kvartal
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, symbol)
);
alter table public.stock_watch enable row level security;
do $$ begin
  create policy own_stock_watch on public.stock_watch for all using (user_id = auth.uid()) with check (user_id = auth.uid());
exception when duplicate_object then null; end $$;

create table if not exists public.stock_alerts (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  symbol text not null,
  title text not null default '',
  kind text not null default 'price',                  -- price | technical | analysis | news | combined
  rule jsonb not null,                                  -- { conds: [{ ind, op, value?, value2? }], mode, n?, tf, base?, baseScore? }
  repeat boolean not null default false,
  active boolean not null default true,
  source text not null default 'manual',               -- manual | ai
  priority text not null default 'normal',             -- hoej | normal | lav
  reason text not null default '',
  purpose text not null default '',
  caveat text not null default '',
  expires_at date,
  last_fired_at timestamptz,
  last_state jsonb,
  created_at timestamptz not null default now()
);
create index if not exists stock_alerts_user on public.stock_alerts (user_id, symbol);
alter table public.stock_alerts enable row level security;
do $$ begin
  create policy own_stock_alerts on public.stock_alerts for all using (user_id = auth.uid()) with check (user_id = auth.uid());
exception when duplicate_object then null; end $$;

do $$
declare cmd text;
begin
  if exists (select 1 from cron.job where jobname = 'stock-watch-eu') then perform cron.unschedule('stock-watch-eu'); end if;
  if exists (select 1 from cron.job where jobname = 'stock-watch-us') then perform cron.unschedule('stock-watch-us'); end if;
  select command into cmd from cron.job where jobname = 'nightly-bank-sync';
  if cmd is null or position('''{}''::jsonb' in cmd) = 0 then
    raise notice 'Den natlige hentning (nightly-bank-sync) blev ikke fundet – aktieovervågningen er ikke sat op.';
  else
    perform cron.schedule('stock-watch-eu', '45 17 * * 1-5', replace(cmd, '''{}''::jsonb', '''{"action":"stocks"}''::jsonb'));
    perform cron.schedule('stock-watch-us', '15 22 * * 1-5', replace(cmd, '''{}''::jsonb', '''{"action":"stocks"}''::jsonb'));
  end if;
exception when undefined_table or invalid_schema_name then
  raise notice 'pg_cron findes ikke – aktieovervågningen er ikke sat op.';
end $$;
