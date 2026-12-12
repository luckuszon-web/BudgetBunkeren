-- 027: Tre markeringer af aktier + ugentlig AI-rapport for ejede aktier.
-- starred = stjernemarkeret (prioriteret i overblikket), status 'stjerne' = kun stjerne (ingen watchlist),
-- report = seneste ugentlige rapport (skrives af serveren), report_muted = rapporten slået fra for netop denne aktie.
alter table public.stock_watch add column if not exists starred boolean not null default false;
alter table public.stock_watch add column if not exists report_muted boolean not null default false;
alter table public.stock_watch add column if not exists report jsonb;

do $$
declare cmd text;
begin
  if exists (select 1 from cron.job where jobname = 'stock-report') then perform cron.unschedule('stock-report'); end if;
  select command into cmd from cron.job where jobname = 'nightly-bank-sync';
  if cmd is null or position('''{}''::jsonb' in cmd) = 0 then
    raise notice 'Den natlige hentning (nightly-bank-sync) blev ikke fundet – den ugentlige aktierapport er ikke sat op.';
  else
    -- Lørdag kl. 07:15 UTC (8:15/9:15 dansk tid)
    perform cron.schedule('stock-report', '15 7 * * 6', replace(cmd, '''{}''::jsonb', '''{"action":"stockreport"}''::jsonb'));
  end if;
exception when undefined_table or invalid_schema_name then
  raise notice 'pg_cron findes ikke – den ugentlige aktierapport er ikke sat op.';
end $$;
