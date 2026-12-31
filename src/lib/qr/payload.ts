import { formatPhone, normalizePhone } from "@/lib/phone";
import { detect, parseUrl, wifiField } from "./detect";

export type ContentType = "link" | "wifi" | "contact" | "whatsapp" | "place" | "text";
export type Security = "WPA" | "WEP" | "nopass";

export type Fields = {
  link: { url: string };
  wifi: { name: string; password: string; security: Security; hidden: boolean };
  contact: { name: string; phone: string; email: string; company: string; website: string };
  whatsapp: { phone: string; message: string };
  place: { where: string };
  text: { text: string };
};
export const EMPTY: Fields = {
  link: { url: "" },
  wifi: { name: "", password: "", security: "WPA", hidden: false },
  contact: { name: "", phone: "", email: "", company: "", website: "" },
  whatsapp: { phone: "", message: "" },
  place: { where: "" },
  text: { text: "" },
};

/** What goes into the code, or the first thing that is still missing. An empty form is not a mistake, so it has no problem to show. */
export type Built = { payload: string; effect: string } | { payload: null; problem: string | null };
const wait = (problem: string | null = null): Built => ({ payload: null, problem });

const escapeWifi = (value: string) => value.replace(/([\\;,:"])/g, "\\$1");

export function wifiPayload({ name, password, security, hidden }: Fields["wifi"]): string {
  const secret = security === "nopass" ? "" : `P:${escapeWifi(password)};`;
  return `WIFI:T:${security};S:${escapeWifi(name)};${secret}${hidden ? "H:true;" : ""};`;
}

export const escapeCard = (value: string) => value.trim().replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/([,;])/g, "\\$1");

/** vCard 3.0, the version that iPhone and Android cameras both save without a question. */
export function vcard({ name, phone, email, company, website }: Fields["contact"]): string {
  const words = name.trim().split(/\s+/);
  const last = words.length > 1 ? (words.pop() ?? "") : "";
  const number = normalizePhone(phone);
  const url = parseUrl(website.trim());
  return [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `N:${escapeCard(last)};${escapeCard(words.join(" "))};;;`,
    `FN:${escapeCard(name)}`,
    ...(company.trim() ? [`ORG:${escapeCard(company)}`] : []),
    ...(number ? [`TEL;TYPE=CELL:+${number}`] : []),
    ...(email.trim() ? [`EMAIL:${escapeCard(email)}`] : []),
    ...(url ? [`URL:${url.href}`] : []),
    "END:VCARD",
  ].join("\r\n");
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const BUILDERS: { [T in ContentType]: (fields: Fields[T]) => Built } = {
  link({ url }) {
    if (!url.trim()) return wait();
    const address = parseUrl(url.trim());
    if (!address) return wait("This isn't a web address yet. It should look like tokopedia.com/kopi");
    return { payload: /^https?:\/\//i.test(url.trim()) ? url.trim() : `https://${url.trim()}`, effect: `Opens ${address.hostname.replace(/^www\./, "")}` };
  },
  wifi(fields) {
    if (!fields.name) return wait(fields.password ? "Type the name of the network, exactly as phones show it." : null);
    if (fields.security === "WPA" && fields.password.length < 8) return wait(fields.password ? "A WPA password has at least 8 characters." : null);
    if (fields.security === "WEP" && !fields.password) return wait();
    return { payload: wifiPayload(fields), effect: `Joins the network ${fields.name}` };
  },
  contact(fields) {
    const { name, phone, email, website } = fields;
    if (!name.trim()) return wait(phone || email ? "Type a name, so the contact can be found again." : null);
    if (phone.trim() && !normalizePhone(phone)) return wait("This phone number is incomplete.");
    if (email.trim() && !EMAIL.test(email.trim())) return wait("This email address is incomplete.");
    if (website.trim() && !parseUrl(website.trim())) return wait("This website address is incomplete.");
    if (!phone.trim() && !email.trim()) return wait("Add a phone number or an email address.");
    return { payload: vcard(fields), effect: `Saves the contact ${name.trim()}` };
  },
  whatsapp({ phone, message }) {
    if (!phone.trim()) return wait();
    const number = normalizePhone(phone);
    if (!number) return wait("This number is incomplete. Write it as 0812… or with its country, as +65…");
    const text = message.trim();
    return { payload: `https://wa.me/${number}${text ? `?text=${encodeURIComponent(text)}` : ""}`, effect: `Starts a chat with ${formatPhone(number)}` };
  },
  place({ where }) {
    const text = where.trim();
    if (!text) return wait();
    const found = detect(text);
    if (found?.kind === "place") return { payload: found.payload, effect: found.effect };
    if (found?.kind === "link") return { payload: found.payload, effect: "Opens this place on the map" };
    return { payload: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(text)}`, effect: `Looks for ${text} on Google Maps` };
  },
  text({ text }) {
    return text.trim() ? { payload: text.trim(), effect: "Shows this text, even without internet" } : wait();
  },
};

export const build = <T extends ContentType>(type: T, fields: Fields[T]): Built => BUILDERS[type](fields);

/** Fills the form from something that was pasted on the start page. */
export function prefill(raw: string): { type: ContentType; fields: Fields } | null {
  const found = detect(raw);
  if (!found) return null;
  const text = raw.trim();
  switch (found.kind) {
    case "link": return { type: "link", fields: { ...EMPTY, link: { url: text } } };
    case "whatsapp": return { type: "whatsapp", fields: { ...EMPTY, whatsapp: { phone: text, message: "" } } };
    case "place": return { type: "place", fields: { ...EMPTY, place: { where: text } } };
    case "email": return { type: "contact", fields: { ...EMPTY, contact: { ...EMPTY.contact, email: text.replace(/^mailto:/i, "") } } };
    case "wifi": {
      const security = wifiField(text, "T").toUpperCase();
      return { type: "wifi", fields: { ...EMPTY, wifi: { name: wifiField(text, "S"), password: wifiField(text, "P"), security: security === "WEP" ? "WEP" : security === "NOPASS" || security === "" ? "nopass" : "WPA", hidden: /^true$/i.test(wifiField(text, "H")) } } };
    }
    default: return { type: "text", fields: { ...EMPTY, text: { text } } };
  }
}
