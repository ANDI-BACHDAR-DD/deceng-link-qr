import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ComingTool } from "@/components/tool/coming-tool";
import { ToolBody } from "@/components/tool/tool-body";
import { toolBySlug, TOOLS } from "@/lib/tools";
import { cn } from "@/lib/utils";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return TOOLS.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const tool = toolBySlug((await params).slug);
  return tool ? { title: tool.name, description: tool.description } : {};
}

export default async function ToolPage({ params }: Props) {
  const tool = toolBySlug((await params).slug);
  if (!tool) notFound();
  return (
    <div data-hue={tool.hue} className="pt-3 lg:pt-6">
      <h1 className="text-[32px] leading-[1.02] font-extrabold tracking-[-0.05em] sm:text-[50px]">{tool.name}</h1>
      {/* Somebody with a customer in front of them needs the keypad, not the introduction. */}
      <p className={cn("mt-3 max-w-[66ch] text-[15px] leading-relaxed text-muted sm:text-[17px]", tool.ready && "hidden sm:block")}>{tool.description}</p>
      {tool.ready ? <ToolBody slug={tool.slug} /> : <ComingTool tool={tool} />}
    </div>
  );
}
