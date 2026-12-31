"use client";

import { Copy, Download, FileCode2, LoaderCircle, ScanLine, TriangleAlert } from "lucide-react";
import { useMemo } from "react";
import { LiveCode } from "@/components/qr/live-code";
import { Button } from "@/components/ui/button";
import { useReads } from "@/hooks/use-reads";
import { toPng, toSvg } from "@/lib/qr/draw";
import { colourProblem, contrast, type Look } from "@/lib/qr/look";
import { encode, type Matrix } from "@/lib/qr/matrix";
import { save } from "@/lib/save";
import { SITE } from "@/lib/site";
import { useUi } from "@/stores/ui";

/** The code itself. On a phone it stays at the top in a smaller size, so that every change can be seen while it is made. */
export function CodeSheet({ payload, matrix, effect, look, name }: { payload: string | null; matrix: Matrix | null; effect: string; look: Look; name: string }) {
  const say = useUi((state) => state.say);
  const example = useMemo(() => encode(SITE.url), []);
  const verdict = useReads(matrix, payload, look);
  const shown = matrix ?? example;
  const dark = contrast("#10131d", look.paper) < 4.5;
  const problem = payload && !matrix ? "This is too long for a QR code. Shorten it, or put it online and use the link." : payload ? (colourProblem(look) ?? (verdict === "fails" ? "A test scan couldn't read this. Choose darker dots, a smaller text or a plainer logo." : null)) : null;

  async function run(make: () => Promise<Blob> | Blob, file: string, done: string) {
    try {
      save(await make(), file);
      say(done);
    } catch {
      say("That didn't work. Try again");
    }
  }
  async function copy() {
    if (!matrix) return;
    try {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": toPng(matrix, look) })]);
      say("Picture copied. Paste it into a chat");
    } catch {
      say("This browser doesn't copy pictures. Save the PNG instead");
    }
  }

  return (
    <section aria-label="Your code" className="sticky top-[72px] z-20 order-first flex items-center gap-4 rounded-3xl p-3.5 max-[359px]:gap-3 shadow-bento transition-colors lg:top-[88px] lg:order-none lg:block lg:rounded-[28px] lg:p-7" style={{ background: look.paper, color: dark ? "#ffffff" : "#10131d" }}>
      <div className={`w-[118px] shrink-0 max-[359px]:w-[92px] transition-opacity lg:mx-auto lg:w-full lg:max-w-[380px] ${payload && matrix ? "" : "opacity-20"}`}>{shown ? <LiveCode matrix={shown} look={look} label={payload ? `QR code. ${effect}` : "Example of a QR code"} /> : null}</div>
      <div className="min-w-0 flex-1 lg:mt-4">
        <p className="line-clamp-2 text-[14.5px] leading-snug font-semibold break-words lg:min-h-10 lg:text-center lg:text-[15px]">{payload ? effect : "Fill in the form, and your code appears here"}</p>
        <p role="status" className="mt-1.5 flex items-start gap-1.5 text-[12.5px] leading-snug font-medium lg:mt-2 lg:min-h-9 lg:justify-center lg:text-[13.5px] [&_svg]:mt-px [&_svg]:size-4 [&_svg]:shrink-0">
          {problem ? <><TriangleAlert strokeWidth={2} aria-hidden="true" />{problem}</> : !payload ? null : verdict === "checking" ? <><LoaderCircle className="animate-spin" strokeWidth={2} aria-hidden="true" />Test scan…</> : <><ScanLine strokeWidth={2} aria-hidden="true" />Test scan passed</>}
        </p>
        <div className="mt-2.5 grid grid-cols-[1fr_auto_auto] gap-1.5 lg:mt-3 lg:gap-2">
          <Button variant="paper-ink" disabled={!matrix} className="h-10 px-3 text-[13.5px] lg:h-12 lg:rounded-[14px] lg:text-[15px]" onClick={() => matrix && void run(() => toPng(matrix, look), `${name}.png`, "PNG saved")}><Download strokeWidth={2} />PNG</Button>
          <Button variant="paper" disabled={!matrix} className="h-10 px-3 text-[13.5px] lg:h-12 lg:rounded-[14px] lg:text-[15px]" onClick={() => matrix && void run(() => new Blob([toSvg(matrix, look)], { type: "image/svg+xml" }), `${name}.svg`, "SVG saved")}><FileCode2 strokeWidth={2} className="hidden lg:block" />SVG</Button>
          <Button variant="paper" disabled={!matrix} aria-label="Copy the picture" className="h-10 px-2.5 max-[359px]:hidden lg:h-12 lg:rounded-[14px] lg:px-3.5" onClick={() => void copy()}><Copy strokeWidth={2} /></Button>
        </div>
      </div>
    </section>
  );
}
