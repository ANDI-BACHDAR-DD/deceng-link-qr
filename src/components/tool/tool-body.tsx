"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import type { ToolSlug } from "@/lib/tools";

const Waiting = () => <div className="min-h-[70dvh]" />;

/** Each tool is a file of its own. They work with canvas, files and storage, so they only run in a browser. */
const BODIES: Record<ToolSlug, ComponentType> = {
  "qr-studio": dynamic(() => import("./studio/studio-tool").then((module) => module.StudioTool), { ssr: false, loading: Waiting }),
  "qris-dynamic": dynamic(() => import("./qris/qris-tool").then((module) => module.QrisTool), { ssr: false, loading: Waiting }),
  "whatsapp-ops": dynamic(() => import("./whatsapp/whatsapp-tool").then((module) => module.WhatsAppTool), { ssr: false, loading: Waiting }),
  "secret-note": dynamic(() => import("./secret/secret-tool").then((module) => module.SecretTool), { ssr: false, loading: Waiting }),
  shortlinks: dynamic(() => import("./links/links-tool").then((module) => module.LinksTool), { ssr: false, loading: Waiting }),
  biolink: dynamic(() => import("./bio/bio-tool").then((module) => module.BioTool), { ssr: false, loading: Waiting }),
};

export function ToolBody({ slug }: { slug: ToolSlug }) {
  const Tool = BODIES[slug];
  return <Tool />;
}
