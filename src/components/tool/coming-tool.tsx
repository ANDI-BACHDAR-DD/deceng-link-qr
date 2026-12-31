import Link from "next/link";
import { Vignette } from "@/components/hub/vignettes";
import { Button } from "@/components/ui/button";
import type { Tool } from "@/lib/tools";

/** Shows what a tool will do, and says plainly that it doesn't yet. */
export function ComingTool({ tool }: { tool: Tool }) {
  return (
    <div className="mt-8 grid grid-cols-1 gap-4 lg:mt-10 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <div className="group bento grid min-h-[300px] items-center overflow-hidden rounded-[28px] p-6 lg:min-h-[440px]"><div className={tool.slug === "biolink" ? "-mb-6 h-[340px] self-end" : ""}><Vignette slug={tool.slug} /></div></div>
      <section aria-labelledby="steps" className="bento flex flex-col rounded-[28px] p-6 sm:p-7">
        <h2 id="steps" className="text-lg font-bold tracking-[-0.025em]">What you will be able to do</h2>
        <ul className="mt-2 divide-y">{tool.steps.map((step) => <li key={step} className="py-3.5 text-[15px] leading-snug">{step}</li>)}</ul>
        <div className="mt-auto pt-6">
          <div className="rounded-2xl bg-hue/12 p-5">
            <p className="font-semibold text-hue-ink">This tool isn&apos;t finished yet</p>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">It arrives in phase {tool.phase} of 4 and will work {tool.guest ? "without an account" : "with a free account"}. The studio already turns links, numbers, Wi-Fi logins and text into codes.</p>
            <Button asChild className="mt-4"><Link href="/">Make a code now</Link></Button>
          </div>
        </div>
      </section>
    </div>
  );
}
