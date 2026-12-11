-- Fremhævede budgetposter (vises øverst under Budget). Kan køres flere gange.
alter table public.categories add column if not exists pinned boolean not null default false;
