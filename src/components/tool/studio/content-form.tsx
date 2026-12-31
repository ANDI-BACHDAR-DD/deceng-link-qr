"use client";

import { Contact, Link2, MapPin, MessageCircle, TextCursorInput, Wifi, type LucideIcon } from "lucide-react";
import { RadioGroup } from "radix-ui";
import { useId, type ComponentProps } from "react";
import { Field } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { SwitchField } from "@/components/ui/switch";
import type { ContentType, Fields, Security } from "@/lib/qr/payload";
import { cn } from "@/lib/utils";

const TYPES: readonly { type: ContentType; name: string; icon: LucideIcon }[] = [
  { type: "link", name: "Link", icon: Link2 },
  { type: "wifi", name: "Wi-Fi", icon: Wifi },
  { type: "contact", name: "Contact", icon: Contact },
  { type: "whatsapp", name: "WhatsApp", icon: MessageCircle },
  { type: "place", name: "Place", icon: MapPin },
  { type: "text", name: "Text", icon: TextCursorInput },
];

function Area({ label, ...props }: ComponentProps<"textarea"> & { label: string }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-medium text-muted">{label}</label>
      <textarea id={id} rows={3} className="block max-h-[260px] min-h-[96px] w-full resize-none rounded-xl border border-line-strong bg-canvas px-3.5 py-3 text-base leading-relaxed outline-none [field-sizing:content] placeholder:text-faint hover:border-faint focus:border-indigo sm:text-[15px]" {...props} />
    </div>
  );
}

export function ContentForm({ type, onType, fields, onFields, problem }: { type: ContentType; onType: (type: ContentType) => void; fields: Fields; onFields: (fields: Fields) => void; problem: string | null }) {
  const { link, wifi, contact, whatsapp, place, text } = fields;
  const set = <T extends ContentType>(which: T, change: Partial<Fields[T]>) => onFields({ ...fields, [which]: { ...fields[which], ...change } });
  const plain = { autoComplete: "off", autoCapitalize: "off", autoCorrect: "off", spellCheck: false } as const;
  return (
    <section aria-label="Content" className="bento rounded-[28px] p-4 sm:p-7">
      <RadioGroup.Root aria-label="What the code holds" value={type} onValueChange={(next) => onType(next as ContentType)} className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
        {TYPES.map(({ type: one, name, icon: Icon }) => (
          <RadioGroup.Item key={one} value={one} className={cn("flex h-[68px] flex-col items-center justify-center gap-1.5 rounded-2xl text-[13px] font-semibold transition-colors", one === type ? "bg-indigo-deep text-white" : "bg-well text-muted hover:bg-raised-2 hover:text-ink")}>
            <Icon className="size-5" strokeWidth={1.75} aria-hidden="true" />{name}
          </RadioGroup.Item>
        ))}
      </RadioGroup.Root>
      <div className="mt-6 space-y-4">
        {type === "link" ? <Field label="Web address" inputMode="url" placeholder="tokopedia.com/kopi-tugu" value={link.url} onChange={(event) => set("link", { url: event.target.value })} {...plain} /> : null}
        {type === "wifi" ? (
          <>
            <Field label="Name of the network" placeholder="Kopi Tugu" value={wifi.name} onChange={(event) => set("wifi", { name: event.target.value })} {...plain} />
            {wifi.security !== "nopass" ? <Field label="Password" className="font-mono" value={wifi.password} onChange={(event) => set("wifi", { password: event.target.value })} {...plain} /> : null}
            <Segmented<Security> label="Security" value={wifi.security} onChange={(security) => set("wifi", { security })} options={[{ value: "WPA", label: "WPA, WPA2, WPA3" }, { value: "WEP", label: "WEP" }, { value: "nopass", label: "None" }]} />
            <SwitchField label="The network is hidden" checked={wifi.hidden} onChange={(hidden) => set("wifi", { hidden })} />
          </>
        ) : null}
        {type === "contact" ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2"><Field label="Full name" autoComplete="off" value={contact.name} onChange={(event) => set("contact", { name: event.target.value })} /></div>
            <Field label="Phone" type="tel" placeholder="0812-3456-7890" value={contact.phone} onChange={(event) => set("contact", { phone: event.target.value })} {...plain} />
            <Field label="Email" inputMode="email" value={contact.email} onChange={(event) => set("contact", { email: event.target.value })} {...plain} />
            <Field label="Company" autoComplete="off" value={contact.company} onChange={(event) => set("contact", { company: event.target.value })} />
            <Field label="Website" inputMode="url" value={contact.website} onChange={(event) => set("contact", { website: event.target.value })} {...plain} />
          </div>
        ) : null}
        {type === "whatsapp" ? (
          <>
            <Field label="WhatsApp number" type="tel" placeholder="0812-3456-7890" value={whatsapp.phone} onChange={(event) => set("whatsapp", { phone: event.target.value })} {...plain} />
            <Area label="Message that is already typed (optional)" placeholder="Halo kak, saya mau pesan…" value={whatsapp.message} onChange={(event) => set("whatsapp", { message: event.target.value })} />
          </>
        ) : null}
        {type === "place" ? <Field label="Coordinates, a Google Maps link, or a name" placeholder="-7.7829, 110.3671" hint="Coordinates or a link lead to the exact spot. A name starts a search." value={place.where} onChange={(event) => set("place", { where: event.target.value })} {...plain} /> : null}
        {type === "text" ? <Area label="Text" value={text.text} onChange={(event) => set("text", { text: event.target.value })} /> : null}
        <p role="status" className="min-h-5 text-sm leading-snug font-medium text-rose-ink empty:hidden">{problem}</p>
      </div>
    </section>
  );
}
