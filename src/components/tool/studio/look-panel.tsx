"use client";

import { ImagePlus, Trash2 } from "lucide-react";
import { useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { SwitchField } from "@/components/ui/switch";
import { canvasOf } from "@/lib/qr/draw";
import { isHex, levelFor, PALETTES, type Look, type Shape } from "@/lib/qr/look";
import type { Level } from "@/lib/qr/matrix";
import { cn } from "@/lib/utils";

/** Three dots next to each other tell more than the word for them. */
function Dots({ shape }: { shape: Shape }) {
  const radius = { square: "rounded-none", rounded: "rounded-[2px]", dots: "rounded-full" }[shape];
  return <span aria-hidden="true" className={cn("grid grid-cols-2", shape === "dots" && "gap-px")}>{[0, 1, 2, 3].map((one) => <i key={one} className={cn("size-[7px]", radius, one !== 1 && "bg-current")} />)}</span>;
}

function Colour({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const id = useId();
  const [typed, setTyped] = useState<string | null>(null);
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-medium text-muted">{label}</label>
      <div className="flex h-12 items-center gap-2.5 rounded-xl border border-line-strong bg-canvas pr-3 pl-2 focus-within:border-indigo">
        <input type="color" aria-label={`${label}, picker`} value={value} onChange={(event) => { setTyped(null); onChange(event.target.value); }} className="size-8 shrink-0 cursor-pointer appearance-none rounded-lg border-0 bg-transparent p-0 [&::-moz-color-swatch]:rounded-lg [&::-moz-color-swatch]:border-line-strong [&::-webkit-color-swatch]:rounded-lg [&::-webkit-color-swatch]:border-line-strong [&::-webkit-color-swatch-wrapper]:p-0" />
        <input id={id} value={typed ?? value} maxLength={7} spellCheck={false} autoComplete="off" onChange={(event) => { const next = event.target.value.startsWith("#") ? event.target.value : `#${event.target.value}`; setTyped(next); if (isHex(next)) onChange(next.toLowerCase()); }} onBlur={() => setTyped(null)} className="w-full min-w-0 bg-transparent font-mono text-base outline-none sm:text-[14px]" />
      </div>
    </div>
  );
}

const SIDE = 320;
/** Makes any picture a square one of a fixed size, with the whole of it in view. */
async function readLogo(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    // Through an image element, because that also takes SVG, which createImageBitmap refuses.
    const picture = new Image();
    picture.src = url;
    await picture.decode();
    // An SVG without a size of its own reports none.
    const width = picture.naturalWidth || SIDE;
    const height = picture.naturalHeight || SIDE;
    const scale = SIDE / Math.max(width, height);
    const { canvas, context } = canvasOf(SIDE, SIDE);
    context.imageSmoothingQuality = "high";
    context.drawImage(picture, (SIDE - width * scale) / 2, (SIDE - height * scale) / 2, width * scale, height * scale);
    return canvas.toDataURL("image/png");
  } finally {
    URL.revokeObjectURL(url);
  }
}

const LEVELS: readonly { value: Level; share: string }[] = [{ value: "L", share: "7%" }, { value: "M", share: "15%" }, { value: "Q", share: "25%" }, { value: "H", share: "30%" }];

export function LookPanel({ look, onLook }: { look: Look; onLook: (change: Partial<Look>) => void }) {
  const picker = useRef<HTMLInputElement>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [first, second] = look.ink;
  const blended = first !== second;
  const level = levelFor(look);

  async function pick(file: File | undefined) {
    if (!file) return;
    setProblem(null);
    try {
      onLook({ logo: await readLogo(file) });
    } catch {
      setProblem("This file can't be opened as a picture. Use a PNG, JPG or SVG.");
    }
  }

  return (
    <section aria-labelledby="look" className="bento rounded-[28px] p-4 sm:p-7">
      <h2 id="look" className="text-xl font-bold tracking-[-0.03em]">Look</h2>
      <div className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-6">
        {PALETTES.map((palette) => {
          const on = palette.ink[0] === first && palette.ink[1] === second && palette.paper === look.paper;
          return (
            <button key={palette.name} type="button" aria-pressed={on} onClick={() => onLook({ ink: palette.ink, paper: palette.paper })} className={cn("rounded-2xl p-1.5 text-[12.5px] font-semibold transition-colors", on ? "bg-raised-2 text-ink ring-2 ring-indigo" : "bg-well text-muted hover:bg-raised-2 hover:text-ink")}>
              <span aria-hidden="true" className="grid h-12 place-items-center rounded-xl" style={{ background: palette.paper }}><span className="size-6 rounded-[6px]" style={{ background: `linear-gradient(135deg, ${palette.ink[0]}, ${palette.ink[1]})` }} /></span>
              <span className="mt-1.5 mb-0.5 block">{palette.name}</span>
            </button>
          );
        })}
      </div>
      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Colour label={blended ? "Dots, first colour" : "Dots"} value={first} onChange={(value) => onLook({ ink: [value, blended ? second : value] })} />
        {blended ? <Colour label="Dots, second colour" value={second} onChange={(value) => onLook({ ink: [first, value] })} /> : null}
        <Colour label="Background" value={look.paper} onChange={(paper) => onLook({ paper })} />
      </div>
      <div className="mt-2"><SwitchField label="Blend two colours" checked={blended} onChange={(on) => onLook({ ink: on ? [first, first === "#0e6f86" ? "#3730a3" : "#0e6f86"] : [first, first] })} /></div>
      <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Segmented<Shape> label="Shape" value={look.shape} onChange={(shape) => onLook({ shape })} options={[{ value: "rounded", label: <><Dots shape="rounded" />Soft</> }, { value: "dots", label: <><Dots shape="dots" />Dots</> }, { value: "square", label: <><Dots shape="square" />Square</> }]} />
        <Segmented<Level> label="Survives damage up to" value={level} onChange={(next) => onLook({ level: next })} options={LEVELS.map(({ value, share }) => ({ value, label: share, name: `${share}, level ${value}`, disabled: look.logo !== null && (value === "L" || value === "M") }))} />
      </div>
      <div className="mt-5 flex items-center gap-4 rounded-2xl bg-well p-3.5">
        <div className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-white">
          {/* eslint-disable-next-line @next/next/no-img-element -- a picture from this device, already small */}
          {look.logo ? <img src={look.logo} alt="Your logo" className="size-12" /> : <ImagePlus className="size-6 text-[#626a80]" strokeWidth={1.75} aria-hidden="true" />}
        </div>
        <div className="min-w-0 flex-1"><p className="text-[14.5px] font-semibold">Logo in the middle</p><p className="text-[13px] leading-snug text-muted">{look.logo ? "The code carries spare data to make up for it" : "A simple mark without much text works best"}</p></div>
        <input ref={picker} type="file" accept="image/*" className="sr-only" tabIndex={-1} aria-label="Picture of your logo" onChange={(event) => { void pick(event.target.files?.[0]); event.target.value = ""; }} />
        {look.logo ? <Button size="icon" aria-label="Remove the logo" onClick={() => onLook({ logo: null })}><Trash2 strokeWidth={1.75} /></Button> : <Button size="sm" onClick={() => picker.current?.click()}>Add</Button>}
      </div>
      {problem ? <p role="alert" className="mt-3 text-sm font-medium text-rose-ink">{problem}</p> : null}
    </section>
  );
}
