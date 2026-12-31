import { crc16 } from "@/lib/qr/crc16";
import { parseTlv, writeTlv, type Field } from "./tlv";

/** Bank Indonesia allows this much in one payment (PADG 24/1/PADG/2022). An app may allow its customer less. */
export const MAX_AMOUNT = 10_000_000;

export type Qris = {
  /** The code as the shop printed it. */
  payload: string;
  merchant: string;
  city: string;
  /** The national number of the shop, which starts with ID. */
  nmid: string | null;
  /** The shop asks for a tip or adds a fee, and the app of the customer will show it on top of the amount. */
  extra: boolean;
};
export type Reading = { ok: true; qris: Qris } | { ok: false; reason: string };

const refuse = (reason: string): Reading => ({ ok: false, reason });
const find = (fields: readonly Field[], tag: string) => fields.find((field) => field.tag === tag)?.value;

function nationalId(fields: readonly Field[]): string | null {
  for (const { tag, value } of fields) {
    if (Number(tag) < 26 || Number(tag) > 51) continue;
    const account = parseTlv(value);
    if (account && find(account, "00")?.toUpperCase() === "ID.CO.QRIS.WWW") return find(account, "02") ?? null;
  }
  return null;
}

/** Reads the QRIS of a shop, and says what is wrong with anything that can't carry an amount. */
export function readQris(raw: string): Reading {
  // Line breaks come from copying. Spaces stay, because names have them.
  const payload = raw.replace(/[\r\n\t]/g, "").trim();
  if (!payload.startsWith("000201")) return refuse("This isn't a QRIS. Use the payment code of the shop, usually the sticker at the counter.");
  const checksum = payload.slice(-4).toUpperCase();
  if (payload.slice(-8, -4) !== "6304" || crc16(payload.slice(0, -4)) !== checksum) return refuse("Part of this QRIS is missing or changed, so its checksum doesn't match. Take the photo again, or copy the whole text.");
  const fields = parseTlv(payload);
  if (!fields) return refuse("This QRIS is written in a way that payment apps can't follow. Ask your provider for a new one.");
  if (find(fields, "58") !== "ID" || find(fields, "53") !== "360") return refuse("This payment code isn't from Indonesia. Only QRIS in rupiah works here.");
  if (find(fields, "01") === "12") return refuse("This QRIS was made for one bill, and works once. Use the permanent one of the shop, usually the sticker at the counter.");
  return {
    ok: true,
    qris: { payload, merchant: find(fields, "59")?.trim() || "Unnamed shop", city: find(fields, "60")?.trim() ?? "", nmid: nationalId(fields), extra: find(fields, "55") !== undefined },
  };
}

/**
 * The same QRIS with the amount written into it: tag 01 says "made for one bill", tag 54 holds the rupiah, and tag 63 is worked out
 * again. Every other field stays as it is and where it is, so the money goes to the same shop.
 */
export function withAmount(qris: Qris, amount: number): string {
  if (!Number.isInteger(amount) || amount < 1 || amount > MAX_AMOUNT) throw new RangeError("The amount must be between Rp1 and Rp10.000.000");
  const fields = parseTlv(qris.payload);
  if (!fields) throw new Error("Not a QRIS");
  const kept = fields.filter(({ tag }) => tag !== "01" && tag !== "54" && tag !== "63");
  // Tag 00 has to come first. The others are in order, and 54 belongs after the currency.
  const place = kept.findIndex(({ tag }) => Number(tag) > 54);
  const [first, ...rest] = [...kept.slice(0, place), { tag: "54", value: String(amount) }, ...kept.slice(place)];
  if (!first) throw new Error("Not a QRIS");
  const body = `${writeTlv([first, { tag: "01", value: "12" }, ...rest])}6304`;
  return body + crc16(body);
}

/** 45000 → 45.000 */
export const rupiah = (amount: number): string => String(amount).replace(/\B(?=(\d{3})+$)/g, ".");
