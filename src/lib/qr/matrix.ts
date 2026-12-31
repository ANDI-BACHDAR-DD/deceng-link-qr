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

/** The three squares in the corners, which are drawn as one shape each. */
export const isFinder = (x: number, y: number, size: number): boolean => (y < 7 && (x < 7 || x >= size - 7)) || (y >= size - 7 && x < 7);
