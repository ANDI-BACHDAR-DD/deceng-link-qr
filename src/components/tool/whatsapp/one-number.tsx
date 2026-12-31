"use client";

import { ArrowUpRight } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Area, Field } from "@/components/ui/input";
import { formatPhone, normalizePhone } from "@/lib/phone";
import { chatLink } from "@/lib/whatsapp/contacts";
import { Bubble } from "./bubble";

/** One chat with a number that isn't in the contacts. */
export function OneNumber({ first }: { first: string }) {
  const [phone, setPhone] = useState(first);
  const [message, setMessage] = useState("");
  const number = normalizePhone(phone);
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <section aria-label="Message" className="bento space-y-5 rounded-[28px] p-5 sm:p-7">
        <Field label="WhatsApp number" type="tel" inputMode="tel" autoComplete="off" placeholder="0812-3456-7890" value={phone} onChange={(event) => setPhone(event.target.value)} hint="With or without 0, +62, spaces and dashes. For other countries, begin with + and the country code." />
        <Area label="Message (optional)" rows={4} maxLength={4000} placeholder="Halo kak, saya mau tanya…" value={message} onChange={(event) => setMessage(event.target.value)} />
      </section>
      <section aria-label="Preview" className="bento flex flex-col rounded-[28px] p-5 sm:p-7">
        <p className="text-[13px] text-muted">To</p>
        <p role="status" className="mt-0.5 text-[26px] font-extrabold tracking-[-0.04em] tabular-nums">{number ? formatPhone(number) : phone.trim() ? <span className="text-faint">Number incomplete</span> : <span className="text-faint">+62 …</span>}</p>
        <div className="my-6 flex-1">{message.trim() ? <Bubble text={message.trim()} /> : <p className="text-[14.5px] leading-relaxed text-muted">Without a message, the chat opens empty and you write in WhatsApp.</p>}</div>
        {number ? <Button asChild variant="emerald" size="lg" className="h-14 w-full text-base"><a href={chatLink(number, message)} target="_blank" rel="noopener noreferrer">Open the chat<ArrowUpRight strokeWidth={2.25} /></a></Button> : <Button variant="emerald" size="lg" className="h-14 w-full text-base" disabled>Open the chat</Button>}
        <p className="mt-3 text-[13px] leading-snug text-faint">Nothing is sent until you press send in WhatsApp.</p>
      </section>
    </div>
  );
}
