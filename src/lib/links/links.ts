import { parseUrl } from "@/lib/qr/detect";
import type { Device } from "@/lib/database.types";

/** The same rule as in the database. */
export const isSlug = (text: string): boolean => /^[a-z0-9][a-z0-9-]{1,46}[a-z0-9]$/.test(text);

/** Turns "Promo Lebaran 2027!" into promo-lebaran-2027 while it is being typed. */
export const cleanSlug = (text: string): string => text.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+/, "").slice(0, 48);

/** The same without the dash that a word at the end left behind. */
export const finishSlug = (text: string): string => cleanSlug(text).replace(/-+$/, "");

/** Without 0, o, 1, l and i, because people read these names aloud and type them from paper. */
const LETTERS = "abcdefghjkmnpqrstuvwxyz23456789";
export function randomSlug(length = 6): string {
  // 31 letters fit into a byte eight times. The bytes above that are drawn again, so that every letter is equally likely.
  const letters: string[] = [];
  while (letters.length < length) for (const byte of crypto.getRandomValues(new Uint8Array(length))) if (byte < 248 && letters.length < length) letters.push(LETTERS.charAt(byte % 31));
  return letters.join("");
}

export type Tags = { source: string; medium: string; campaign: string };
export const NO_TAGS: Tags = { source: "", medium: "", campaign: "" };
export const PLACES: readonly { name: string; source: string; medium: string }[] = [
  { name: "Instagram bio", source: "instagram", medium: "bio" },
  { name: "WhatsApp status", source: "whatsapp", medium: "status" },
  { name: "TikTok", source: "tiktok", medium: "bio" },
  { name: "Printed QR", source: "print", medium: "qr" },
];
/** Statistics tools count "Instagram" and "instagram" apart, so everything is written one way. */
export const cleanTag = (text: string): string => text.trim().toLowerCase().replace(/\s+/g, "-");

/** The web address behind what somebody typed, or null. */
export function destinationOf(text: string): string | null {
  const url = parseUrl(text.trim());
  return url && url.href.length <= 2048 ? url.href : null;
}

export function withTags(address: string, tags: Tags): string {
  const url = new URL(address);
  for (const [name, value] of [["utm_source", tags.source], ["utm_medium", tags.medium], ["utm_campaign", tags.campaign]] as const) {
    const clean = cleanTag(value);
    if (clean) url.searchParams.set(name, clean);
  }
  return url.href;
}

const BOTS = /bot\b|crawl|spider|slurp|preview|facebookexternalhit|facebookcatalog|^whatsapp\/|telegram|slack|discord|skype|embedly|quora link|pinterest\/|vkshare|headless|lighthouse|monitor|curl\/|wget\/|python-|axios|node-fetch|go-http/i;

/** What kind of device a visitor has, as far as its browser says. Programs that only draw a preview are told apart. */
export function deviceOf(agent: string | null, mobileHint: string | null = null): Device | "bot" {
  if (!agent) return "unknown";
  if (BOTS.test(agent)) return "bot";
  if (/ipad|tablet|playbook|silk(?!.*mobile)|android(?!.*mobile)/i.test(agent)) return "tablet";
  if (mobileHint === "?1" || /mobi|iphone|ipod|android/i.test(agent)) return "mobile";
  return /windows|macintosh|linux|cros|x11/i.test(agent) ? "desktop" : "unknown";
}

/** The site a visitor came from, by name only. Our own pages don't count. */
export function siteOf(referrer: string | null, ownHost: string | null): string | null {
  if (!referrer || !URL.canParse(referrer)) return null;
  const url = new URL(referrer);
  // Android apps name themselves this way: android-app://com.instagram.android/
  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  return host && host !== ownHost?.split(":")[0]?.replace(/^www\./, "") && /^[a-z0-9.-]+$/.test(host) ? host : null;
}
