-- Scannede kvitteringer: hvad AI læste på kvitteringen (butik, dato, varelinjer med gruppe og kategori).
-- Bruges til "Hvad går pengene til" under Værktøjer → Kvitteringer. Billedet gemmes ikke her. Kan køres flere gange.
create table if not exists public.receipt_scans (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  tx_id text,                                   -- posteringen kvitteringen hører til (hvis fundet)
  store text not null default '',
  scan_date date,
  total numeric(12, 2) not null default 0,
  items jsonb not null default '[]'::jsonb,     -- [{ name, amount, group, category_id }]
  created_at timestamptz not null default now()
);
create index if not exists receipt_scans_user on public.receipt_scans (user_id, scan_date);
alter table public.receipt_scans enable row level security;
do $$ begin
  create policy own_receipt_scans on public.receipt_scans for all using (user_id = auth.uid()) with check (user_id = auth.uid());
exception when duplicate_object then null; end $$;
