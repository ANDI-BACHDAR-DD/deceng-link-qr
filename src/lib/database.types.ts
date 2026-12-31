import type { Accent, BioCard, BioLink, bioProfiles, Device, linkClicks, profiles, shortLinks } from "@/db/schema";

/** The Data API as supabase-js sees it: the views and functions of 0003_deceng_link_data_api.sql, with rows taken from the Drizzle schema. */
type Table<Row, Insert, Update> = { Row: Row; Insert: Insert; Update: Update; Relationships: [] };

export type Profile = typeof profiles.$inferSelect;
export type ShortLink = typeof shortLinks.$inferSelect;
export type LinkClick = typeof linkClicks.$inferSelect;
export type BioProfile = typeof bioProfiles.$inferSelect;
type Count = { name: string | null; visits: number };
export type Stats = { total: number; days: { day: string; visits: number }[]; devices: Count[]; referrers: Count[]; countries: Count[] };
export type Totals = { links: number; clicks: number; username: string | null };
export type { Accent, BioCard, BioLink, Device };

type LinkInput = Pick<ShortLink, "slug" | "destination_url"> & Partial<Pick<ShortLink, "title" | "is_active">>;
type BioInput = Pick<BioProfile, "username" | "display_name"> & Partial<Pick<BioProfile, "bio" | "avatar_url" | "theme_accent" | "vcard_json" | "links_json">>;

export type Database = {
  public: {
    Tables: {
      deceng_link_profiles: Table<Profile, Pick<Profile, "id"> & Partial<Pick<Profile, "email" | "full_name">>, Partial<Pick<Profile, "full_name">>>;
      deceng_link_links: Table<ShortLink, LinkInput, Partial<LinkInput>>;
      deceng_link_bio: Table<BioProfile, BioInput, Partial<BioInput>>;
    };
    Views: {
      deceng_link_clicks: { Row: LinkClick; Relationships: [] };
      deceng_link_totals: { Row: Totals; Relationships: [] };
    };
    Functions: {
      deceng_link_resolve: { Args: { link_slug: string; device?: Device | "bot"; referrer_host?: string | null; country_code?: string | null }; Returns: string | null };
      deceng_link_stats: { Args: { link: string; days?: 7 | 30 | 90; zone?: string }; Returns: Stats };
      deceng_link_public_bio: { Args: { bio_username: string }; Returns: Omit<BioProfile, "id" | "owner_id">[] };
      deceng_link_create_note: { Args: { ciphertext: string; iv: string; burn?: boolean; minutes?: 15 | 60 | 1440 | 10080 }; Returns: { id: string; expires_at: string }[] };
      deceng_link_open_note: { Args: { note_id: string }; Returns: { ciphertext_base64: string; iv_base64: string; burned: boolean }[] };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
