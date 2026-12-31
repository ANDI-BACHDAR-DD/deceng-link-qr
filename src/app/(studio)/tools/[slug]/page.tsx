import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ToolBody } from "@/components/tool/tool-body";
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
    <div data-hue={tool.hue} className="pt-3 lg:pt-6">
      <h1 className="text-[32px] leading-[1.02] font-extrabold tracking-[-0.05em] sm:text-[50px]">{tool.name}</h1>
      {/* Somebody with a customer in front of them needs the keypad, not the introduction. */}
      <p className="mt-3 hidden max-w-[66ch] text-[15px] leading-relaxed text-muted sm:block sm:text-[17px]">{tool.description}</p>
      <ToolBody slug={tool.slug} />
    </div>
  );
}
