"use client";

import { Delete, Download, Maximize2, Printer } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { LiveCode } from "@/components/qr/live-code";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { LANGS, useLang } from "@/hooks/use-lang";
import type { Card } from "@/lib/print/card";
import { cardFace, cardPdf } from "@/lib/print/pdf";
import { toBlob } from "@/lib/qr/draw";
import { PLAIN_LOOK } from "@/lib/qr/look";
import { encode } from "@/lib/qr/matrix";
import { MAX_AMOUNT, rupiah, withAmount, type Qris } from "@/lib/qris/qris";
import { fileName, save } from "@/lib/save";
import { WORDS } from "@/lib/words";
import { useUi } from "@/stores/ui";
import { CustomerScreen } from "./customer-screen";

const QUICK = [10_000, 25_000, 50_000, 100_000] as const;
const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "000", "0"] as const;
const KEY = "grid h-14 place-items-center rounded-2xl bg-well text-[22px] font-semibold tabular-nums transition-[background-color,scale] duration-100 hover:bg-raised-2 active:scale-95 active:bg-raised-2 lg:h-[60px]";

export function Cashier({ qris, onForget }: { qris: Qris; onForget: () => void }) {
  const [amount, setAmount] = useState(0);
  const [showing, setShowing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [lang, setLang] = useLang();
  const say = useUi((state) => state.say);

  const matrix = useMemo(() => encode(amount > 0 ? withAmount(qris, amount) : qris.payload), [qris, amount]);
  const change = useCallback((next: (amount: number) => number) => setAmount((now) => {
    const wanted = next(now);
    if (wanted <= MAX_AMOUNT) return wanted;
    say(`QRIS takes at most Rp${rupiah(MAX_AMOUNT)} in one payment`);
    return now;
  }), [say]);
  const press = useCallback((key: string) => change((now) => Number(`${now}${key}`)), [change]);
  const back = useCallback(() => setAmount((now) => Math.floor(now / 10)), []);

  // The keys of a real keyboard work anywhere on the page, as they do on a till.
  useEffect(() => {
    if (showing) return;
    const down = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
      if (document.querySelector("[role=dialog]")) return;
      if (/^\d$/.test(event.key)) press(event.key);
      else if (event.key === "Backspace") back();
      else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [showing, press, back]);

  if (!matrix) return null;
  const words = WORDS[lang];
  const card: Card = { headline: qris.merchant, matrix, look: PLAIN_LOOK, details: [{ label: words.scanToPay, value: `Rp${rupiah(amount)}`, large: true }] };
  const name = fileName(`qris ${qris.merchant} ${amount}`);
  async function run(make: () => Promise<Blob>, extension: string, done: string) {
    setBusy(true);
    try {
      save(await make(), `${name}.${extension}`);
      say(done);
    } catch {
      say("That didn't work. Try again");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-5 grid grid-cols-1 gap-4 lg:mt-8 lg:grid-cols-[minmax(0,1fr)_420px] xl:grid-cols-[minmax(0,1fr)_460px]">
      <section aria-label="Bill" className="bento flex flex-col rounded-[28px] p-4 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0"><p className="truncate text-[17px] font-bold tracking-[-0.025em]">{qris.merchant}</p><p className="truncate text-[13px] text-muted">{qris.city}</p></div>
          <button type="button" onClick={onForget} className="h-9 shrink-0 rounded-lg px-2 text-[13.5px] font-semibold text-muted underline decoration-line-strong underline-offset-4 hover:text-ink">Use another QRIS</button>
        </div>
        <div role="status" aria-label="Amount" className="my-6 text-center text-[clamp(46px,14vw,82px)] leading-none font-extrabold tracking-[-0.05em] whitespace-nowrap tabular-nums sm:my-9">
          <span className="mr-[0.2em] align-[0.62em] text-[0.36em] font-semibold tracking-normal text-muted">Rp</span><span className={amount === 0 ? "text-faint" : undefined}>{rupiah(amount)}</span>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {QUICK.map((more) => <button key={more} type="button" aria-label={`Add Rp${rupiah(more)}`} onClick={() => change((now) => now + more)} className="h-12 rounded-2xl bg-emerald/15 font-mono text-[14px] font-semibold text-emerald-ink transition-[background-color,scale] duration-100 hover:bg-emerald/25 active:scale-95">+{more / 1000}k</button>)}
        </div>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {KEYS.map((key) => <button key={key} type="button" onClick={() => press(key)} className={KEY}>{key}</button>)}
          <button type="button" aria-label="Delete the last digit" onClick={back} className={KEY}><Delete className="size-6" strokeWidth={1.75} /></button>
        </div>
        <div className="mt-4 grid grid-cols-[auto_1fr] gap-2">
          <Button size="lg" className="h-14" disabled={amount === 0} onClick={() => setAmount(0)}>Clear</Button>
          <Button variant="emerald" size="lg" className="h-14 text-base" disabled={amount === 0} onClick={() => setShowing(true)}><Maximize2 strokeWidth={2} className="max-[359px]:hidden" />Show to customer</Button>
        </div>
        <p className="mt-4 text-[13.5px] leading-relaxed text-muted">Look in your merchant app for the money before you hand anything over. This page can&apos;t see payments.</p>
      </section>

      <div className="flex flex-col gap-4">
        <section aria-label="Your code" className="relative z-[1] flex flex-1 flex-col rounded-[28px] bg-white p-5 text-[#10131d] shadow-bento sm:p-7">
          <div className="mx-auto w-full max-w-[360px]"><LiveCode matrix={matrix} look={PLAIN_LOOK} label={amount > 0 ? `QRIS of ${qris.merchant} for Rp${rupiah(amount)}` : `QRIS of ${qris.merchant} without an amount`} /></div>
          <div className="mt-auto pt-4 text-center">
            <p className="text-[15px] leading-snug font-semibold">{amount > 0 ? `Asks for Rp${rupiah(amount)}, for this bill only` : "No amount yet, so customers type it themselves"}</p>
            {qris.nmid ? <p className="mt-1 font-mono text-[12.5px] text-[#4b5268]">NMID {qris.nmid}</p> : null}
            {qris.extra ? <p className="mt-2 text-[13px] text-[#4b5268]">This shop also asks for a tip or adds a fee.</p> : null}
          </div>
          <div className="mt-5 grid grid-cols-2 gap-2">
            <Button variant="paper-ink" size="lg" disabled={amount === 0 || busy} onClick={() => void run(async () => toBlob(await cardFace("a6", card, 12)), "png", "Picture saved")}><Download strokeWidth={2} />Save PNG</Button>
            <Button variant="paper" size="lg" disabled={amount === 0 || busy} onClick={() => void run(() => cardPdf("a6", card, `QRIS ${qris.merchant}`), "pdf", "Card saved")}><Printer strokeWidth={2} />Print card</Button>
          </div>
        </section>
        <section aria-label="Settings" className="bento rounded-3xl p-5"><Segmented label="Words for customers" value={lang} onChange={setLang} options={LANGS} /></section>
      </div>
      <CustomerScreen open={showing} onClose={() => setShowing(false)} onNext={() => { setShowing(false); setAmount(0); }} qris={qris} amount={amount} matrix={matrix} lang={lang} />
    </div>
  );
}
