-- Product picture on the 추천 영양제 cards, served by Coupang.
alter table public.supplement_picks add column if not exists image text check (image ~ '^https://([a-z0-9-]+\.)+(coupangcdn|coupang)\.com/');
