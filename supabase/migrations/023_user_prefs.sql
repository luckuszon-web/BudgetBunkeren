-- Personlige indstillinger, der følger dig på alle enheder: forsidens opsætning, butiksnavne, budgetgrupper,
-- skjulte kategorier og månedens tjek. Én række pr. bruger. Kan køres flere gange.
create table if not exists public.user_prefs (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  prefs jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.user_prefs enable row level security;
do $$ begin
  create policy own_user_prefs on public.user_prefs for all using (user_id = auth.uid()) with check (user_id = auth.uid());
exception when duplicate_object then null; end $$;
