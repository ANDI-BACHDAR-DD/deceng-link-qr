"use client";

import { Copy, Download, FileCode2 } from "lucide-react";
import Link from "next/link";
import { useId, useMemo, useState } from "react";
import { LiveCode } from "@/components/qr/live-code";
import { ToolIcon } from "@/components/tool-icon";
import { Button } from "@/components/ui/button";
import { detect } from "@/lib/qr/detect";
import { toPng, toSvg } from "@/lib/qr/draw";
import { encode } from "@/lib/qr/matrix";
import { save } from "@/lib/save";
import { SITE } from "@/lib/site";
import { toolBySlug } from "@/lib/tools";
import { useDraft } from "@/stores/draft";
import { useUi } from "@/stores/ui";

const EXAMPLES = [
  { label: "A link", text: "tokopedia.com/kopi-tugu" },
  { label: "A WhatsApp number", text: "0812-3456-7890" },
  { label: "A Wi-Fi login", text: "WIFI:T:WPA;S:Kopi Tugu;P:tugu2026;;" },
  { label: "A place", text: "-7.7829, 110.3671" },
] as const;

/** The start page is the tool: whatever is pasted becomes a code that works, before anybody chooses anything. */
export function Composer() {
  const id = useId();
  const [text, setText] = useState("");
  const say = useUi((state) => state.say);
  const content = useMemo(() => detect(text), [text]);
  const payload = content?.payload ?? SITE.url;
  const matrix = useMemo(() => encode(payload), [payload]);
  const last = useMemo(() => matrix ?? encode(SITE.url), [matrix]);
  const problem = !matrix ? "This is too long for a QR code. Shorten it to about 2,000 characters, or put it online and paste the link." : content?.warning;
  const effect = content?.effect ?? "Opens this studio on another phone";
  const usable = matrix !== null && !problem;

  async function png(): Promise<void> {
    if (!matrix) return;
    save(await toPng(matrix), "qr-code.png");
    say("PNG saved");
  }
  function svg(): void {
    if (!matrix) return;
    save(new Blob([toSvg(matrix)], { type: "image/svg+xml" }), "qr-code.svg");
    say("SVG saved");
  }
  async function copy(): Promise<void> {
    if (!matrix) return;
    try {
      // Safari wants the promise itself, inside the click.
      await navigator.clipboard.write([new ClipboardItem({ "image/png": toPng(matrix) })]);
      say("Picture copied. Paste it into a chat");
    } catch {
      say("This browser doesn't copy pictures. Save the PNG instead");
    }
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_420px] xl:grid-cols-[minmax(0,1fr)_460px]">
      <section aria-labelledby="studio" className="bento flex flex-col rounded-[28px] p-5 sm:p-8 lg:p-10">
        <h1 id="studio" className="max-w-[11ch] text-[42px] leading-[0.98] font-extrabold tracking-[-0.055em] text-balance sm:text-[60px] xl:text-[74px]">{SITE.tagline}</h1>
        <p className="mt-4 max-w-[54ch] text-[15px] leading-relaxed text-muted sm:mt-6 sm:text-[17px]">Paste a link, a phone number, a Wi-Fi login or any text. The code is made on your device and holds the content itself, so it never expires.</p>
        <div className="mt-6 lg:mt-auto lg:pt-10">
          <label htmlFor={id} className="sr-only">What the code should hold</label>
          <div className="rounded-[20px] border border-line-strong bg-well transition-colors focus-within:border-indigo">
            <textarea id={id} value={text} onChange={(event) => setText(event.target.value)} rows={2} spellCheck={false} autoCapitalize="off" autoCorrect="off" placeholder="Paste or type here" aria-describedby={`${id}-found`} className="block max-h-[240px] min-h-[68px] sm:min-h-[84px] w-full resize-none bg-transparent px-4 pt-4 pb-2 font-mono text-base leading-relaxed outline-none [field-sizing:content] placeholder:text-faint sm:px-5" />
            <div className="flex min-h-14 flex-wrap items-center gap-x-3 gap-y-2 px-4 pb-3 sm:px-5">
              <p id={`${id}-found`} role="status" className="text-sm">{content ? <span className="font-semibold">{content.label}</span> : <span className="text-faint">Nothing leaves your device</span>}</p>
              {content ? (
                <div className="-mr-1.5 ml-auto flex flex-wrap justify-end">
                  {content.offers.map(({ slug, offer }) => <Link key={slug} href={`/tools/${slug}`} onClick={() => useDraft.getState().set(text)} data-hue={toolBySlug(slug)?.hue} className="flex h-10 items-center gap-2 rounded-xl px-2.5 text-[13.5px] font-semibold text-hue-ink transition-colors hover:bg-raised-2 sm:px-3"><ToolIcon slug={slug} className="hidden size-4 sm:block" />{offer}</Link>)}
                </div>
              ) : null}
            </div>
          </div>
          <div className="mt-3 -ml-2.5 flex flex-wrap items-center gap-x-1 sm:ml-0 text-[13.5px] text-muted">
            <span className="mr-1.5 hidden sm:inline">Try</span>
            {EXAMPLES.map((example) => <button key={example.label} type="button" onClick={() => setText(example.text)} className="h-9 rounded-lg px-2.5 font-semibold text-ink underline decoration-line-strong decoration-[1.5px] underline-offset-[5px] transition-colors hover:bg-raised-2 hover:decoration-transparent">{example.label}</button>)}
          </div>
        </div>
      </section>
      <section aria-label="Your code" className="relative z-[1] flex flex-col rounded-[28px] bg-white p-5 text-[#10131d] shadow-bento sm:p-7">
        <div className="mx-auto w-full max-w-[400px]">{last ? <LiveCode matrix={last} label={`QR code. ${effect}`} /> : null}</div>
        <div className="mt-auto pt-4">
          {problem ? <p role="alert" className="min-h-10 text-center text-sm leading-snug font-medium text-[#be123c]">{problem}</p> : <p className="line-clamp-2 min-h-10 text-center text-[15px] leading-snug font-semibold break-words">{effect}</p>}
          <div className="mt-4 grid grid-cols-[1fr_auto_auto] gap-2">
            <Button variant="paper-ink" size="lg" disabled={!usable} onClick={() => void png()}><Download strokeWidth={2} />Save PNG</Button>
            <Button variant="paper" size="lg" disabled={!usable} onClick={svg}><FileCode2 strokeWidth={2} />SVG</Button>
            <Button variant="paper" size="lg" disabled={!usable} onClick={() => void copy()} aria-label="Copy the picture" className="px-3.5"><Copy strokeWidth={2} /></Button>
          </div>
        </div>
      </section>
    </div>
  );
}
