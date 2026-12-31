"use client";

import { useEffect, useRef } from "react";
import { dotsPath, inHole, logoBox, marksPath, measure, modulePath } from "@/lib/qr/draw";
import { DEFAULT_LOOK, holeFor, type Look } from "@/lib/qr/look";
import { isMark, type Matrix } from "@/lib/qr/matrix";

/** The sheet around the canvas adds the rest of the border that scanners need. */
const QUIET = 1.5;
const GROW = 260;
const SPREAD = 240;

type Mover = { x: number; y: number; delay: number };

/** The dots of one code that are not in the other, in the order in which they move: from the middle outwards. */
function movers(of: Matrix, against: Matrix, hole: number): Mover[] {
  const same = against.size === of.size ? against : null;
  const middle = (of.size - 1) / 2;
  const found: Mover[] = [];
  for (let y = 0; y < of.size; y += 1) {
    for (let x = 0; x < of.size; x += 1) {
      const at = y * of.size + x;
      if (of.dark[at] && !same?.dark[at] && !isMark(x, y, of.size) && !inHole(x, y, of.size, hole)) found.push({ x, y, delay: (Math.hypot(x - middle, y - middle) / (middle * Math.SQRT2)) * SPREAD });
    }
  }
  return found;
}

/** A code that rearranges itself, dot by dot, when its content changes. A new look appears at once. */
export function LiveCode({ matrix, label, look = DEFAULT_LOOK }: { matrix: Matrix; label: string; look?: Look }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const shown = useRef<Matrix | null>(null);
  const { shape, logo } = look;
  const [from, to] = look.ink;

  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext("2d");
    if (!element || !context) return;
    const before = shown.current;
    shown.current = matrix;
    const hole = holeFor(matrix.size, logo);
    let frame = 0;
    let pixels = 0;

    const marks = new Path2D(marksPath(matrix.size, shape, hole));
    const clear = () => {
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, pixels, pixels);
    };
    const settled = () => {
      clear();
      context.fillStyle = measure(context, pixels, matrix.size, QUIET, [from, to]);
      context.fill(marks, "evenodd");
      context.fill(new Path2D(dotsPath(matrix, shape, hole)));
    };
    const fit = () => {
      const next = Math.round(element.clientWidth * Math.min(window.devicePixelRatio, 3));
      if (next === 0 || next === pixels) return false;
      pixels = next;
      element.width = next;
      element.height = next;
      return true;
    };

    fit();
    const still = !before || before === matrix || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let moving = !still;
    if (still) {
      settled();
    } else {
      const leaving = movers(before, matrix, holeFor(before.size, logo));
      const coming = movers(matrix, before, hole);
      let kept = "";
      if (before.size === matrix.size) for (let at = 0; at < matrix.dark.length; at += 1) {
        const x = at % matrix.size;
        const y = Math.floor(at / matrix.size);
        if (matrix.dark[at] && before.dark[at] && !isMark(x, y, matrix.size) && !inHole(x, y, matrix.size, hole)) kept += modulePath(x, y, 1, shape);
      }
      const steady = new Path2D(kept);
      const start = performance.now();
      const draw = (now: number) => {
        const time = now - start;
        if (time >= GROW + SPREAD) {
          moving = false;
          return settled();
        }
        const grown = (delay: number) => 1 - (1 - Math.min(1, Math.max(0, (time - delay) / GROW))) ** 3;
        const path = (cells: readonly Mover[], scale: (cell: Mover) => number) => {
          let text = "";
          for (const cell of cells) {
            const size = scale(cell);
            if (size > 0.02) text += modulePath(cell.x, cell.y, size, shape);
          }
          return new Path2D(text);
        };
        clear();
        context.fillStyle = measure(context, pixels, before.size, QUIET, [from, to]);
        context.fill(path(leaving, (cell) => 1 - grown(cell.delay)));
        context.fillStyle = measure(context, pixels, matrix.size, QUIET, [from, to]);
        context.fill(marks, "evenodd");
        context.fill(steady);
        context.fill(path(coming, (cell) => grown(cell.delay)));
        frame = requestAnimationFrame(draw);
      };
      frame = requestAnimationFrame(draw);
    }
    const observer = new ResizeObserver(() => {
      if (fit() && !moving) settled();
    });
    observer.observe(element);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [matrix, shape, from, to, logo]);

  const hole = holeFor(matrix.size, logo);
  const box = logoBox(matrix.size, hole);
  const share = (modules: number) => `${(modules / (matrix.size + QUIET * 2)) * 100}%`;
  return (
    <div className="relative">
      <canvas ref={canvas} role="img" aria-label={label} className="block aspect-square w-full" />
      {/* eslint-disable-next-line @next/next/no-img-element -- a picture from this device, already small */}
      {logo ? <img src={logo} alt="" className="absolute" style={{ left: share(box.at + QUIET), top: share(box.at + QUIET), width: share(box.side), height: share(box.side) }} /> : null}
    </div>
  );
}
