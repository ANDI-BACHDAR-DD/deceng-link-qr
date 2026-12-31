import type { default as JsQr } from "jsqr";

export type Pixels = { data: Uint8ClampedArray; width: number; height: number };

/** The text of a code in a picture, by bytes, so that é arrives as é. */
export function scanPixels(jsQR: typeof JsQr, { data, width, height }: Pixels, inverted = true): string | null {
  const found = jsQR(data, width, height, { inversionAttempts: inverted ? "attemptBoth" : "dontInvert" });
  if (!found) return null;
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(new Uint8Array(found.binaryData)) || null;
  } catch {
    return found.data || null;
  }
}

/**
 * How to look at a photo: the whole of it at several sizes, then parts of it closer up. The scanner misses codes whose dots are
 * very big or very small, so a size that fails says little about the next one.
 */
export function* views(width: number, height: number): Generator<{ x: number; y: number; width: number; height: number; scale: number }> {
  const longest = Math.max(width, height);
  const whole = { x: 0, y: 0, width, height };
  const sizes = [900, 600, 1400, 400, 250];
  // A photo is never made larger, except for the first look at a small one.
  for (const size of sizes) if (size < longest * 1.5) yield { ...whole, scale: size / longest };
  if (longest <= 170) yield { ...whole, scale: 2 };
  for (const share of [0.7, 0.5]) {
    const part = { width: Math.round(width * share), height: Math.round(height * share) };
    for (const [across, down] of [[0.5, 0.5], [0.5, 0.25], [0.5, 0.75]] as const) {
      const place = { ...part, x: Math.round((width - part.width) * across), y: Math.round((height - part.height) * down) };
      for (const size of [700, 450]) yield { ...place, scale: size / Math.max(part.width, part.height) };
    }
  }
}

/** Finds the code in a photo or screenshot. The picture is read on this device and goes nowhere. */
export async function readPicture(file: Blob): Promise<string | null> {
  const picture = await createImageBitmap(file);
  try {
    const { default: jsQR } = await import("jsqr");
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return null;
    for (const view of views(picture.width, picture.height)) {
      canvas.width = Math.max(1, Math.round(view.width * view.scale));
      canvas.height = Math.max(1, Math.round(view.height * view.scale));
      // Transparent pictures have black dots on nothing, which would read as black on black.
      context.fillStyle = "#fff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.imageSmoothingQuality = "high";
      context.drawImage(picture, view.x, view.y, view.width, view.height, 0, 0, canvas.width, canvas.height);
      const text = scanPixels(jsQR, context.getImageData(0, 0, canvas.width, canvas.height));
      if (text) return text;
      // Lets the page draw between two looks.
      await new Promise((resolve) => setTimeout(resolve));
    }
    return null;
  } finally {
    picture.close();
  }
}

/** Reads a finished code back, near and far, and only counts what comes out letter for letter. */
export async function readsBack(draw: (pixels: number) => Promise<HTMLCanvasElement>, payload: string, modules: number): Promise<boolean> {
  const { default: jsQR } = await import("jsqr");
  for (const perModule of [7, 4]) {
    const canvas = await draw(modules * perModule);
    const image = canvas.getContext("2d", { willReadFrequently: true })?.getImageData(0, 0, canvas.width, canvas.height);
    if (!image || scanPixels(jsQR, image, false) !== payload) return false;
  }
  return true;
}
