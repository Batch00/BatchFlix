-- Already run by hand in the Supabase SQL editor on 2026-12-28. Safe to run again.
-- Keeps the demo account's watch dates current with a nightly job (09:10 UTC).

begin;

-- Slides every date in the BatchFlix demo forward together, so the newest watch is
-- always yesterday. Gaps, ratings and order stay the same. Only the demo account.
create or replace function batchflix.roll_demo_dates()
returns integer
language plpgsql
set search_path = ''
as $$
declare
  demo constant uuid := '64de1bd5-bba6-4963-a798-fe06315739da';
  newest date;
  days integer;
begin
  select max(d) into newest from (
    select watched_date as d from batchflix.user_media where user_id = demo
    union all
    select watched_date from batchflix.tv_progress where user_id = demo
  ) x;
  days := ((now() at time zone 'America/Chicago')::date - 1) - newest;
  if days is null or days <= 0 then
    return 0;
  end if;

  update batchflix.user_media
  set watched_date = watched_date + days,
      created_at = least(created_at + make_interval(days => days), now())
  where user_id = demo;

  update batchflix.tv_progress
  set watched_date = watched_date + days
  where user_id = demo and watched_date is not null;

  return days;
end;
$$;

revoke execute on function batchflix.roll_demo_dates() from public, anon, authenticated, service_role;

select cron.schedule('demo-roll-batchflix', '10 9 * * *', 'select batchflix.roll_demo_dates()');

commit;

select batchflix.roll_demo_dates() as days_moved;

select count(*) filter (where watched_date is not null) as watched,
  min(watched_date) as first_watch, max(watched_date) as last_watch,
  count(*) filter (where watched_date >= current_date - 30) as last_30_days
from batchflix.user_media
where user_id = '64de1bd5-bba6-4963-a798-fe06315739da';
