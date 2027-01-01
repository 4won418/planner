-- Coupang products shown on the 추천 영양제 cards. Signed-in people read; only the supplement-picks function writes.
create table if not exists public.supplement_picks (
  supplement text not null,
  type text not null check (type in ('가성비', '효능')),
  product text not null check (char_length(product) between 1 and 100),
  reason text not null default '' check (char_length(reason) <= 80),
  price integer check (price > 0),
  count integer check (count > 0),
  url text not null check (url ~ '^https://(link|www)\.coupang\.com/'),
  checked_at date not null,
  primary key (supplement, type)
);
alter table public.supplement_picks enable row level security;
revoke all on public.supplement_picks from anon, authenticated;
grant select on public.supplement_picks to authenticated;
grant select, insert, update, delete on public.supplement_picks to service_role;
drop policy if exists "signed-in read" on public.supplement_picks;
create policy "signed-in read" on public.supplement_picks for select to authenticated using (true);
