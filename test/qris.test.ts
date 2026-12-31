import jsQR from "jsqr";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { crc16 } from "@/lib/qr/crc16";
import { toSvg } from "@/lib/qr/draw";
import { encode } from "@/lib/qr/matrix";
import { scanPixels, views } from "@/lib/qr/scan";
import { MAX_AMOUNT, readQris, rupiah, withAmount, type Qris } from "@/lib/qris/qris";
import { parseTlv, writeTlv, type Field } from "@/lib/qris/tlv";

/** Example of the EMVCo specification for merchant-presented codes, with the checksum that EMVCo printed. */
const EMVCO = "00020101021229300012D156000000000510A93FO3230Q31280012D15600000001030812345678520441115802CN5914BEST TRANSPORT6007BEIJING64200002ZH0104最佳运输0202北京540523.7253031565502016233030412340603***0708A60086670902ME91320016A0112233449988770708123456786304A13A";

const seal = (fields: Field[]) => {
  const body = `${writeTlv(fields)}6304`;
  return body + crc16(body);
};
const SHOP: Field[] = [
  { tag: "00", value: "01" },
  { tag: "01", value: "11" },
  { tag: "26", value: writeTlv([{ tag: "00", value: "ID.CO.CONTOH.WWW" }, { tag: "01", value: "936000000000000000" }, { tag: "02", value: "000000000000001" }, { tag: "03", value: "UMI" }]) },
  { tag: "51", value: writeTlv([{ tag: "00", value: "ID.CO.QRIS.WWW" }, { tag: "02", value: "ID1020000000000" }, { tag: "03", value: "UMI" }]) },
  { tag: "52", value: "5814" },
  { tag: "53", value: "360" },
  { tag: "58", value: "ID" },
  { tag: "59", value: "KOPI TUGU" },
  { tag: "60", value: "YOGYAKARTA" },
  { tag: "61", value: "55232" },
  { tag: "62", value: "0703A01" },
];
const change = (tag: string, value: string | null) => seal(SHOP.flatMap((field) => (field.tag !== tag ? [field] : value === null ? [] : [{ tag, value }])));
const shop = (payload = seal(SHOP)): Qris => {
  const reading = readQris(payload);
  if (!reading.ok) throw new Error(reason(payload));
  return reading.qris;
};
const reason = (payload: string) => {
  const reading = readQris(payload);
  return reading.ok ? "accepted" : reading.reason;
};

describe("EMVCo fields", () => {
  it("agree with the published example, checksum included", () => {
    expect(crc16(EMVCO.slice(0, -4))).toBe("A13A");
    const fields = parseTlv(EMVCO);
    expect(fields?.find(({ tag }) => tag === "59")?.value).toBe("BEST TRANSPORT");
    expect(writeTlv(fields ?? [])).toBe(EMVCO);
  });
  it.each(["0", "0002", "000201X", "00020101", "5903AB", "ab02xx", "0000"])("refuse %s", (text) => expect(parseTlv(text)).toBeNull());
  it("refuse to write what doesn't fit", () => expect(() => writeTlv([{ tag: "62", value: "x".repeat(100) }])).toThrow(RangeError));
});

describe("readQris", () => {
  it("knows the shop", () => expect(shop()).toMatchObject({ merchant: "KOPI TUGU", city: "YOGYAKARTA", nmid: "ID1020000000000", extra: false }));
  it("forgives what copying adds", () => expect(shop(`  ${seal(SHOP).slice(0, 60)}\r\n${seal(SHOP).slice(60)}\n`).merchant).toBe("KOPI TUGU"));
  it("takes a checksum in small letters", () => expect(readQris(seal(SHOP).slice(0, -4) + seal(SHOP).slice(-4).toLowerCase()).ok).toBe(true));
  it("takes a code that leaves out tag 01, which means permanent", () => expect(readQris(change("01", null)).ok).toBe(true));
  it("sees a tip or a fee", () => expect(shop(seal([...SHOP.slice(0, 6), { tag: "55", value: "01" }, ...SHOP.slice(6)])).extra).toBe(true));
  it.each([
    ["a link", "https://example.com", /isn't a QRIS/],
    ["one changed letter", seal(SHOP).replace("TUGU", "TUGA"), /checksum/],
    ["a cut-off copy", seal(SHOP).slice(0, -10), /checksum/],
    ["a code for one bill", change("01", "12"), /works once/],
    ["another currency", change("53", "156"), /rupiah/],
    ["another country", change("58", "SG"), /rupiah/],
    ["the Chinese example of EMVCo", EMVCO, /rupiah/],
  ])("refuses %s", (_, payload, words) => expect(reason(payload)).toMatch(words));
});

describe("withAmount", () => {
  const before = parseTlv(seal(SHOP)) ?? [];
  it.each([1, 500, 45_000, 1_250_000, MAX_AMOUNT])("writes Rp%i and touches nothing else", (amount) => {
    const payload = withAmount(shop(), amount);
    const after = parseTlv(payload) ?? [];
    expect(payload.slice(-4)).toBe(crc16(payload.slice(0, -4)));
    expect(after.map(({ tag }) => tag)).toEqual(["00", "01", "26", "51", "52", "53", "54", "58", "59", "60", "61", "62", "63"]);
    expect(after.find(({ tag }) => tag === "01")?.value).toBe("12");
    expect(after.find(({ tag }) => tag === "54")?.value).toBe(String(amount));
    const others = (fields: Field[]) => fields.filter(({ tag }) => !["01", "54", "63"].includes(tag));
    expect(others(after)).toEqual(others(before));
  });
  it("gives the exact text for Rp45.000", () => {
    expect(withAmount(shop(), 45_000)).toContain("52045814530336054054500058" + "02ID5909KOPI TUGU6010YOGYAKARTA");
  });
  it("adds tag 01 right after 00 where the shop left it out", () => expect(withAmount(shop(change("01", null)), 1000).startsWith("000201010212")).toBe(true));
  it("replaces an amount that is already there", () => {
    const priced = shop(seal([...SHOP.slice(0, 6), { tag: "54", value: "999" }, ...SHOP.slice(6)]));
    expect(parseTlv(withAmount(priced, 5000))?.filter(({ tag }) => tag === "54")).toEqual([{ tag: "54", value: "5000" }]);
  });
  it("makes a code for one bill, which can't be used as a start again", () => expect(reason(withAmount(shop(), 45_000))).toMatch(/works once/));
  it.each([0, -1, 1.5, MAX_AMOUNT + 1, Number.NaN])("refuses Rp%s", (amount) => expect(() => withAmount(shop(), amount)).toThrow(RangeError));
});

describe("rupiah", () => {
  it.each([[0, "0"], [500, "500"], [45_000, "45.000"], [10_000_000, "10.000.000"]])("%i is written %s", (amount, text) => expect(rupiah(amount)).toBe(text));
});

describe("photos", () => {
  /** Looks at a picture the way readPicture does, with sharp in the place of the canvas. */
  async function read(picture: Buffer): Promise<string | null> {
    const { width = 0, height = 0 } = await sharp(picture).metadata();
    for (const view of views(width, height)) {
      const { data, info } = await sharp(picture).extract({ left: view.x, top: view.y, width: view.width, height: view.height }).resize(Math.round(view.width * view.scale), Math.round(view.height * view.scale)).flatten({ background: "#fff" }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      const text = scanPixels(jsQR, { data: new Uint8ClampedArray(data), width: info.width, height: info.height });
      if (text) return text;
    }
    return null;
  }
  const payload = seal(SHOP);
  const code = async (size: number) => sharp(Buffer.from(toSvg(encode(payload) ?? { size: 0, dark: new Uint8Array() }))).resize(size, size).png().toBuffer();
  it.each([[3000, 4000, 1500], [1080, 1920, 620], [4000, 3000, 700], [240, 240, 240], [1200, 1200, 1200]])("of %i by %i pixels with a code of %i are read", async (width, height, size) => {
    const photo = await sharp({ create: { width, height, channels: 3, background: "#c9c2b6" } }).composite([{ input: await code(size) }]).jpeg({ quality: 70 }).toBuffer();
    expect(await read(photo)).toBe(payload);
  });
  it("that are tilted, dim and soft are read", async () => {
    const photo = await sharp(await code(1100)).rotate(11, { background: "#777" }).blur(3).linear(0.5, 12).jpeg({ quality: 60 }).toBuffer();
    expect(await read(photo)).toBe(payload);
  });
  it("without a code give nothing", async () => {
    expect(await read(await sharp({ create: { width: 800, height: 600, channels: 3, background: "#889" } }).png().toBuffer())).toBeNull();
  });
});
