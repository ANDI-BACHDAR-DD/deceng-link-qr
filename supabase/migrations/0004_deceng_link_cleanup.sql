-- Notes past their time are refused at once and deleted whenever anybody opens or writes one. This job makes sure that they are
-- also gone when nobody does. It needs pg_cron, which Supabase has and a plain Postgres may not.
do $$
begin
  if exists (select 1 from pg_catalog.pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('deceng-link-expired-notes', '*/10 * * * *', 'delete from deceng_link.secret_notes where expires_at <= now()');
  end if;
end $$;
