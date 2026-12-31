-- Deceng Link & QR. Everything sits in its own schema, so the app shares a Supabase project, and with it the accounts, with
-- Deceng PDF and Deceng Media.

create schema if not exists deceng_link;

create table deceng_link.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text check (char_length(email) <= 320),
  full_name text check (char_length(full_name) <= 120),
  created_at timestamptz not null default now()
);

create table deceng_link.short_links (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references deceng_link.profiles (id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,46}[a-z0-9]$'),
  -- Web addresses only: a link that runs a script or opens a file never gets in.
  destination_url text not null check (char_length(destination_url) <= 2048 and destination_url ~* '^https?://[^[:space:][:cntrl:]]+$'),
  title text check (char_length(title) <= 120),
  is_active boolean not null default true,
  click_count integer not null default 0 check (click_count >= 0),
  created_at timestamptz not null default now()
);
create index short_links_owner_idx on deceng_link.short_links (owner_id, created_at desc);

-- A click is a moment, a kind of device and the name of a site. There is no column for an address, a cookie or a user agent.
create table deceng_link.link_clicks (
  id uuid primary key default gen_random_uuid(),
  link_id uuid not null references deceng_link.short_links (id) on delete cascade,
  device_type text not null default 'unknown' check (device_type in ('mobile', 'tablet', 'desktop', 'unknown')),
  referrer text check (char_length(referrer) <= 253 and referrer ~ '^[a-z0-9.-]+$'),
  clicked_at timestamptz not null default now()
);
create index link_clicks_link_idx on deceng_link.link_clicks (link_id, clicked_at desc);

-- [{"id": "a1", "label": "Shop", "url": "https://...", "icon": "store", "highlight": false}, ...]
create function deceng_link.valid_links(links jsonb) returns boolean
  language sql immutable parallel safe set search_path = ''
  as $$
    select pg_catalog.jsonb_typeof(links) = 'array'
      and pg_catalog.jsonb_array_length(case when pg_catalog.jsonb_typeof(links) = 'array' then links else '[]'::jsonb end) <= 24
      and not exists (
        select 1 from pg_catalog.jsonb_array_elements(case when pg_catalog.jsonb_typeof(links) = 'array' then links else '[]'::jsonb end) as link
        where pg_catalog.jsonb_typeof(link) <> 'object'
          or link - array['id', 'label', 'url', 'icon', 'highlight'] <> '{}'::jsonb
          or pg_catalog.jsonb_typeof(link -> 'id') is distinct from 'string'
          or pg_catalog.jsonb_typeof(link -> 'label') is distinct from 'string'
          or pg_catalog.jsonb_typeof(link -> 'url') is distinct from 'string'
          or pg_catalog.jsonb_typeof(link -> 'icon') is distinct from 'string'
          or pg_catalog.jsonb_typeof(link -> 'highlight') is distinct from 'boolean'
          or pg_catalog.char_length(link ->> 'id') not between 1 and 40
          or pg_catalog.char_length(link ->> 'label') not between 1 and 80
          or pg_catalog.char_length(link ->> 'icon') > 40
          or pg_catalog.char_length(link ->> 'url') > 2048
          or (link ->> 'url') !~* '^(https?://|mailto:|tel:)[^[:space:][:cntrl:]]+$'
      )
  $$;

create function deceng_link.valid_vcard(card jsonb) returns boolean
  language sql immutable parallel safe set search_path = ''
  as $$
    select pg_catalog.jsonb_typeof(card) = 'object'
      and case when pg_catalog.jsonb_typeof(card) = 'object' then card - array['phone', 'email', 'company', 'website'] = '{}'::jsonb else false end
      and not exists (
        select 1 from pg_catalog.jsonb_each(case when pg_catalog.jsonb_typeof(card) = 'object' then card else '{}'::jsonb end) as part
        where pg_catalog.jsonb_typeof(part.value) <> 'string' or pg_catalog.char_length(part.value #>> '{}') > 320
      )
      and coalesce(card ->> 'website', '') ~* '^(https?://[^[:space:][:cntrl:]]+)?$'
  $$;

create table deceng_link.bio_profiles (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique default auth.uid() references deceng_link.profiles (id) on delete cascade,
  username text not null unique check (
    username ~ '^[a-z0-9][a-z0-9_]{1,28}[a-z0-9]$'
    -- Names that could pass for the people who run the site.
    and username not in ('admin', 'administrator', 'deceng', 'official', 'support', 'help', 'security', 'staff', 'root', 'system')
  ),
  display_name text not null check (char_length(btrim(display_name)) between 1 and 80),
  bio text check (char_length(bio) <= 280),
  -- A web address, or a small picture written into the row itself. SVG stays out, because it can carry scripts.
  avatar_url text check (
    char_length(avatar_url) <= 160000
    and avatar_url ~ '^(https://[^[:space:][:cntrl:]]+|data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+)$'
  ),
  theme_accent text not null default 'indigo' check (theme_accent in ('indigo', 'cyan', 'emerald', 'rose', 'amber', 'graphite')),
  vcard_json jsonb not null default '{}'::jsonb check (deceng_link.valid_vcard(vcard_json)),
  links_json jsonb not null default '[]'::jsonb check (deceng_link.valid_links(links_json)),
  updated_at timestamptz not null default now()
);

create function deceng_link.touch() returns trigger
  language plpgsql set search_path = ''
  as $$ begin new.updated_at := pg_catalog.now(); return new; end $$;
create trigger touch before update on deceng_link.bio_profiles for each row execute function deceng_link.touch();

-- What the server knows about a secret note: unreadable text and when to forget it. No owner, and no place for a key.
create table deceng_link.secret_notes (
  id uuid primary key default gen_random_uuid(),
  ciphertext_base64 text not null check (char_length(ciphertext_base64) between 24 and 24576 and ciphertext_base64 ~ '^[A-Za-z0-9+/]+={0,2}$'),
  iv_base64 text not null check (iv_base64 ~ '^[A-Za-z0-9+/]{16}$'),
  burn_after_read boolean not null default true,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  check (expires_at > created_at and expires_at <= created_at + interval '7 days')
);
create index secret_notes_expiry_idx on deceng_link.secret_notes (expires_at);

-- Locked from the first moment. The policies that open the tables to their owners follow in the next migration.
alter table deceng_link.profiles enable row level security;
alter table deceng_link.short_links enable row level security;
alter table deceng_link.link_clicks enable row level security;
alter table deceng_link.bio_profiles enable row level security;
alter table deceng_link.secret_notes enable row level security;
