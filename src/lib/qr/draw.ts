import { DEFAULT_LOOK, holeFor, type Look, type Shape } from "./look";
import { alignments, isMark, type Matrix } from "./matrix";

/** The border that scanners need, in modules. */
export const QUIET = 4;

const n = (value: number) => Number(value.toFixed(3));

function rounded(x: number, y: number, size: number, radius: number): string {
  const r = Math.min(radius, size / 2);
  const straight = n(size - 2 * r);
  const arc = (dx: number, dy: number) => `a${n(r)} ${n(r)} 0 0 1 ${n(dx)} ${n(dy)}`;
  return `M${n(x + r)} ${n(y)}h${straight}${arc(r, r)}v${straight}${arc(-r, r)}h${-straight}${arc(-r, -r)}v${-straight}${arc(r, -r)}z`;
}

/**
 * How much of its cell a module fills, and how round its corners are, as a share of the cell. Measured, not guessed: with rounder
 * corners on the three big squares, OpenCV read 10 of 64 test pictures (small, tilted, dim, blurred). With these it reads 61, one
 * less than for plain black squares. Dots do as well, as long as they touch and the marks are drawn whole.
 */
const SHAPES: Record<Shape, { fill: number; corner: number }> = { rounded: { fill: 1, corner: 0.24 }, dots: { fill: 1, corner: 0.5 }, square: { fill: 1.04, corner: 0 } };

/** One module at a share of its full size, around its own centre. */
export function modulePath(x: number, y: number, scale = 1, shape: Shape = "rounded"): string {
  const { fill, corner } = SHAPES[shape];
  return rounded(x + (1 - fill * scale) / 2, y + (1 - fill * scale) / 2, fill * scale, corner * scale);
}

/** The marks that scanners look for: rings and centres. To be filled with the even-odd rule, which leaves the ring open. */
export function marksPath(size: number, shape: Shape = "rounded", hole = 0): string {
  const round = shape === "square" ? 0 : 1;
  const small = alignments(size).filter(({ x, y }) => !inHole(x, y, size, hole)).map(({ x, y }) => rounded(x - 2, y - 2, 5, 0.6 * round) + rounded(x - 1, y - 1, 3, 0.36 * round) + rounded(x, y, 1, 0.24 * round)).join("");
  return small + ([[0, 0], [size - 7, 0], [0, size - 7]] as const).map(([x, y]) => rounded(x, y, 7, 0.8 * round) + rounded(x + 1, y + 1, 5, 0.51 * round) + rounded(x + 2, y + 2, 3, 0.36 * round)).join("");
}

/** The opening for a logo. */
export function inHole(x: number, y: number, size: number, hole: number): boolean {
  const start = (size - hole) / 2;
  return x >= start && x < start + hole && y >= start && y < start + hole;
}

/**
 * Everything but the marks, measured in modules. To be filled with the usual rule: squares overlap a little, so that no white lines
 * show between them, and the even-odd rule would cut those overlaps out.
 */
export function dotsPath({ size, dark }: Matrix, shape: Shape = "rounded", hole = 0): string {
  let path = "";
  for (let y = 0; y < size; y += 1) for (let x = 0; x < size; x += 1) if (dark[y * size + x] && !isMark(x, y, size) && !inHole(x, y, size, hole)) path += modulePath(x, y, 1, shape);
  return path;
}

/** Where the logo goes, in modules: inside its opening, with half a module of air on each side. */
export const logoBox = (size: number, hole: number) => ({ at: (size - hole) / 2 + 0.5, side: hole - 1 });

export function toSvg(matrix: Matrix, look: Look = DEFAULT_LOOK): string {
  const { size } = matrix;
  const full = size + QUIET * 2;
  const hole = holeFor(size, look.logo);
  const { at, side } = logoBox(size, hole);
  const plain = look.ink[0] === look.ink[1];
  const ink = plain ? "" : `<defs><linearGradient id="ink" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${size}" y2="${size}"><stop stop-color="${look.ink[0]}"/><stop offset="1" stop-color="${look.ink[1]}"/></linearGradient></defs>`;
  const logo = look.logo ? `<image href="${look.logo}" x="${at}" y="${at}" width="${side}" height="${side}"/>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-QUIET} ${-QUIET} ${full} ${full}" width="1024" height="1024">${ink}<rect x="${-QUIET}" y="${-QUIET}" width="${full}" height="${full}" fill="${look.paper}"/><g fill="${plain ? look.ink[0] : "url(#ink)"}"><path fill-rule="evenodd" d="${marksPath(size, look.shape, hole)}"/><path d="${dotsPath(matrix, look.shape, hole)}"/></g>${logo}</svg>`;
}

/** Makes one unit of a square canvas one module of a code of this size, and returns the ink for it. */
export function measure(context: CanvasRenderingContext2D, pixels: number, size: number, quiet: number, ink: Look["ink"] = DEFAULT_LOOK.ink): CanvasGradient {
  const unit = pixels / (size + quiet * 2);
  context.setTransform(unit, 0, 0, unit, quiet * unit, quiet * unit);
  return blend(context, size, ink);
}

function blend(context: CanvasRenderingContext2D, size: number, ink: Look["ink"]): CanvasGradient {
  const gradient = context.createLinearGradient(0, 0, size, size);
  gradient.addColorStop(0, ink[0]);
  gradient.addColorStop(1, ink[1]);
  return gradient;
}

async function loadPicture(source: string): Promise<HTMLImageElement> {
  const picture = new Image();
  picture.src = source;
  await picture.decode();
  return picture;
}

/** Draws the code into a square of a larger picture. The paper and the border around the code are up to the caller. */
export async function paint(context: CanvasRenderingContext2D, matrix: Matrix, look: Look, x: number, y: number, side: number): Promise<void> {
  const logo = look.logo ? await loadPicture(look.logo) : null;
  const hole = holeFor(matrix.size, look.logo);
  const box = logoBox(matrix.size, hole);
  context.save();
  context.translate(x, y);
  context.scale(side / matrix.size, side / matrix.size);
  context.fillStyle = blend(context, matrix.size, look.ink);
  context.fill(new Path2D(marksPath(matrix.size, look.shape, hole)), "evenodd");
  context.fill(new Path2D(dotsPath(matrix, look.shape, hole)));
  context.imageSmoothingQuality = "high";
  if (logo) context.drawImage(logo, box.at, box.at, box.side, box.side);
  context.restore();
}

export function canvasOf(width: number, height: number): { canvas: HTMLCanvasElement; context: CanvasRenderingContext2D } {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("This browser can't draw pictures.");
  return { canvas, context };
}

/** The code alone on its paper, border included. */
export async function toCanvas(matrix: Matrix, look: Look = DEFAULT_LOOK, pixels = 1024): Promise<HTMLCanvasElement> {
  const { canvas, context } = canvasOf(pixels, pixels);
  context.fillStyle = look.paper;
  context.fillRect(0, 0, pixels, pixels);
  const unit = pixels / (matrix.size + QUIET * 2);
  await paint(context, matrix, look, QUIET * unit, QUIET * unit, matrix.size * unit);
  return canvas;
}

export const toBlob = (canvas: HTMLCanvasElement, type = "image/png", quality?: number): Promise<Blob> =>
  new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("The picture couldn't be made."))), type, quality));

export const toPng = async (matrix: Matrix, look: Look = DEFAULT_LOOK, pixels = 1024): Promise<Blob> => toBlob(await toCanvas(matrix, look, pixels));
