import { AtSign, Banknote, Flame, Link2, MessageCircle, QrCode, type LucideIcon } from "lucide-react";
import type { ToolSlug } from "@/lib/tools";

const ICONS: Record<ToolSlug, LucideIcon> = {
  "qr-studio": QrCode,
  "qris-dynamic": Banknote,
  "whatsapp-ops": MessageCircle,
  shortlinks: Link2,
  biolink: AtSign,
  "secret-note": Flame,
};

export function ToolIcon({ slug, className }: { slug: ToolSlug; className?: string }) {
  const Icon = ICONS[slug];
  return <Icon className={className} strokeWidth={1.75} aria-hidden="true" />;
}
