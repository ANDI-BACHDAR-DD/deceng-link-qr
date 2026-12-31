-- The Data API of Supabase serves the public schema. The views are the door for owners. They run with the rights of whoever asks
-- (security_invoker), so the policies and column grants of the tables decide.

create view public.deceng_link_profiles with (security_invoker = true) as
  select id, email, full_name, created_at from deceng_link.profiles;
create view public.deceng_link_links with (security_invoker = true) as
  select id, owner_id, slug, destination_url, title, is_active, click_count, created_at from deceng_link.short_links;
create view public.deceng_link_clicks with (security_invoker = true) as
  select id, link_id, device_type, referrer, clicked_at from deceng_link.link_clicks;
create view public.deceng_link_bio with (security_invoker = true) as
  select id, owner_id, username, display_name, bio, avatar_url, theme_accent, vcard_json, links_json, updated_at from deceng_link.bio_profiles;
create view public.deceng_link_totals with (security_invoker = true) as
  select
    count(*)::integer as links,
    coalesce(sum(click_count), 0)::integer as clicks,
    (select username from deceng_link.bio_profiles) as username
  from deceng_link.short_links;

revoke all on public.deceng_link_profiles, public.deceng_link_links, public.deceng_link_clicks, public.deceng_link_bio, public.deceng_link_totals
  from public, anon, authenticated;
grant select, insert (id, email, full_name), update (full_name) on public.deceng_link_profiles to authenticated;
grant select, insert (slug, destination_url, title, is_active), update (slug, destination_url, title, is_active), delete
  on public.deceng_link_links to authenticated;
grant select on public.deceng_link_clicks, public.deceng_link_totals to authenticated;
grant select, insert (username, display_name, bio, avatar_url, theme_accent, vcard_json, links_json),
  update (username, display_name, bio, avatar_url, theme_accent, vcard_json, links_json), delete
  on public.deceng_link_bio to authenticated;

-- The doors for visitors. They run as the owner of the tables, which is why each takes the exact name or id of one row and gives
-- back only what a visitor may see. None of them can list anything.

/* Where a short link leads. Counts the visit in the same step. Null for a link that is paused or doesn't exist. */
create function public.deceng_link_resolve(link_slug text, device text default 'unknown', referrer_host text default null) returns text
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
    insert into deceng_link.link_clicks (link_id, device_type, referrer) values (
      found_id,
      case when device in ('mobile', 'tablet', 'desktop') then device else 'unknown' end,
      case when char_length(host) <= 253 and host ~ '^[a-z0-9.-]+$' then host end
    );
    return destination;
  end $$;

/* One public page, by its exact name. The account behind it stays out of the answer. */
create function public.deceng_link_public_bio(bio_username text)
  returns table (username text, display_name text, bio text, avatar_url text, theme_accent text, vcard_json jsonb, links_json jsonb, updated_at timestamptz)
  language sql stable security definer set search_path = ''
  as $$
    select b.username, b.display_name, b.bio, b.avatar_url, b.theme_accent, b.vcard_json, b.links_json, b.updated_at
    from deceng_link.bio_profiles as b where b.username = lower(bio_username)
  $$;

/* Keeps an encrypted note for a while. The key is not a parameter, because it never leaves the browser. */
create function public.deceng_link_create_note(ciphertext text, iv text, burn boolean default true, minutes integer default 1440)
  returns table (id uuid, expires_at timestamptz)
  language plpgsql volatile security definer set search_path = ''
  as $$
  begin
    if minutes is null or minutes not in (15, 60, 1440, 10080) then raise exception 'Unknown lifetime' using errcode = '22023'; end if;
    delete from deceng_link.secret_notes as old where old.expires_at <= now();
    -- Anyone may write here without an account, so the table has a ceiling that the free plan can hold.
    if (select count(*) from deceng_link.secret_notes) >= 10000 then raise exception 'Too many notes are waiting to be read' using errcode = '53400'; end if;
    return query
      insert into deceng_link.secret_notes as note (ciphertext_base64, iv_base64, burn_after_read, expires_at)
      values (ciphertext, iv, coalesce(burn, true), now() + make_interval(mins => minutes))
      returning note.id, note.expires_at;
  end $$;

/* Hands over a note and destroys it in one statement, so two people who press the button together can't both get it. */
create function public.deceng_link_open_note(note_id uuid)
  returns table (ciphertext_base64 text, iv_base64 text, burned boolean)
  language plpgsql volatile security definer set search_path = ''
  as $$
  begin
    delete from deceng_link.secret_notes as old where old.expires_at <= now();
    return query
      delete from deceng_link.secret_notes as note where note.id = note_id and note.burn_after_read
      returning note.ciphertext_base64, note.iv_base64, true;
    if found then return; end if;
    return query select note.ciphertext_base64, note.iv_base64, false from deceng_link.secret_notes as note where note.id = note_id and not note.burn_after_read;
  end $$;

revoke all on function
  public.deceng_link_resolve(text, text, text), public.deceng_link_public_bio(text),
  public.deceng_link_create_note(text, text, boolean, integer), public.deceng_link_open_note(uuid)
  from public, anon, authenticated;
grant execute on function
  public.deceng_link_resolve(text, text, text), public.deceng_link_public_bio(text),
  public.deceng_link_create_note(text, text, boolean, integer), public.deceng_link_open_note(uuid)
  to anon, authenticated;
