-- Hourly price job: Supabase pg_cron + pg_net call the protected Vercel route.
-- Replace the two placeholders before running (scripts/setup-db.ts does this automatically from env).
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.unschedule('pfl-hourly-snapshot')
  where exists (select 1 from cron.job where jobname = 'pfl-hourly-snapshot');

select cron.schedule(
  'pfl-hourly-snapshot',
  '2 * * * *',                                 -- every hour at :02 UTC
  $$
  select net.http_post(
    url := '__APP_URL__/api/cron/snapshot',
    headers := jsonb_build_object('Content-Type','application/json','x-cron-secret','__CRON_SECRET__'),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  );
  $$
);
