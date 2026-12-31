import jsQR from "jsqr";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { crc16 } from "@/lib/qr/crc16";
import { detect } from "@/lib/qr/detect";
import { toSvg } from "@/lib/qr/draw";
import { colourProblem, contrast, DEFAULT_LOOK, holeFor, levelFor, PALETTES, parseLook, type Look } from "@/lib/qr/look";
import { alignments, encode, type Matrix } from "@/lib/qr/matrix";

/** Draws the code the way it is saved, then reads it with a scanner that knows nothing about how it was made. */
async function scan(matrix: Matrix | null, pixels = 640, look: Look = DEFAULT_LOOK): Promise<string | undefined> {
  if (!matrix) return undefined;
  const { data, info } = await sharp(Buffer.from(toSvg(matrix, look))).resize(pixels, pixels).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const read = jsQR(new Uint8ClampedArray(data), info.width, info.height);
  return read ? new TextDecoder().decode(new Uint8Array(read.binaryData)) : undefined;
}
const qris = (() => {
  const body = "00020101021126570011ID.CO.QRIS.WWW0118936009140000000001021500000000000000105204581253033605802ID5910KOPI TUGU 6010YOGYAKARTA6304";
  return body + crc16(body);
})();

describe("codes can be read by a scanner", () => {
  it.each([
    "https://deceng-link-qr.vercel.app",
    "https://wa.me/6281234567890?text=Halo%20kak",
    "WIFI:T:WPA;S:Kopi Tugu;P:tugu\\;2026;;",
    "Selamat pagi, café sudah buka ☕️ — 東京",
    qris,
    "Panjang sekali. ".repeat(30),
  ])("%s", async (text) => {
    expect(await scan(encode(text))).toBe(text);
  });
  it.each(["L", "M", "Q", "H"] as const)("at level %s", async (level) => {
    expect(await scan(encode("https://example.com/a", level))).toBe("https://example.com/a");
  });
  it.each([160, 1024])("at %i pixels", async (pixels) => {
    expect(await scan(encode("https://deceng-link-qr.vercel.app"), pixels)).toBe("https://deceng-link-qr.vercel.app");
  });
  it("and gives up politely on a text no code can hold", () => {
    expect(encode("x".repeat(2331))).not.toBeNull();
    expect(encode("x".repeat(2332))).toBeNull();
  });
});

describe("looks", () => {
  // A dark disc with a hole in it, as busy as a simple logo.
  const mark = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320"><circle cx="160" cy="160" r="155" fill="#4a2412"/><circle cx="160" cy="160" r="60" fill="#fff"/></svg>');
  it.each(PALETTES.flatMap((palette) => (["rounded", "dots", "square"] as const).map((shape) => [palette.name, shape, palette] as const)))("%s in %s can be read, with and without a logo", async (_, shape, palette) => {
    const logo = `data:image/png;base64,${(await sharp(mark).png().toBuffer()).toString("base64")}`;
    const text = "WIFI:T:WPA;S:Kopi Tugu;P:tugu2026;;";
    for (const look of [{ ...DEFAULT_LOOK, ...palette, shape }, { ...DEFAULT_LOOK, ...palette, shape, logo }]) expect(await scan(encode(text, levelFor(look)), 480, look)).toBe(text);
    expect(colourProblem(palette)).toBeNull();
  });
  it("give a logo at most a sixteenth of the code, which level H can repair", () => {
    for (let size = 21; size <= 177; size += 4) {
      const hole = holeFor(size, "logo");
      expect(hole % 2).toBe(1);
      expect(hole ** 2 / size ** 2).toBeLessThan(0.0625);
    }
    expect(levelFor({ level: "L", logo: "x" })).toBe("H");
    expect(levelFor({ level: "L", logo: null })).toBe("L");
  });
  it("warn about colours that scanners can't tell apart", () => {
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21);
    expect(colourProblem({ ink: ["#000000", "#ffe0b0"], paper: "#ffffff" })).toMatch(/too close/);
    expect(colourProblem({ ink: ["#ffffff", "#ffffff"], paper: "#000000" })).toMatch(/Light dots/);
  });
  it("come back from storage, and lose whatever doesn't belong there", () => {
    const look: Look = { shape: "dots", ink: ["#111111", "#222222"], paper: "#fafafa", level: "Q", logo: null };
    expect(parseLook(JSON.stringify(look))).toEqual(look);
    expect(parseLook(JSON.stringify({ ink: ["red", '"/><script>'], paper: "url(x)", logo: "https://evil.example/x.png", level: "Z" }))).toEqual(DEFAULT_LOOK);
    expect(parseLook("{")).toEqual(DEFAULT_LOOK);
    expect(parseLook(null)).toEqual(DEFAULT_LOOK);
  });
});

describe("the marks that are drawn whole", () => {
  it("are where the encoder puts them, in every size of code", () => {
    const seen = new Set<number>();
    for (let length = 1; length <= 2331; length += 12) {
      const code = encode("x".repeat(length));
      if (!code || seen.has(code.size)) continue;
      seen.add(code.size);
      const dark = (x: number, y: number) => code.dark[y * code.size + x];
      for (const { x, y } of alignments(code.size)) expect([dark(x, y), dark(x + 1, y), dark(x + 2, y), dark(x - 2, y - 2), dark(x - 1, y - 1)]).toEqual([1, 0, 1, 1, 0]);
    }
    expect(seen.size).toBeGreaterThan(36);
  });
});

describe("crc16", () => {
  it("agrees with the published check value", () => expect(crc16("123456789")).toBe("29B1"));
  it("keeps its leading zeros", () => expect(crc16("")).toBe("FFFF"));
});

describe("detect", () => {
  it.each([
    ["https://example.com/A?b=1#c", "link", "https://example.com/A?b=1#c"],
    ["tokopedia.com/kopi", "link", "https://tokopedia.com/kopi"],
    ["0812-3456-7890", "whatsapp", "https://wa.me/6281234567890"],
    ["+62 812 3456 7890", "whatsapp", "https://wa.me/6281234567890"],
    ["-7.7829, 110.3671", "place", "https://www.google.com/maps/search/?api=1&query=-7.7829,110.3671"],
    ["andi@mail.ugm.ac.id", "email", "mailto:andi@mail.ugm.ac.id"],
    ["WIFI:T:WPA;S:Kopi Tugu;P:x;;", "wifi", "WIFI:T:WPA;S:Kopi Tugu;P:x;;"],
    ["javascript:alert(1)", "text", "javascript:alert(1)"],
    ["Rp 45.000", "text", "Rp 45.000"],
    ["99.5, 200", "text", "99.5, 200"],
    ["buka jam 7.30 ya", "text", "buka jam 7.30 ya"],
    ["https://", "text", "https://"],
    ["12345", "text", "12345"],
  ])("takes %s for a %s", (text, kind, payload) => {
    expect(detect(`  ${text}\n`)).toMatchObject({ kind, payload });
  });
  it("says what a scan does", () => {
    expect(detect("0812-3456-7890")?.effect).toBe("Starts a chat with +62 812-3456-7890");
    expect(detect("WIFI:T:WPA;S:Kopi\\; Tugu;P:x;;")?.effect).toBe("Joins the network Kopi; Tugu");
    expect(detect("WIFI:T:WPA;P:S:x;;")?.warning).toBeDefined();
  });
  it("knows an intact QRIS from a damaged one", () => {
    expect(detect(qris)).toMatchObject({ kind: "qris", payload: qris });
    expect(detect(qris)?.warning).toBeUndefined();
    expect(detect(qris.replace("TUGU", "TUGA"))?.warning).toMatch(/checksum/);
    expect(detect(qris.slice(0, -2))?.warning).toMatch(/checksum/);
  });
  it("has nothing to say about nothing", () => expect(detect("  \n")).toBeNull());
});
