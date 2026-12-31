"use client";

import { Check, ImagePlus, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { BioView } from "@/components/bio/bio-view";
import { Button } from "@/components/ui/button";
import { Area, Field } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { cleanUsername, isUsername, RESERVED, THEMES } from "@/lib/bio/bio";
import type { Accent, BioCard } from "@/lib/database.types";
import { canvasOf } from "@/lib/qr/draw";
import { call, databaseConfigured } from "@/lib/rpc";
import { cn } from "@/lib/utils";
import { useBio } from "@/stores/bio";
import { LinksEditor } from "./links-editor";
import { PublishBar } from "./publish-bar";

const SIDE = 320;
/** Cuts the middle out of a photo and makes it small enough to be a part of the page. Its location and camera data are left behind. */
async function readPhoto(file: File): Promise<string> {
  const photo = await createImageBitmap(file);
  const { canvas, context } = canvasOf(SIDE, SIDE);
  const cut = Math.min(photo.width, photo.height);
  context.fillStyle = "#fff";
  context.fillRect(0, 0, SIDE, SIDE);
  context.imageSmoothingQuality = "high";
  context.drawImage(photo, (photo.width - cut) / 2, (photo.height - cut) / 2, cut, cut, 0, 0, SIDE, SIDE);
  photo.close();
  return canvas.toDataURL("image/jpeg", 0.86);
}

type Free = "idle" | "checking" | "free" | "taken";
function useFree(username: string, own: string | undefined): Free {
  const [free, setFree] = useState<Free>("idle");
  useEffect(() => {
    if (!databaseConfigured || !isUsername(username) || username === own) return setFree("idle");
    if (RESERVED.includes(username)) return setFree("taken");
    setFree("checking");
    let current = true;
    const timer = setTimeout(() => {
      call("deceng_link_public_bio", { bio_username: username }).then((found) => current && setFree(found.length ? "taken" : "free")).catch(() => current && setFree("idle"));
    }, 450);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [username, own]);
  return free;
}

function Profile() {
  const { bio, online, edit } = useBio();
  const picker = useRef<HTMLInputElement>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const free = useFree(bio.username, online?.username);
  async function pick(file: File | undefined) {
    if (!file) return;
    setProblem(null);
    try {
      edit({ avatar_url: await readPhoto(file) });
    } catch {
      setProblem("This file can't be opened as a picture. Use a JPG or PNG.");
    }
  }
  return (
    <section aria-labelledby="profile" className="bento rounded-[28px] p-5 sm:p-7">
      <h2 id="profile" className="text-xl font-bold tracking-[-0.03em]">Profile</h2>
      <div className="mt-5 flex items-center gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element -- a picture from this device, already small */}
        {bio.avatar_url ? <img src={bio.avatar_url} alt="Your photo" className="size-20 rounded-[26px] object-cover" /> : <div aria-hidden="true" className="grid size-20 place-items-center rounded-[26px] bg-well text-muted"><ImagePlus className="size-7" strokeWidth={1.5} /></div>}
        <input ref={picker} type="file" accept="image/*" className="sr-only" tabIndex={-1} aria-label="Your photo or logo" onChange={(event) => { void pick(event.target.files?.[0]); event.target.value = ""; }} />
        <div className="flex gap-2"><Button onClick={() => picker.current?.click()}>{bio.avatar_url ? "Change photo" : "Add photo or logo"}</Button>{bio.avatar_url ? <Button variant="ghost" size="icon" className="size-11" aria-label="Remove photo" onClick={() => edit({ avatar_url: null })}><Trash2 strokeWidth={1.75} /></Button> : null}</div>
      </div>
      {problem ? <p role="alert" className="mt-3 text-sm font-medium text-rose-ink">{problem}</p> : null}
      <div className="mt-5 space-y-4">
        <Field label="Name" maxLength={80} autoComplete="off" placeholder="Kopi Tugu" value={bio.display_name} onChange={(event) => edit({ display_name: event.target.value })} />
        <div>
          <label htmlFor="username" className="mb-1.5 block text-[13px] font-medium text-muted">Address of your page</label>
          <div className="flex h-12 items-center rounded-xl border border-line-strong bg-canvas px-3.5 font-mono text-base focus-within:border-hue sm:text-[15px]">
            <span className="text-faint">/@</span>
            <input id="username" value={bio.username} onChange={(event) => edit({ username: cleanUsername(event.target.value) })} placeholder="kopitugu" autoComplete="off" autoCapitalize="off" spellCheck={false} className="h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-faint" />
            <span role="status" className={cn("flex items-center gap-1 font-sans text-[13px] font-semibold", free === "taken" ? "text-rose-ink" : "text-emerald-ink")}>{free === "free" ? <><Check className="size-4" strokeWidth={2.5} aria-hidden="true" />Free</> : free === "taken" ? "Taken" : null}</span>
          </div>
        </div>
        <Area label="About you" maxLength={280} placeholder="Kopi susu dekat Tugu Jogja. Buka tiap hari, 7 pagi sampai 10 malam." value={bio.bio ?? ""} onChange={(event) => edit({ bio: event.target.value || null })} />
        <div>
          <p id="accent" className="mb-2 text-[13px] font-medium text-muted">Colour</p>
          <div role="group" aria-labelledby="accent" className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {(Object.keys(THEMES) as Accent[]).map((accent) => {
              const theme = THEMES[accent];
              const on = bio.theme_accent === accent;
              return <button key={accent} type="button" aria-pressed={on} onClick={() => edit({ theme_accent: accent })} className={cn("rounded-2xl p-1.5 text-[12.5px] font-semibold transition-colors", on ? "bg-raised-2 text-ink ring-2 ring-indigo" : "bg-well text-muted hover:bg-raised-2 hover:text-ink")}><span aria-hidden="true" className="flex h-11 items-center justify-center rounded-xl" style={{ background: theme.soft }}><span className="size-5 rounded-full" style={{ background: theme.deep }} /></span><span className="mt-1.5 mb-0.5 block">{theme.name}</span></button>;
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

function ContactCard() {
  const { bio, edit } = useBio();
  const card = bio.vcard_json;
  const set = (change: BioCard) => edit({ vcard_json: { ...card, ...change } });
  return (
    <section aria-labelledby="contact" className="bento rounded-[28px] p-5 sm:p-7">
      <h2 id="contact" className="text-xl font-bold tracking-[-0.03em]">Contact card</h2>
      <p className="mt-1.5 max-w-[56ch] text-[14.5px] leading-relaxed text-muted">With a phone number or an email address, visitors get a button that saves you in their contacts. Everybody can see what you write here.</p>
      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Phone and WhatsApp" type="tel" placeholder="0812-3456-7890" autoComplete="off" value={card.phone ?? ""} onChange={(event) => set({ phone: event.target.value })} />
        <Field label="Email" inputMode="email" autoComplete="off" autoCapitalize="off" value={card.email ?? ""} onChange={(event) => set({ email: event.target.value })} />
        <Field label="Company or job" autoComplete="off" maxLength={120} value={card.company ?? ""} onChange={(event) => set({ company: event.target.value })} />
        <Field label="Website" inputMode="url" autoComplete="off" autoCapitalize="off" value={card.website ?? ""} onChange={(event) => set({ website: event.target.value })} />
      </div>
    </section>
  );
}

export function BioTool() {
  const { bio, start, edit } = useBio();
  const [view, setView] = useState<"edit" | "preview">("edit");
  useEffect(() => start(), [start]);
  const page = THEMES[bio.theme_accent].page;
  return (
    <div className="mt-5 lg:mt-8">
      <div className="mb-4 lg:hidden"><Segmented label="Show" value={view} onChange={setView} options={[{ value: "edit", label: "Edit" }, { value: "preview", label: "Preview" }]} /></div>
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_380px] xl:grid-cols-[minmax(0,1fr)_420px]">
        <div className={cn("space-y-4", view === "preview" && "hidden lg:block")}>
          <PublishBar />
          <Profile />
          <LinksEditor links={bio.links_json} onChange={(links_json) => edit({ links_json })} />
          <ContactCard />
        </div>
        <section aria-label="Preview" className={cn("lg:sticky lg:top-[92px]", view === "edit" && "hidden lg:block")}>
          <div className="mx-auto w-full max-w-[380px] overflow-hidden rounded-[48px] border-[9px] border-[#272c3b] shadow-float">
            <div className="h-[min(700px,calc(100dvh-140px))] overflow-y-auto overscroll-contain" style={{ background: page }}><BioView bio={bio} preview /></div>
          </div>
        </section>
      </div>
    </div>
  );
}
