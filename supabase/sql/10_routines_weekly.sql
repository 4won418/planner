-- Times a week on any days (0 = fixed weekdays). Apply before the app that sends it. Safe to re-run.
alter table public.routines add column if not exists weekly smallint not null default 0 check (weekly between 0 and 7);
