import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ComingTool } from "@/components/tool/coming-tool";
import { toolBySlug, TOOLS } from "@/lib/tools";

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
    <div data-hue={tool.hue} className="pt-4 lg:pt-8">
      <h1 className="text-[36px] leading-[1.02] font-extrabold tracking-[-0.05em] sm:text-[54px]">{tool.name}</h1>
      <p className="mt-4 max-w-[66ch] text-[15px] leading-relaxed text-muted sm:text-[17px]">{tool.description}</p>
      <ComingTool tool={tool} />
    </div>
  );
}
