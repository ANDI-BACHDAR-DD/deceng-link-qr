import { formatPhone, normalizePhone } from "@/lib/phone";
import type { ToolSlug } from "@/lib/tools";
import { crc16 } from "./crc16";

export type ContentKind = "link" | "whatsapp" | "wifi" | "place" | "email" | "qris" | "text";

export type Content = {
  kind: ContentKind;
  /** What goes into the code. */
  payload: string;
  label: string;
  /** What happens to the person who scans it. */
  effect: string;
  /** Something that stops the code from working. */
  warning?: string;
  /** The tool that does more with this kind of content. */
  tool: { slug: ToolSlug; offer: string };
};

const BARE_DOMAIN = /^(?:[\p{L}\p{N}](?:[\p{L}\p{N}-]*[\p{L}\p{N}])?\.)+\p{L}{2,}(?::\d+)?(?:[/?#]\S*)?$/u;
const PLACE = /^(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)$/;

export function parseUrl(text: string): URL | null {
  if (/\s/.test(text)) return null;
  const candidate = /^https?:\/\//i.test(text) ? text : BARE_DOMAIN.test(text) ? `https://${text}` : null;
  return candidate && URL.canParse(candidate) ? new URL(candidate) : null;
}

/** One field of a Wi-Fi login. */
export function wifiField(text: string, field: string): string {
  return new RegExp(`(?:^WIFI:|;)${field}:((?:\\\\.|[^\\\\;])*)`, "i").exec(text)?.[1]?.replace(/\\(.)/g, "$1") ?? "";
}

/** Works out what somebody pasted, and what a phone has to read to do something useful with it. */
export function detect(raw: string): Content | null {
  const text = raw.trim();
  if (!text) return null;

  if (/^000201\d{6}/.test(text)) {
    const intact = /6304[0-9A-F]{4}$/i.test(text) && crc16(text.slice(0, -4)) === text.slice(-4).toUpperCase();
    return {
      kind: "qris",
      payload: text,
      label: "QRIS payment code",
      effect: "Opens a payment in any app that takes QRIS",
      ...(intact ? {} : { warning: "The checksum at the end doesn't match, so payment apps will refuse this code. Copy it again, all of it." }),
      tool: { slug: "qris-dynamic", offer: "Fill in the amount" },
    };
  }
  if (/^WIFI:/i.test(text)) {
    const name = wifiField(text, "S");
    return {
      kind: "wifi",
      payload: text,
      label: "Wi-Fi login",
      effect: name ? `Joins the network ${name}` : "Joins a network",
      ...(name ? {} : { warning: "The name of the network is missing. It goes after S:" }),
      tool: { slug: "qr-studio", offer: "Turn it into a table card" },
    };
  }
  const place = PLACE.exec(text);
  if (place?.[1] && place[2] && Math.abs(Number(place[1])) <= 90 && Math.abs(Number(place[2])) <= 180) {
    return {
      kind: "place",
      payload: `https://www.google.com/maps/search/?api=1&query=${place[1]},${place[2]}`,
      label: "Place on the map",
      effect: `Opens Google Maps at ${place[1]}, ${place[2]}`,
      tool: { slug: "qr-studio", offer: "Add colours or a logo" },
    };
  }
  const phone = normalizePhone(text);
  if (phone) {
    return {
      kind: "whatsapp",
      payload: `https://wa.me/${phone}`,
      label: "WhatsApp number",
      effect: `Starts a chat with ${formatPhone(phone)}`,
      tool: { slug: "qr-studio", offer: "Add a message or a logo" },
    };
  }
  if (/^(?:mailto:)?[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i.test(text)) {
    const address = text.replace(/^mailto:/i, "");
    return { kind: "email", payload: `mailto:${address}`, label: "Email address", effect: `Starts an email to ${address}`, tool: { slug: "qr-studio", offer: "Make a contact card" } };
  }
  const url = parseUrl(text);
  if (url) {
    // The address as it was typed, because some sites care about every character of it.
    const payload = /^https?:\/\//i.test(text) ? text : `https://${text}`;
    return { kind: "link", payload, label: "Link", effect: `Opens ${url.hostname.replace(/^www\./, "")}`, tool: { slug: "qr-studio", offer: "Add colours or a logo" } };
  }
  return { kind: "text", payload: text, label: "Text", effect: "Shows this text, even without internet", tool: { slug: "qr-studio", offer: "Add colours or a logo" } };
}
