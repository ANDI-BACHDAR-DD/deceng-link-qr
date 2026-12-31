import { boolean, index, integer, jsonb, pgSchema, text, timestamp, uuid } from "drizzle-orm/pg-core";

/**
 * The tables of supabase/migrations as Drizzle sees them. The migrations stay the source of truth, because policies, grants and
 * checks live there. test/schema.test.ts compares the two, so they can't drift apart.
 */
export const decengLink = pgSchema("deceng_link");

/** What a Bio-Link page shows as one button. */
export type BioLink = { id: string; label: string; url: string; icon: string; highlight: boolean };
export type BioCard = { phone?: string; email?: string; company?: string; website?: string };
export type Accent = "indigo" | "cyan" | "emerald" | "rose" | "amber" | "graphite";
export type Device = "mobile" | "tablet" | "desktop" | "unknown";

const moment = (name: string) => timestamp(name, { withTimezone: true, mode: "string" });

export const profiles = decengLink.table("profiles", {
  id: uuid("id").primaryKey(),
  email: text("email"),
  full_name: text("full_name"),
  created_at: moment("created_at").notNull().defaultNow(),
});

export const shortLinks = decengLink.table("short_links", {
  id: uuid("id").primaryKey().defaultRandom(),
  owner_id: uuid("owner_id").notNull().references(() => profiles.id, { onDelete: "cascade" }),
  slug: text("slug").notNull().unique(),
  destination_url: text("destination_url").notNull(),
  title: text("title"),
  is_active: boolean("is_active").notNull().default(true),
  click_count: integer("click_count").notNull().default(0),
  created_at: moment("created_at").notNull().defaultNow(),
}, (table) => [index("short_links_owner_idx").on(table.owner_id, table.created_at.desc())]);

export const linkClicks = decengLink.table("link_clicks", {
  id: uuid("id").primaryKey().defaultRandom(),
  link_id: uuid("link_id").notNull().references(() => shortLinks.id, { onDelete: "cascade" }),
  device_type: text("device_type").$type<Device>().notNull().default("unknown"),
  referrer: text("referrer"),
  clicked_at: moment("clicked_at").notNull().defaultNow(),
  country: text("country"),
}, (table) => [index("link_clicks_link_idx").on(table.link_id, table.clicked_at.desc())]);

export const bioProfiles = decengLink.table("bio_profiles", {
  id: uuid("id").primaryKey().defaultRandom(),
  owner_id: uuid("owner_id").notNull().unique().references(() => profiles.id, { onDelete: "cascade" }),
  username: text("username").notNull().unique(),
  display_name: text("display_name").notNull(),
  bio: text("bio"),
  avatar_url: text("avatar_url"),
  theme_accent: text("theme_accent").$type<Accent>().notNull().default("indigo"),
  vcard_json: jsonb("vcard_json").$type<BioCard>().notNull().default({}),
  links_json: jsonb("links_json").$type<BioLink[]>().notNull().default([]),
  updated_at: moment("updated_at").notNull().defaultNow(),
});

export const secretNotes = decengLink.table("secret_notes", {
  id: uuid("id").primaryKey().defaultRandom(),
  ciphertext_base64: text("ciphertext_base64").notNull(),
  iv_base64: text("iv_base64").notNull(),
  burn_after_read: boolean("burn_after_read").notNull().default(true),
  expires_at: moment("expires_at").notNull(),
  created_at: moment("created_at").notNull().defaultNow(),
}, (table) => [index("secret_notes_expiry_idx").on(table.expires_at)]);
