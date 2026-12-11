-- Årsbudget: budgettet på kategorien gælder for hele kalenderåret (fx rejser, gaver) i stedet for pr. måned. Kan køres flere gange.
alter table public.categories add column if not exists budget_year boolean not null default false;
