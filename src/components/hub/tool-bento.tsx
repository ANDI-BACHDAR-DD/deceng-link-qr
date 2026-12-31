import Link from "next/link";
import { ToolIcon } from "@/components/tool-icon";
import { TOOLS, type Tool, type ToolSlug } from "@/lib/tools";
import { cn } from "@/lib/utils";
import { Vignette } from "./vignettes";

/** Where each compartment sits on a wide screen, and how tall its picture is. */
const PLACE: Record<ToolSlug, { cell: string; picture: string }> = {
  "qr-studio": { cell: "sm:col-span-2 lg:col-span-5", picture: "h-[220px]" },
  "qris-dynamic": { cell: "lg:col-span-4", picture: "h-[220px]" },
  biolink: { cell: "sm:row-span-2 lg:col-span-3", picture: "h-[300px] sm:h-auto sm:min-h-[300px] sm:flex-1" },
  shortlinks: { cell: "lg:col-span-4", picture: "h-[220px]" },
  "whatsapp-ops": { cell: "sm:col-span-2 lg:col-span-5", picture: "h-[230px] lg:h-[220px]" },
  "secret-note": { cell: "sm:col-span-2 lg:col-span-12", picture: "h-[210px] sm:h-[120px]" },
};
const ORDER: readonly ToolSlug[] = ["qr-studio", "qris-dynamic", "biolink", "shortlinks", "whatsapp-ops", "secret-note"];

function Compartment({ tool }: { tool: Tool }) {
  const { cell, picture } = PLACE[tool.slug];
  const wide = tool.slug === "secret-note";
  return (
    <Link href={`/tools/${tool.slug}`} data-hue={tool.hue} className={cn("group bento relative flex flex-col overflow-hidden rounded-3xl p-5 transition-[border-color,scale] duration-200 hover:border-line-strong active:scale-[0.99] sm:p-6", cell, wide && "lg:flex-row lg:items-center lg:gap-12")}>
      <div className={cn(picture, tool.slug === "biolink" && "-mb-6 sm:mb-0", wide && "lg:order-2 lg:flex-1")}><Vignette slug={tool.slug} /></div>
      <div className={cn("relative mt-6", tool.slug === "biolink" && "-mx-5 -mb-5 border-t bg-raised p-5 sm:-mx-6 sm:mt-0 sm:-mb-6 sm:p-6", wide && "lg:mt-0 lg:w-[340px]")}>
        <h3 className="flex items-center gap-2.5 text-[19px] font-bold tracking-[-0.03em]"><ToolIcon slug={tool.slug} className="size-5 text-hue-ink" />{tool.name}</h3>
        <p className="mt-1.5 text-[14.5px] leading-relaxed text-pretty text-muted">{tool.summary}</p>
        <p className="mt-3 text-[13px] text-faint">{tool.ready ? "Ready" : `Coming in phase ${tool.phase}`}, {tool.guest ? "no account needed" : "with a free account"}</p>
      </div>
    </Link>
  );
}

export function ToolBento() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-12">
      {ORDER.map((slug) => {
        const tool = TOOLS.find((one) => one.slug === slug);
        return tool ? <Compartment key={slug} tool={tool} /> : null;
      })}
    </div>
  );
}
