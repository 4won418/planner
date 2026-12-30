-- The Monday digest and the calendar import went away with the work screens. Run one statement at a time.
-- The old work tables (tasks, events, memos, ...) are left in place on purpose.
select cron.unschedule('weekly-digest');
select cron.unschedule('calendar-sync');
