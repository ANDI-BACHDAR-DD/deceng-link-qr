"use client";

import { ImageUp, LoaderCircle } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState, type DragEvent } from "react";
import { Button } from "@/components/ui/button";
import { readPicture } from "@/lib/qr/scan";
import { readQris, type Qris } from "@/lib/qris/qris";
import { cn } from "@/lib/utils";

/** Takes the QRIS of a shop from a photo, a screenshot, the clipboard or its text. */
export function ImportQris({ onRead }: { onRead: (qris: Qris) => void }) {
  const id = useId();
  const picker = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const accept = useCallback((payload: string) => {
    const reading = readQris(payload);
    if (reading.ok) onRead(reading.qris);
    else setProblem(reading.reason);
  }, [onRead]);

  const open = useCallback(async (file: File | null | undefined) => {
    if (!file) return;
    setBusy(true);
    setProblem(null);
    try {
      const found = await readPicture(file);
      if (found) accept(found);
      else setProblem("No code found in this picture. Take it again from straight above, with the whole code in view and no glare on it.");
    } catch {
      setProblem("This file can't be opened as a picture. Use a JPG or PNG, or take a screenshot of it.");
    } finally {
      setBusy(false);
    }
  }, [accept]);

  useEffect(() => {
    const paste = (event: ClipboardEvent) => {
      const file = [...(event.clipboardData?.files ?? [])].find((one) => one.type.startsWith("image/"));
      if (!file) return;
      event.preventDefault();
      void open(file);
    };
    window.addEventListener("paste", paste);
    return () => window.removeEventListener("paste", paste);
  }, [open]);

  const drop = (event: DragEvent) => {
    event.preventDefault();
    setOver(false);
    void open(event.dataTransfer.files[0]);
  };

  return (
    <div className="mt-6 grid grid-cols-1 gap-4 lg:mt-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <section aria-label="Your QRIS" className="bento flex flex-col rounded-[28px] p-4 sm:p-6">
        <div onDragOver={(event) => { event.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={drop} className={cn("grid min-h-[270px] flex-1 place-items-center rounded-[20px] border-[1.5px] border-dashed border-line-strong bg-well p-6 text-center transition-colors", over && "border-emerald bg-emerald/10")}>
          <div>
            {/* The frame that a camera draws around a code. */}
            <div aria-hidden="true" className="relative mx-auto grid size-[88px] place-items-center text-emerald-ink [&>i]:absolute [&>i]:size-6 [&>i]:border-current">
              <i className="top-0 left-0 rounded-tl-xl border-t-[3px] border-l-[3px]" /><i className="top-0 right-0 rounded-tr-xl border-t-[3px] border-r-[3px]" />
              <i className="bottom-0 left-0 rounded-bl-xl border-b-[3px] border-l-[3px]" /><i className="right-0 bottom-0 rounded-br-xl border-r-[3px] border-b-[3px]" />
              {busy ? <LoaderCircle className="size-8 animate-spin" strokeWidth={1.75} /> : <ImageUp className="size-8" strokeWidth={1.75} />}
            </div>
            <p className="mt-5 text-xl font-bold tracking-[-0.03em]">{busy ? "Looking for the code…" : over ? "Let go to read it" : "Add the QRIS of your shop"}</p>
            <p className="mx-auto mt-1.5 max-w-[38ch] text-sm leading-relaxed text-muted">A photo of the sticker at the counter, or the picture from your merchant app</p>
            <input ref={picker} type="file" accept="image/*" className="sr-only" tabIndex={-1} aria-label="Picture of your QRIS" onChange={(event) => { void open(event.target.files?.[0]); event.target.value = ""; }} />
            <Button variant="emerald" size="lg" className="mt-5" disabled={busy} onClick={() => picker.current?.click()}>Choose a picture</Button>
          </div>
        </div>
        {problem ? <p role="alert" className="mt-4 rounded-2xl bg-rose/12 px-4 py-3 text-[14.5px] leading-relaxed font-medium text-rose-ink">{problem}</p> : null}
        <form className="mt-4 flex items-end gap-2" onSubmit={(event) => { event.preventDefault(); setProblem(null); accept(text); }}>
          <div className="min-w-0 flex-1">
            <label htmlFor={id} className="mb-1.5 block text-[13px] font-medium text-muted">Or paste its text</label>
            <input id={id} value={text} onChange={(event) => setText(event.target.value)} placeholder="000201010211…" autoComplete="off" spellCheck={false} className="h-12 w-full rounded-xl border border-line-strong bg-well px-3.5 font-mono text-base outline-none placeholder:text-faint focus:border-emerald sm:text-[14px]" />
          </div>
          <Button type="submit" size="lg" disabled={!text.trim()}>Read</Button>
        </form>
      </section>
      <section aria-label="Good to know" className="bento rounded-[28px] p-6 sm:p-7">
        <dl className="divide-y [&_dd]:mt-1 [&_dd]:text-[14.5px] [&_dd]:leading-relaxed [&_dd]:text-muted [&_div]:py-4.5 [&_div:first-child]:pt-0 [&_dt]:font-semibold">
          <div><dt>The money goes where it always goes</dt><dd>Only the amount is added. Shop, account and provider stay exactly as printed on your sticker.</dd></div>
          <div><dt>Your QRIS stays on this device</dt><dd>The picture is read here and not uploaded. The code is remembered for next time, until you remove it.</dd></div>
          <div><dt>Try it once with a small amount</dt><dd>Payment apps decide for themselves which codes they take. Pay yourself Rp1.000 before you use it at the counter.</dd></div>
        </dl>
      </section>
    </div>
  );
}
