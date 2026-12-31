"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import type { ToolSlug } from "@/lib/tools";

const Waiting = () => <div className="min-h-[70dvh]" />;

/** The finished tools, each in a file of its own. They work with canvas, files and storage, so they only run in a browser. */
const READY: Partial<Record<ToolSlug, ComponentType>> = {
  "qr-studio": dynamic(() => import("./studio/studio-tool").then((module) => module.StudioTool), { ssr: false, loading: Waiting }),
  "qris-dynamic": dynamic(() => import("./qris/qris-tool").then((module) => module.QrisTool), { ssr: false, loading: Waiting }),
  "whatsapp-ops": dynamic(() => import("./whatsapp/whatsapp-tool").then((module) => module.WhatsAppTool), { ssr: false, loading: Waiting }),
  "secret-note": dynamic(() => import("./secret/secret-tool").then((module) => module.SecretTool), { ssr: false, loading: Waiting }),
};

export function ToolBody({ slug }: { slug: ToolSlug }) {
  const Tool = READY[slug];
  return Tool ? <Tool /> : null;
}
