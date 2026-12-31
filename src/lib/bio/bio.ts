import type { Accent, BioCard, BioLink, BioProfile } from "@/lib/database.types";
import { normalizePhone } from "@/lib/phone";
import { detect, parseUrl } from "@/lib/qr/detect";
import { escapeCard } from "@/lib/qr/payload";

/** What a visitor may see of a bio page. */
export type Bio = Omit<BioProfile, "id" | "owner_id" | "updated_at">;

export const EMPTY_BIO: Bio = { username: "", display_name: "", bio: null, avatar_url: null, theme_accent: "indigo", vcard_json: {}, links_json: [] };

/** Each accent in the three strengths that a page needs. White text can be read on the first, dark text on the other two. */
export const THEMES: Record<Accent, { name: string; deep: string; soft: string; page: string }> = {
  indigo: { name: "Indigo", deep: "#4338ca", soft: "#e0e4ff", page: "#f1f3ff" },
  cyan: { name: "Lagoon", deep: "#0e6f86", soft: "#d6f1f7", page: "#edf8fb" },
  emerald: { name: "Leaf", deep: "#047857", soft: "#d8f5e8", page: "#edf8f3" },
  rose: { name: "Rose", deep: "#be123c", soft: "#ffdde4", page: "#fff2f4" },
  amber: { name: "Amber", deep: "#a14a06", soft: "#ffeacb", page: "#fff7ea" },
  graphite: { name: "Graphite", deep: "#1f2433", soft: "#dfe3ec", page: "#f2f4f8" },
};

export const ICONS = ["link", "chat", "store", "map", "camera", "video", "music", "work", "code", "book", "calendar", "gift", "mail", "phone"] as const;
export type IconName = (typeof ICONS)[number];

const HOSTS: readonly [RegExp, IconName, string][] = [
  [/(^|\.)wa\.me$|whatsapp\.com$/, "chat", "WhatsApp"],
  [/(^|\.)(t\.me|telegram\.org)$/, "chat", "Telegram"],
  [/(^|\.)instagram\.com$/, "camera", "Instagram"],
  [/(^|\.)tiktok\.com$/, "video", "TikTok"],
  [/(^|\.)(youtube\.com|youtu\.be)$/, "video", "YouTube"],
  [/(^|\.)(spotify\.com|soundcloud\.com)$/, "music", "Listen"],
  [/(^|\.)(tokopedia\.com|shopee\.co\.id|bukalapak\.com|lazada\.co\.id|gofood\.link)$/, "store", "Shop"],
  [/(^|\.)(maps\.app\.goo\.gl|goo\.gl)$/, "map", "Find us"],
  [/(^|\.)(linkedin\.com|behance\.net|dribbble\.com)$/, "work", "Portfolio"],
  [/(^|\.)github\.com$/, "code", "GitHub"],
];

/** Takes what people have at hand, a number, an email, a place or an address, and makes a link with a fitting name and icon. */
export function linkFrom(text: string): Pick<BioLink, "label" | "url" | "icon"> | null {
  const found = detect(text);
  if (found?.kind === "whatsapp") return { url: found.payload, label: "WhatsApp", icon: "chat" };
  if (found?.kind === "email") return { url: found.payload, label: "Email", icon: "mail" };
  if (found?.kind === "place") return { url: found.payload, label: "Find us", icon: "map" };
  if (found?.kind !== "link") return null;
  const url = new URL(found.payload);
  if (/(^|\.)google\.[a-z.]+$/.test(url.hostname) && url.pathname.startsWith("/maps")) return { url: url.href, label: "Find us", icon: "map" };
  const known = HOSTS.find(([host]) => host.test(url.hostname));
  return { url: url.href, label: known?.[2] ?? url.hostname.replace(/^www\./, ""), icon: known?.[1] ?? "link" };
}

/** Names that could pass for the people who run the site. The database refuses the same ones. */
export const RESERVED: readonly string[] = ["admin", "administrator", "deceng", "official", "support", "help", "security", "staff", "root", "system"];
export const isUsername = (text: string): boolean => /^[a-z0-9][a-z0-9_]{1,28}[a-z0-9]$/.test(text);
export const cleanUsername = (text: string): string => text.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[\s.-]+/g, "_").replace(/[^a-z0-9_]/g, "").replace(/^_+/, "").slice(0, 30);

/** The first thing that keeps a page from being published, in the order in which the form shows it. */
export function bioProblem(bio: Bio): string | null {
  if (!bio.display_name.trim()) return "Add the name that people should see.";
  if (!isUsername(bio.username)) return "Choose an address of 3 to 30 letters, numbers or underscores.";
  if (RESERVED.includes(bio.username)) return "This address is reserved. Choose another one.";
  const { phone = "", email = "", website = "" } = bio.vcard_json;
  if (phone.trim() && !normalizePhone(phone)) return "The phone number in the contact card is incomplete.";
  if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) return "The email address in the contact card is incomplete.";
  if (website.trim() && !parseUrl(website.trim())) return "The website in the contact card is incomplete.";
  const nameless = bio.links_json.find(({ label }) => !label.trim());
  if (nameless) return "One of your links has no name.";
  return null;
}

/** The page in the form in which the database keeps it. */
export function tidy(bio: Bio): Bio {
  const { phone = "", email = "", company = "", website = "" } = bio.vcard_json;
  const card: BioCard = {};
  const number = normalizePhone(phone);
  const site = parseUrl(website.trim());
  if (number) card.phone = number;
  if (email.trim()) card.email = email.trim();
  if (company.trim()) card.company = company.trim();
  if (site) card.website = site.href;
  return { ...bio, display_name: bio.display_name.trim(), bio: bio.bio?.trim() || null, vcard_json: card, links_json: bio.links_json.map((link) => ({ ...link, label: link.label.trim() })) };
}

export const hasCard = ({ vcard_json: { phone, email } }: Pick<Bio, "vcard_json">): boolean => Boolean(phone || email);

/** Lines of a vCard file end after 75 bytes and go on in the next line after a space. */
function fold(line: string): string {
  const parts: string[] = [];
  let part = "";
  let size = 0;
  for (const letter of line) {
    const bytes = new TextEncoder().encode(letter).length;
    if (size + bytes > (parts.length ? 74 : 75)) {
      parts.push(part);
      part = "";
      size = 0;
    }
    part += letter;
    size += bytes;
  }
  return [...parts, part].join("\r\n ");
}

/** The contact as a file, photo included, that phones offer to save. */
export function contactFile(bio: Bio, page: string): string {
  const words = bio.display_name.trim().split(/\s+/);
  const last = words.length > 1 ? (words.pop() ?? "") : "";
  const { phone, email, company, website } = bio.vcard_json;
  const photo = /^data:image\/(png|jpeg);base64,([A-Za-z0-9+/=]+)$/.exec(bio.avatar_url ?? "");
  const lines = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `N:${escapeCard(last)};${escapeCard(words.join(" "))};;;`,
    `FN:${escapeCard(bio.display_name)}`,
    ...(company ? [`ORG:${escapeCard(company)}`] : []),
    ...(phone ? [`TEL;TYPE=CELL:+${phone}`] : []),
    ...(email ? [`EMAIL:${escapeCard(email)}`] : []),
    ...(website ? [`URL:${website}`] : []),
    `URL:${page}`,
    ...(bio.bio ? [`NOTE:${escapeCard(bio.bio)}`] : []),
    ...(photo ? [`PHOTO;ENCODING=b;TYPE=${photo[1]?.toUpperCase()}:${photo[2]}`] : []),
    "END:VCARD",
  ];
  return `${lines.map(fold).join("\r\n")}\r\n`;
}
