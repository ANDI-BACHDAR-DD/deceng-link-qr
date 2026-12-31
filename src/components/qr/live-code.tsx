"use client";

import { useEffect, useRef } from "react";
import { codePath, findersPath, measure, modulePath } from "@/lib/qr/draw";
import { isFinder, type Matrix } from "@/lib/qr/matrix";

/** The white sheet around the canvas adds the rest of the border that scanners need. */
const QUIET = 1.5;
const GROW = 260;
const SPREAD = 240;

type Mover = { x: number; y: number; delay: number };

/** The dots of one code that are not in the other, in the order in which they move: from the middle outwards. */
function movers(of: Matrix, against: Matrix | null): Mover[] {
  const same = against?.size === of.size ? against : null;
  const middle = (of.size - 1) / 2;
  const found: Mover[] = [];
  for (let y = 0; y < of.size; y += 1) {
    for (let x = 0; x < of.size; x += 1) {
      const at = y * of.size + x;
      if (of.dark[at] && !same?.dark[at] && !isFinder(x, y, of.size)) found.push({ x, y, delay: (Math.hypot(x - middle, y - middle) / (middle * Math.SQRT2)) * SPREAD });
    }
  }
  return found;
}

/** A code that rearranges itself, dot by dot, when its content changes. */
export function LiveCode({ matrix, label }: { matrix: Matrix; label: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const shown = useRef<Matrix | null>(null);

  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext("2d");
    if (!element || !context) return;
    const before = shown.current;
    shown.current = matrix;
    let frame = 0;
    let pixels = 0;

    const clear = () => {
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, pixels, pixels);
    };
    const settled = () => {
      clear();
      context.fillStyle = measure(context, pixels, matrix.size, QUIET);
      context.fill(new Path2D(codePath(matrix)), "evenodd");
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
      const leaving = movers(before, matrix);
      const coming = movers(matrix, before);
      let kept = findersPath(matrix.size);
      if (before.size === matrix.size) for (let at = 0; at < matrix.dark.length; at += 1) {
        const x = at % matrix.size;
        const y = Math.floor(at / matrix.size);
        if (matrix.dark[at] && before.dark[at] && !isFinder(x, y, matrix.size)) kept += modulePath(x, y);
      }
      const steady = new Path2D(kept);
      const start = performance.now();
      const draw = (now: number) => {
        const time = now - start;
        const done = time >= GROW + SPREAD;
        if (done) {
          moving = false;
          return settled();
        }
        const grown = (delay: number) => 1 - (1 - Math.min(1, Math.max(0, (time - delay) / GROW))) ** 3;
        const path = (cells: readonly Mover[], scale: (cell: Mover) => number) => {
          let text = "";
          for (const cell of cells) {
            const size = scale(cell);
            if (size > 0.02) text += modulePath(cell.x, cell.y, size);
          }
          return new Path2D(text);
        };
        clear();
        context.fillStyle = measure(context, pixels, before.size, QUIET);
        context.fill(path(leaving, (cell) => 1 - grown(cell.delay)));
        context.fillStyle = measure(context, pixels, matrix.size, QUIET);
        context.fill(steady, "evenodd");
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
  }, [matrix]);

  return <canvas ref={canvas} role="img" aria-label={label} className="block aspect-square w-full" />;
}
