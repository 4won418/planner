-- The aquarium, next to the garden in the same row. Apply before the app that uses it. Safe to re-run.
alter table public.garden add column if not exists tank jsonb not null default '{}'; -- { on: shown instead of the garden, owned: [item], placed: { item: item } }
