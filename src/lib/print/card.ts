import { canvasOf, paint } from "@/lib/qr/draw";
import type { Look } from "@/lib/qr/look";
import type { Matrix } from "@/lib/qr/matrix";

/** A line under the code. Things that people have to type, such as a password, are set in letters that can't be confused. Prices are large. */
export type Detail = { label: string; value: string; exact?: boolean; large?: boolean };
export type Card = { headline: string; details: readonly Detail[]; matrix: Matrix; look: Look };

type Fonts = { sans: string; mono: string };

function fonts(): Fonts {
  const root = getComputedStyle(document.documentElement);
  return { sans: getComputedStyle(document.body).fontFamily, mono: `${root.getPropertyValue("--font-jetbrains")}, monospace` };
}

/** Breaks a text into lines, inside a word only where one word is wider than the card. */
export function wrap(text: string, width: number, measure: (line: string) => number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.trim().split(/\s+/)) {
    const longer = line ? `${line} ${word}` : word;
    if (measure(longer) <= width) {
      line = longer;
      continue;
    }
    if (line) lines.push(line);
    line = "";
    for (const letter of word) {
      if (line && measure(line + letter) > width) {
        lines.push(line);
        line = "";
      }
      line += letter;
    }
  }
  if (line) lines.push(line);
  return lines;
}

type Block = { font: (size: number) => string; size: number; lines: string[]; leading: number };

/** The largest size at which the text keeps to its lines, and every word stays in one piece. */
function fit(context: CanvasRenderingContext2D, text: string, width: number, font: (size: number) => string, largest: number, smallest: number, most: number, leading: number): Block {
  for (let size = largest; ; size *= 0.94) {
    context.font = font(size);
    const measure = (line: string) => context.measureText(line).width;
    const lines = wrap(text, width, measure);
    if ((lines.length <= most && text.split(/\s+/).every((word) => measure(word) <= width)) || size <= smallest) return { font, size, lines: lines.slice(0, most + 1), leading };
  }
}

const heightOf = (block: Block) => block.lines.length * block.size * block.leading;

function write(context: CanvasRenderingContext2D, block: Block, x: number, y: number, colour: string): number {
  context.font = block.font(block.size);
  context.fillStyle = colour;
  context.textBaseline = "alphabetic";
  for (const [index, line] of block.lines.entries()) context.fillText(line, x, y + block.size * (block.leading * index + 0.5 + block.leading / 2 - 0.16));
  return y + heightOf(block);
}

/**
 * Draws a card of any size, upright or lying down, from the same few rules: the headline is as large as it can be, the code keeps
 * its border, and the details stand below or beside it.
 */
export async function drawCard(width: number, height: number, { headline, details, matrix, look }: Card): Promise<HTMLCanvasElement> {
  const { sans, mono } = fonts();
  // Settled, not successful: the stand-in fonts of Next.js point at Arial, which Android and Linux don't have.
  await Promise.allSettled([document.fonts.load(`800 40px ${sans}`), document.fonts.load(`500 40px ${sans}`), document.fonts.load(`600 40px ${mono}`)]);
  const { canvas, context } = canvasOf(width, height);
  const lying = width > height;
  const short = Math.min(width, height);
  const margin = short * 0.085;
  const [ink] = look.ink;

  context.fillStyle = look.paper;
  context.fillRect(0, 0, width, height);
  if ("letterSpacing" in context) context.letterSpacing = "0px";

  // Lying down, the code takes half of the width, and the words line up with its upper and lower edge.
  const half = Math.min(width * 0.5, height - margin * 2);
  const column = lying ? width - half - margin * 3 : width - margin * 2;
  const heavy = (size: number) => `800 ${size}px ${sans}`;
  const title = fit(context, headline || " ", column, heavy, short * 0.135, short * 0.06, lying ? 4 : 2, 1.04);
  const parts = details.map((detail) => ({
    label: fit(context, detail.label, column, (size) => `500 ${size}px ${sans}`, short * 0.036, short * 0.03, 1, 1.35),
    value: fit(context, detail.value, column, detail.exact ? (size) => `600 ${size}px ${mono}` : (size) => `700 ${size}px ${sans}`, short * (detail.large ? 0.15 : 0.062), short * 0.034, 1, detail.large ? 1.15 : 1.25),
  }));
  const gap = short * 0.03;
  const below = parts.reduce((sum, part) => sum + heightOf(part.label) + heightOf(part.value) + gap, -gap * Math.min(1, parts.length));

  let codeAt: { x: number; y: number; side: number };
  let detailsAt: { x: number; y: number };
  if (lying) {
    const top = (height - half) / 2;
    codeAt = { x: margin * 1.25, y: top, side: half };
    const x = margin * 2.25 + half;
    write(context, title, x, top - title.size * 0.12, ink);
    detailsAt = { x, y: top + half - below };
  } else {
    const start = write(context, title, margin, margin - title.size * 0.12, ink) + gap * 1.6;
    const room = height - margin - below - (parts.length ? gap * 1.8 : 0) - start;
    const side = Math.min(width - margin * 2, room);
    codeAt = { x: margin, y: start + (room - side) / 2, side };
    detailsAt = { x: margin, y: height - margin - below };
  }
  await paint(context, matrix, look, codeAt.x, codeAt.y, codeAt.side);

  let y = detailsAt.y;
  for (const { label, value } of parts) {
    context.globalAlpha = 0.72;
    y = write(context, label, detailsAt.x, y, ink);
    context.globalAlpha = 1;
    y = write(context, value, detailsAt.x, y, ink) + gap;
  }
  return canvas;
}
