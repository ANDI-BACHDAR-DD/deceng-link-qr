-- Where visits come from, by country only. The address of the visitor is used by the hosting to work it out, and never gets here.
alter table deceng_link.link_clicks add column country text check (country ~ '^[A-Z]{2}$');
create or replace view public.deceng_link_clicks with (security_invoker = true) as
  select id, link_id, device_type, referrer, clicked_at, country from deceng_link.link_clicks;

-- Enough for any shop or committee, and a ceiling for anybody who wants to fill the table.
create function deceng_link.limit_links() returns trigger
  language plpgsql set search_path = ''
  as $$
  begin
    if (select count(*) from deceng_link.short_links where owner_id = new.owner_id) >= 500 then
      raise exception 'An account can have 500 links' using errcode = '53400';
    end if;
    return new;
  end $$;
create trigger limit_links before insert on deceng_link.short_links for each row execute function deceng_link.limit_links();
revoke all on function deceng_link.limit_links() from public, anon;

drop function public.deceng_link_resolve(text, text, text);
/* Where a short link leads. Counts the visit in the same step. Null for a link that is paused or doesn't exist. */
create function public.deceng_link_resolve(link_slug text, device text default 'unknown', referrer_host text default null, country_code text default null) returns text
  language plpgsql volatile security definer set search_path = ''
  as $$
  declare
    found_id uuid;
    destination text;
    host text := nullif(lower(referrer_host), '');
  begin
    select id, destination_url into found_id, destination from deceng_link.short_links where slug = lower(link_slug) and is_active;
    -- Chat apps open every link to draw a preview. That is not a visit.
    if found_id is null or device = 'bot' then return destination; end if;
    update deceng_link.short_links set click_count = click_count + 1 where id = found_id;
    insert into deceng_link.link_clicks (link_id, device_type, referrer, country) values (
      found_id,
      case when device in ('mobile', 'tablet', 'desktop') then device else 'unknown' end,
      case when char_length(host) <= 253 and host ~ '^[a-z0-9.-]+$' then host end,
      case when country_code ~ '^[A-Z]{2}$' then country_code end
    );
    return destination;
  end $$;
revoke all on function public.deceng_link_resolve(text, text, text, text) from public, anon, authenticated;
grant execute on function public.deceng_link_resolve(text, text, text, text) to anon, authenticated;

/* The numbers for one link, counted here so that no list of clicks has to travel. Runs with the rights of whoever asks, so a
   stranger gets zeros. Days begin at midnight where the owner is. */
create function public.deceng_link_stats(link uuid, days integer default 30, zone text default 'Asia/Jakarta') returns jsonb
  language plpgsql stable security invoker set search_path = ''
  as $$
  declare
    first_day date;
    today date := (now() at time zone zone)::date;
  begin
    if days is null or days not in (7, 30, 90) then raise exception 'Unknown period' using errcode = '22023'; end if;
    first_day := today - (days - 1);
    return (
      with visits as materialized (
        select (clicked_at at time zone zone)::date as day, device_type, referrer, country
        from deceng_link.link_clicks
        where link_id = link and clicked_at >= (first_day::timestamp at time zone zone)
      )
      select jsonb_build_object(
        'total', (select count(*) from visits),
        'days', (select jsonb_agg(jsonb_build_object('day', d::date, 'visits', (select count(*) from visits where day = d::date)) order by d) from generate_series(first_day::timestamp, today::timestamp, interval '1 day') as d),
        'devices', (select coalesce(jsonb_agg(jsonb_build_object('name', device_type, 'visits', n) order by n desc, device_type), '[]'::jsonb) from (select device_type, count(*) as n from visits group by 1) as a),
        'referrers', (select coalesce(jsonb_agg(jsonb_build_object('name', referrer, 'visits', n) order by n desc, referrer), '[]'::jsonb) from (select referrer, count(*) as n from visits group by 1 order by n desc, 1 limit 6) as b),
        'countries', (select coalesce(jsonb_agg(jsonb_build_object('name', country, 'visits', n) order by n desc, country), '[]'::jsonb) from (select country, count(*) as n from visits group by 1 order by n desc, 1 limit 6) as c)
      )
    );
  end $$;
revoke all on function public.deceng_link_stats(uuid, integer, text) from public, anon, authenticated;
grant execute on function public.deceng_link_stats(uuid, integer, text) to authenticated;
