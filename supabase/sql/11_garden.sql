-- One row per person: items bought and placed, and coins earned. Apply before the app that uses it. Safe to re-run.
create table if not exists public.garden (
  id text primary key,
  user_id uuid not null unique default auth.uid() references auth.users (id) on delete cascade,
  owned text[] not null default '{}',
  placed jsonb not null default '{"dog":"sit"}',        -- { place: item }
  ledger jsonb not null default '{}',                   -- { 'YYYY-MM-DD' | 'w:' + Sunday | 'g:' + goal id: coins }
  started date not null default current_date,
  updated_at timestamptz not null default now()
);
alter table public.garden add column if not exists name text not null default '' check (char_length(name) <= 10);
drop trigger if exists garden_touch on public.garden;
create trigger garden_touch before update on public.garden for each row execute function public.touch_updated_at();
alter table public.garden enable row level security;
revoke all on public.garden from anon;
drop policy if exists "own rows" on public.garden;
create policy "own rows" on public.garden for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
grant select, insert, update, delete on public.garden to authenticated, service_role;
do $$ begin alter publication supabase_realtime add table public.garden; exception when duplicate_object then null; end $$;
