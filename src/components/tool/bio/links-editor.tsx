"use client";

import { ArrowDown, ArrowUp, Plus, Star, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { BioIcon } from "@/components/bio/bio-icon";
import { Button } from "@/components/ui/button";
import { ICONS, linkFrom } from "@/lib/bio/bio";
import type { BioLink } from "@/lib/database.types";
import { cn } from "@/lib/utils";

const MOST = 24;

export function LinksEditor({ links, onChange }: { links: readonly BioLink[]; onChange: (links: BioLink[]) => void }) {
  const [address, setAddress] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [icons, setIcons] = useState<string | null>(null);

  function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const link = linkFrom(address);
    if (!link) return setProblem("Paste a web address, a phone number, an email address or coordinates.");
    onChange([...links, { id: crypto.randomUUID().slice(0, 8), ...link, highlight: links.length === 0 }]);
    setAddress("");
    setProblem(null);
  }
  const change = (id: string, next: Partial<BioLink>) => onChange(links.map((link) => (link.id === id ? { ...link, ...next } : link)));
  function move(index: number, by: 1 | -1) {
    const next = [...links];
    const [link] = next.splice(index, 1);
    if (link) next.splice(index + by, 0, link);
    onChange(next);
  }

  return (
    <section aria-labelledby="links" className="bento rounded-[28px] p-5 sm:p-7">
      <h2 id="links" className="text-xl font-bold tracking-[-0.03em]">Links</h2>
      <form onSubmit={add} className="mt-4 flex gap-2">
        <input aria-label="Address, number or place to add" value={address} onChange={(event) => { setAddress(event.target.value); setProblem(null); }} placeholder="instagram.com/kopitugu or 0812…" autoComplete="off" autoCapitalize="off" spellCheck={false} className="h-12 min-w-0 flex-1 rounded-xl border border-line-strong bg-canvas px-3.5 text-base outline-none placeholder:text-faint hover:border-faint focus:border-hue sm:text-[15px]" />
        <Button type="submit" size="lg" disabled={!address.trim() || links.length >= MOST}><Plus strokeWidth={2} />Add</Button>
      </form>
      {problem ? <p role="alert" className="mt-2 text-sm font-medium text-rose-ink">{problem}</p> : null}
      {links.length === 0 ? <p className="mt-4 text-sm leading-relaxed text-muted">Name and icon come by themselves. You can change both.</p> : (
        <ul className="mt-4 space-y-2">
          {links.map((link, index) => (
            <li key={link.id} className="rounded-2xl bg-well p-2.5">
              <div className="flex items-center gap-2">
                <button type="button" aria-label={`Icon of ${link.label}`} aria-expanded={icons === link.id} onClick={() => setIcons(icons === link.id ? null : link.id)} className="grid size-11 shrink-0 place-items-center rounded-xl bg-raised-2 text-hue-ink transition-colors hover:bg-line-strong"><BioIcon name={link.icon} className="size-5" /></button>
                <input aria-label="Name of the link" value={link.label} maxLength={80} onChange={(event) => change(link.id, { label: event.target.value })} className="h-11 min-w-0 flex-1 rounded-xl bg-transparent px-2 text-base font-semibold outline-none hover:bg-raised-2 focus:bg-raised-2 sm:text-[15px]" />
              </div>
              {icons === link.id ? <div className="mt-2 grid grid-cols-7 gap-1.5">{ICONS.map((icon) => <button key={icon} type="button" aria-label={icon} aria-pressed={link.icon === icon} onClick={() => { change(link.id, { icon }); setIcons(null); }} className={cn("grid h-10 place-items-center rounded-xl transition-colors", link.icon === icon ? "bg-ink text-canvas" : "bg-raised-2 text-muted hover:text-ink")}><BioIcon name={icon} className="size-5" /></button>)}</div> : null}
              <div className="mt-1 flex items-center">
                <p className="min-w-0 flex-1 truncate pl-1 text-[12.5px] text-faint">{link.url.replace(/^(https?:\/\/(www\.)?|mailto:)/, "")}</p>
                <Button variant="ghost" size="icon" aria-pressed={link.highlight} aria-label={`Make ${link.label} stand out`} className={link.highlight ? "text-hue-ink" : ""} onClick={() => change(link.id, { highlight: !link.highlight })}><Star strokeWidth={1.75} fill={link.highlight ? "currentColor" : "none"} /></Button>
                <Button variant="ghost" size="icon" aria-label={`Move ${link.label} up`} disabled={index === 0} onClick={() => move(index, -1)}><ArrowUp strokeWidth={1.75} /></Button>
                <Button variant="ghost" size="icon" aria-label={`Move ${link.label} down`} disabled={index === links.length - 1} onClick={() => move(index, 1)}><ArrowDown strokeWidth={1.75} /></Button>
                <Button variant="ghost" size="icon" aria-label={`Remove ${link.label}`} onClick={() => onChange(links.filter(({ id }) => id !== link.id))}><Trash2 strokeWidth={1.75} /></Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
