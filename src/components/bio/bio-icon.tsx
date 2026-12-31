import { BookOpen, BriefcaseBusiness, CalendarDays, Camera, CodeXml, Gift, Link2, Mail, MapPin, MessageCircle, Music, Phone, Store, Video, type LucideIcon } from "lucide-react";
import type { IconName } from "@/lib/bio/bio";

const DRAWN: Record<IconName, LucideIcon> = { link: Link2, chat: MessageCircle, store: Store, map: MapPin, camera: Camera, video: Video, music: Music, work: BriefcaseBusiness, code: CodeXml, book: BookOpen, calendar: CalendarDays, gift: Gift, mail: Mail, phone: Phone };

/** Icons are stored by name, so an unknown one falls back to a plain link. */
export function BioIcon({ name, className }: { name: string; className?: string }) {
  const Icon = Object.hasOwn(DRAWN, name) ? DRAWN[name as IconName] : Link2;
  return <Icon className={className} strokeWidth={1.75} aria-hidden="true" />;
}
