-- Rows belong to one person, and only that person can list or change them. Visitors never touch a table: they get the four
-- functions of the next migration, each of which answers one question about one row.

create policy own_select on deceng_link.profiles for select to authenticated using (id = (select auth.uid()));
-- The address has to be the one in the token, so nobody can file a profile under the address of somebody else.
create policy own_insert on deceng_link.profiles for insert to authenticated
  with check (id = (select auth.uid()) and email is not distinct from ((select auth.jwt()) ->> 'email'));
create policy own_update on deceng_link.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy own_select on deceng_link.short_links for select to authenticated using (owner_id = (select auth.uid()));
create policy own_insert on deceng_link.short_links for insert to authenticated with check (owner_id = (select auth.uid()));
create policy own_update on deceng_link.short_links for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy own_remove on deceng_link.short_links for delete to authenticated using (owner_id = (select auth.uid()));

-- Clicks are written by the redirect alone. The owner of the link can read them.
create policy own_select on deceng_link.link_clicks for select to authenticated using (
  exists (select 1 from deceng_link.short_links as link where link.id = link_id and link.owner_id = (select auth.uid()))
);

create policy own_select on deceng_link.bio_profiles for select to authenticated using (owner_id = (select auth.uid()));
create policy own_insert on deceng_link.bio_profiles for insert to authenticated with check (owner_id = (select auth.uid()));
create policy own_update on deceng_link.bio_profiles for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy own_remove on deceng_link.bio_profiles for delete to authenticated using (owner_id = (select auth.uid()));

-- Nobody can read, list or change notes directly, signed in or not. This says so out loud.
create policy nobody on deceng_link.secret_notes for all to anon, authenticated using (false) with check (false);

grant usage on schema deceng_link to authenticated;
revoke all on function deceng_link.valid_links(jsonb), deceng_link.valid_vcard(jsonb), deceng_link.touch() from public, anon;
grant execute on function deceng_link.valid_links(jsonb), deceng_link.valid_vcard(jsonb) to authenticated;

grant select, insert (id, email, full_name), update (full_name) on deceng_link.profiles to authenticated;
-- click_count is missing here on purpose: nobody can write their own success.
grant select, insert (slug, destination_url, title, is_active), update (slug, destination_url, title, is_active), delete
  on deceng_link.short_links to authenticated;
grant select on deceng_link.link_clicks to authenticated;
grant select, insert (username, display_name, bio, avatar_url, theme_accent, vcard_json, links_json),
  update (username, display_name, bio, avatar_url, theme_accent, vcard_json, links_json), delete
  on deceng_link.bio_profiles to authenticated;
