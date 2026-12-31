import qrcode from "qrcode-generator";

export type Level = "L" | "M" | "Q" | "H";
/** A QR code as a grid: dark[y * size + x] is 1 where the code is dark. */
export type Matrix = { size: number; dark: Uint8Array };

/** Null when the text is too long for any QR code. */
export function encode(text: string, level: Level = "M"): Matrix | null {
  // Only bytes reach the encoder, one per character, so that é and 😀 arrive as UTF-8.
  const bytes = Array.from(new TextEncoder().encode(text), (byte) => String.fromCharCode(byte)).join("");
  const code = qrcode(0, level);
  try {
    code.addData(bytes, "Byte");
    code.make();
  } catch {
    return null;
  }
  const size = code.getModuleCount();
  const dark = new Uint8Array(size * size);
  for (let y = 0; y < size; y += 1) for (let x = 0; x < size; x += 1) dark[y * size + x] = code.isDark(y, x) ? 1 : 0;
  return { size, dark };
}

/** The three squares in the corners. */
const isFinder = (x: number, y: number, size: number): boolean => (y < 7 && (x < 7 || x >= size - 7)) || (y >= size - 7 && x < 7);

/** The middles of the smaller squares, which help a scanner with a bent or tilted code. The smallest codes have none. */
export function alignments(size: number): { x: number; y: number }[] {
  const version = (size - 17) / 4;
  if (version < 2) return [];
  const count = Math.floor(version / 7) + 2;
  const step = version === 32 ? 26 : Math.ceil((size - 13) / (count * 2 - 2)) * 2;
  const places = [6, ...Array.from({ length: count - 1 }, (_, index) => size - 7 - step * (count - 2 - index))];
  return places.flatMap((y) => places.map((x) => ({ x, y }))).filter(({ x, y }) => !isFinder(x, y, size));
}

const marks = new Map<number, Uint8Array>();

/** Whether a module belongs to one of the marks that scanners look for first. Those are drawn whole, never dot by dot. */
export function isMark(x: number, y: number, size: number): boolean {
  let map = marks.get(size);
  if (!map) {
    map = new Uint8Array(size * size);
    for (let row = 0; row < size; row += 1) for (let column = 0; column < size; column += 1) if (isFinder(column, row, size)) map[row * size + column] = 1;
    for (const mark of alignments(size)) for (let row = mark.y - 2; row <= mark.y + 2; row += 1) map.fill(1, row * size + mark.x - 2, row * size + mark.x + 3);
    marks.set(size, map);
  }
  return map[y * size + x] === 1;
}
