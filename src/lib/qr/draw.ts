import { isFinder, type Matrix } from "./matrix";

/** Dark enough on white for a cheap camera in a dim café. */
export const INK = ["#3730a3", "#0e6f86"] as const;
/** The white border that scanners need, in modules. */
export const QUIET = 4;

const n = (value: number) => Number(value.toFixed(3));

function rounded(x: number, y: number, size: number, radius: number): string {
  const r = Math.min(radius, size / 2);
  const straight = n(size - 2 * r);
  const arc = (dx: number, dy: number) => `a${n(r)} ${n(r)} 0 0 1 ${n(dx)} ${n(dy)}`;
  return `M${n(x + r)} ${n(y)}h${straight}${arc(r, r)}v${straight}${arc(-r, r)}h${-straight}${arc(-r, -r)}v${-straight}${arc(r, -r)}z`;
}

export type Shape = "rounded" | "dots" | "square";
/**
 * How much of its cell a module fills, and how round its corners are, as a share of the cell. Measured, not guessed: with rounder
 * corners on the three big squares, OpenCV read 10 of 64 test pictures (small, tilted, dim, blurred). With these it reads 61, one
 * less than for plain black squares.
 */
const SHAPES: Record<Shape, { fill: number; corner: number }> = { rounded: { fill: 1, corner: 0.24 }, dots: { fill: 0.88, corner: 0.44 }, square: { fill: 1.01, corner: 0 } };

/** One module at a share of its full size, around its own centre. */
export function modulePath(x: number, y: number, scale = 1, shape: Shape = "rounded"): string {
  const { fill, corner } = SHAPES[shape];
  return rounded(x + (1 - fill * scale) / 2, y + (1 - fill * scale) / 2, fill * scale, corner * scale);
}

/** Rings and centres. To be filled with the even-odd rule, which leaves the ring open. */
export function findersPath(size: number, shape: Shape = "rounded"): string {
  const round = shape === "square" ? 0 : 1;
  return ([[0, 0], [size - 7, 0], [0, size - 7]] as const).map(([x, y]) => rounded(x, y, 7, 0.8 * round) + rounded(x + 1, y + 1, 5, 0.51 * round) + rounded(x + 2, y + 2, 3, 0.36 * round)).join("");
}

/** The whole code as one path, measured in modules. */
export function codePath({ size, dark }: Matrix, shape: Shape = "rounded"): string {
  let path = findersPath(size, shape);
  for (let y = 0; y < size; y += 1) for (let x = 0; x < size; x += 1) if (dark[y * size + x] && !isFinder(x, y, size)) path += modulePath(x, y, 1, shape);
  return path;
}

export function toSvg(matrix: Matrix): string {
  const { size } = matrix;
  const full = size + QUIET * 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-QUIET} ${-QUIET} ${full} ${full}" width="1024" height="1024"><defs><linearGradient id="ink" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${size}" y2="${size}"><stop stop-color="${INK[0]}"/><stop offset="1" stop-color="${INK[1]}"/></linearGradient></defs><rect x="${-QUIET}" y="${-QUIET}" width="${full}" height="${full}" fill="#fff"/><path fill="url(#ink)" fill-rule="evenodd" d="${codePath(matrix)}"/></svg>`;
}

/** Makes one unit of a square canvas one module of a code of this size, and returns the ink for it. */
export function measure(context: CanvasRenderingContext2D, pixels: number, size: number, quiet: number): CanvasGradient {
  const unit = pixels / (size + quiet * 2);
  context.setTransform(unit, 0, 0, unit, quiet * unit, quiet * unit);
  const ink = context.createLinearGradient(0, 0, size, size);
  ink.addColorStop(0, INK[0]);
  ink.addColorStop(1, INK[1]);
  return ink;
}

export async function toPng(matrix: Matrix, pixels = 1024): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = pixels;
  canvas.height = pixels;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser can't draw pictures.");
  context.fillStyle = "#fff";
  context.fillRect(0, 0, pixels, pixels);
  context.fillStyle = measure(context, pixels, matrix.size, QUIET);
  context.fill(new Path2D(codePath(matrix)), "evenodd");
  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("The picture couldn't be made."))), "image/png"));
}
