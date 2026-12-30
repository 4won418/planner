-- Personal routines (health) and goals. Safe to re-run.
create table if not exists public.routines (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) <= 60),
  days smallint[] not null default '{0,1,2,3,4,5,6}',   -- 0 = Sunday
  target integer not null default 1 check (target between 1 and 99),
  unit text not null default '' check (char_length(unit) <= 10),
  remind text[] not null default '{}',                  -- 'HH:MM', Seoul time
  log jsonb not null default '{}',                      -- { 'YYYY-MM-DD': times done }
  plans jsonb not null default '{}',                    -- { 'YYYY-MM-DD': { days, target } } from that day on
  kind text not null default 'check' check (kind in ('check', 'pill')),
  slots jsonb not null default '{}',                    -- pill: { morning: 'HH:MM', noon, evening, night }
  taken jsonb not null default '{}',                    -- pill: { 'YYYY-MM-DD': ['morning', ...] }
  note text not null default '' check (char_length(note) <= 100),
  created date not null default current_date,
  sort double precision not null default 0,
  updated_at timestamptz not null default now()
);
create table if not exists public.goals (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) <= 80),
  due date,
  done_at date,
  current numeric not null default 0 check (current >= 0),
  target numeric not null default 1 check (target > 0),
  unit text not null default '' check (char_length(unit) <= 10),
  sort double precision not null default 0,
  updated_at timestamptz not null default now()
);
do $$ declare t text; begin
  foreach t in array array['routines','goals'] loop
    execute format('create index if not exists %I on public.%I (user_id)', t || '_user_idx', t);
    execute format('drop trigger if exists %I on public.%I', t || '_touch', t);
    execute format('create trigger %I before update on public.%I for each row execute function public.touch_updated_at()', t || '_touch', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "own rows" on public.%I', t);
    execute format('create policy "own rows" on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated, service_role', t);
    begin execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null; end;
  end loop;
end $$;
