"use client";

import { X } from "lucide-react";
import { Dialog } from "radix-ui";
import { useEffect } from "react";
import { LiveCode } from "@/components/qr/live-code";
import { Button } from "@/components/ui/button";
import { PLAIN_LOOK } from "@/lib/qr/look";
import type { Matrix } from "@/lib/qr/matrix";
import { rupiah, type Qris } from "@/lib/qris/qris";
import { WORDS, type Lang } from "@/lib/words";

/** Turned around to the customer: the amount and the code, as large as the screen allows. */
export function CustomerScreen({ open, onClose, onNext, qris, amount, matrix, lang }: { open: boolean; onClose: () => void; onNext: () => void; qris: Qris; amount: number; matrix: Matrix; lang: Lang }) {
  useEffect(() => {
    if (!open || !("wakeLock" in navigator)) return;
    // A phone on the counter goes dark in the middle of a payment, unless it is asked not to.
    let lock: WakeLockSentinel | null = null;
    let closed = false;
    const hold = () => {
      if (document.visibilityState !== "visible") return;
      navigator.wakeLock.request("screen").then((sentinel) => {
        if (closed) void sentinel.release();
        else lock = sentinel;
      }).catch(() => undefined);
    };
    hold();
    document.addEventListener("visibilitychange", hold);
    return () => {
      closed = true;
      document.removeEventListener("visibilitychange", hold);
      void lock?.release();
    };
  }, [open]);

  const words = WORDS[lang];
  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Dialog.Portal>
        {/* Upright, everything is stacked. Lying down, the code fills one half and the words take the other. */}
        <Dialog.Content lang={lang} className="fixed inset-0 z-[80] grid grid-rows-[auto_minmax(0,1fr)_auto_auto] gap-y-4 bg-white p-5 pt-[calc(20px+env(safe-area-inset-top))] pb-[calc(20px+env(safe-area-inset-bottom))] text-[#10131d] outline-none sm:p-8 landscape:grid-cols-[auto_minmax(0,1fr)] landscape:grid-rows-[auto_minmax(0,1fr)_auto] landscape:gap-x-[4vw] landscape:pl-[calc(20px+env(safe-area-inset-left))]">
          <div className="landscape:col-start-2">
            <Dialog.Title className="line-clamp-2 pr-14 text-[22px] leading-tight font-extrabold tracking-[-0.035em] break-words sm:text-[34px]">{qris.merchant}</Dialog.Title>
            <Dialog.Description className="mt-1 pr-14 text-sm leading-snug text-[#4b5268] sm:text-base">{words.scanToPay}</Dialog.Description>
          </div>
          <div className="grid place-items-center landscape:col-start-1 landscape:row-span-3 landscape:row-start-1"><div className="w-[min(100%,54dvh)] min-w-[min(88vw,54dvh)] landscape:w-[min(48vw,100dvh-40px)] landscape:min-w-0"><LiveCode matrix={matrix} look={PLAIN_LOOK} label={`QRIS of ${qris.merchant} for Rp${rupiah(amount)}`} /></div></div>
          <p className="self-center text-center text-[clamp(42px,12vw,92px)] leading-none font-extrabold tracking-[-0.05em] whitespace-nowrap tabular-nums landscape:col-start-2 landscape:text-left landscape:text-[clamp(36px,7vw,104px)]"><span className="mr-[0.2em] align-[0.6em] text-[0.36em] font-semibold tracking-normal text-[#4b5268]">Rp</span>{rupiah(amount)}</p>
          <Button variant="paper-ink" size="lg" className="h-14 w-full text-base landscape:col-start-2 landscape:max-w-[320px]" onClick={onNext}>Next customer</Button>
          <Dialog.Close aria-label="Close" className="absolute top-[calc(16px+env(safe-area-inset-top))] right-4 grid size-12 place-items-center rounded-full bg-[#eef0f6] hover:bg-[#e0e4ee]"><X className="size-6" /></Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
