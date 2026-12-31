"use client";

import { ChartNoAxesColumn, Copy, Pause, Shuffle, Tags as TagsIcon } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { SignInPanel } from "@/components/account/sign-in-panel";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/input";
import type { ShortLink } from "@/lib/database.types";
import { cleanSlug, destinationOf, finishSlug, isSlug, NO_TAGS, PLACES, randomSlug, withTags, type Tags } from "@/lib/links/links";
import { cn } from "@/lib/utils";
import { useAccount } from "@/stores/account";
import { useDraft } from "@/stores/draft";
import { useLinks } from "@/stores/links";
import { useUi } from "@/stores/ui";
import { LinkPanel } from "./link-panel";

const plain = { autoComplete: "off", autoCapitalize: "off", autoCorrect: "off", spellCheck: false } as const;

function List({ onOpen }: { onOpen: (link: ShortLink) => void }) {
  const { links, failed, load } = useLinks();
  const say = useUi((state) => state.say);
  const [search, setSearch] = useState("");
  useEffect(() => {
    if (!useLinks.getState().links) void load();
  }, [load]);
  const wanted = search.trim().toLowerCase();
  const found = links?.filter(({ slug, title, destination_url }) => `${slug} ${title ?? ""} ${destination_url}`.toLowerCase().includes(wanted));
  return (
    <section aria-labelledby="yours" className="bento rounded-[28px] p-5 sm:p-7">
      <div className="flex items-center justify-between gap-4">
        <h2 id="yours" className="text-xl font-bold tracking-[-0.03em]">Your links</h2>
        {links && links.length > 5 ? <input type="search" aria-label="Search your links" placeholder="Search" value={search} onChange={(event) => setSearch(event.target.value)} className="h-10 w-[180px] rounded-xl border border-line-strong bg-canvas px-3 text-base outline-none placeholder:text-faint focus:border-hue sm:text-sm" /> : null}
      </div>
      {failed ? <div className="py-8 text-center text-sm"><p className="text-muted">Your links couldn&apos;t be loaded.</p><Button size="sm" className="mt-3" onClick={() => void load()}>Try again</Button></div>
        : !found ? <p role="status" className="py-10 text-center text-sm text-muted">Loading your links…</p>
        : found.length === 0 ? <p className="py-10 text-center text-sm leading-relaxed text-muted">{wanted ? "No link fits this search." : "Your first link will appear here, with its visits."}</p>
        : (
          <ul className="mt-3 divide-y">
            {found.map((link) => (
              <li key={link.id} className="flex items-center gap-1 py-1.5">
                <button type="button" onClick={() => onOpen(link)} aria-label={`Open /s/${link.slug}, ${link.click_count} visits`} className="-ml-2.5 flex min-w-0 flex-1 items-center gap-4 rounded-2xl px-2.5 py-2.5 text-left transition-colors hover:bg-raised-2">
                  <span className="min-w-0 flex-1">
                    <span className={cn("block truncate font-mono text-[15px] font-semibold", !link.is_active && "text-muted")}><span className="text-muted">/s/</span>{link.slug}</span>
                    <span className="mt-0.5 block truncate text-[13px] text-muted">{link.title ?? link.destination_url.replace(/^https?:\/\/(www\.)?/, "")}</span>
                  </span>
                  {link.is_active ? null : <span className="flex shrink-0 items-center gap-1 rounded-lg bg-well px-2 py-1 text-[12px] font-semibold text-muted"><Pause className="size-3" strokeWidth={2.5} aria-hidden="true" />Paused</span>}
                  <span className="flex shrink-0 items-center gap-1.5 text-[15px] font-bold tabular-nums"><ChartNoAxesColumn className="size-4 text-hue-ink" strokeWidth={2} aria-hidden="true" />{link.click_count.toLocaleString("en-US")}</span>
                </button>
                <Button variant="ghost" size="icon" aria-label={`Copy /s/${link.slug}`} onClick={() => void navigator.clipboard.writeText(`${location.origin}/s/${link.slug}`).then(() => say("Link copied"), () => say("This browser doesn't allow copying"))}><Copy strokeWidth={1.75} /></Button>
              </li>
            ))}
          </ul>
        )}
    </section>
  );
}

export function LinksTool() {
  const [address, setAddress] = useState("");
  const [tagged, setTagged] = useState(false);
  const [tags, setTags] = useState<Tags>(NO_TAGS);
  const [slug, setSlug] = useState("");
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [chosen, setChosen] = useState<string | null>(null);
  const status = useAccount((state) => state.status);
  const add = useLinks((state) => state.add);
  const link = useLinks((state) => state.links?.find(({ id }) => id === chosen) ?? null);
  const say = useUi((state) => state.say);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const draft = useDraft.getState().take();
    if (destinationOf(draft)) setAddress(draft);
  }, []);

  const base = destinationOf(address);
  const destination = base && tagged ? withTags(base, tags) : base;
  const signedIn = status === "signed-in";
  const copy = (text: string) => void navigator.clipboard.writeText(text).then(() => say("Link copied"), () => say("This browser doesn't allow copying"));

  async function make(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!destination || !signedIn) return;
    const name = finishSlug(slug) || randomSlug();
    if (!isSlug(name)) return setProblem("The short name needs at least 3 letters or numbers.");
    setBusy(true);
    setProblem(null);
    try {
      const made = await add({ slug: name, destination_url: destination, title: title.trim() || null });
      copy(`${location.origin}/s/${made.slug}`);
      setAddress("");
      setSlug("");
      setTitle("");
      setTags(NO_TAGS);
    } catch (error) {
      setProblem(error instanceof Error ? error.message : "It wasn't saved. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-6 grid grid-cols-1 items-start gap-4 lg:mt-8 lg:grid-cols-2">
      <form onSubmit={(event) => void make(event)} className="bento space-y-5 rounded-[28px] p-5 sm:p-7">
        <Field label="Long address" inputMode="url" placeholder="tokopedia.com/kopi-tugu/promo" value={address} onChange={(event) => setAddress(event.target.value)} {...plain} />
        {address.trim() && !base ? <p className="text-sm font-medium text-rose-ink">This isn&apos;t a web address yet. It should look like tokopedia.com/kopi</p> : null}
        <div className="rounded-2xl bg-well p-4">
          <button type="button" aria-expanded={tagged} onClick={() => setTagged(!tagged)} className="flex w-full items-center gap-3 rounded-lg text-left">
            <TagsIcon className="size-5 shrink-0 text-hue-ink" strokeWidth={1.75} aria-hidden="true" />
            <span className="flex-1"><span className="block text-[14.5px] font-semibold">Campaign tags</span><span className="block text-[13px] leading-snug text-muted">Tell Google Analytics where a visitor saw the link</span></span>
            <span className="text-[13.5px] font-semibold text-hue-ink">{tagged ? "Remove" : "Add"}</span>
          </button>
          {tagged ? (
            <div className="mt-4 space-y-4 border-t pt-4">
              <div className="flex flex-wrap gap-1.5">{PLACES.map((place) => {
                const on = tags.source === place.source && tags.medium === place.medium;
                return <button key={place.name} type="button" aria-pressed={on} onClick={() => setTags({ ...tags, source: place.source, medium: place.medium })} className={cn("h-9 rounded-xl px-3 text-[13px] font-semibold transition-colors", on ? "bg-ink text-canvas" : "bg-raised-2 text-muted hover:text-ink")}>{place.name}</button>;
              })}</div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Field label="Source" placeholder="instagram" value={tags.source} onChange={(event) => setTags({ ...tags, source: event.target.value })} {...plain} />
                <Field label="Medium" placeholder="bio" value={tags.medium} onChange={(event) => setTags({ ...tags, medium: event.target.value })} {...plain} />
                <Field label="Campaign" placeholder="promo-lebaran" value={tags.campaign} onChange={(event) => setTags({ ...tags, campaign: event.target.value })} {...plain} />
              </div>
              {destination ? <div className="flex items-start gap-2"><p data-testid="tagged" className="min-w-0 flex-1 font-mono text-[13px] leading-relaxed break-all text-muted">{destination}</p><Button variant="ghost" size="icon" aria-label="Copy the tagged address" onClick={() => copy(destination)}><Copy strokeWidth={1.75} /></Button></div> : null}
            </div>
          ) : null}
        </div>
        {signedIn ? (
          <>
            <div>
              <label htmlFor="slug" className="mb-1.5 block text-[13px] font-medium text-muted">Short name</label>
              <div className="flex h-12 items-center rounded-xl border border-line-strong bg-canvas pr-1.5 pl-3.5 font-mono text-base focus-within:border-hue sm:text-[15px]">
                <span className="text-faint">/s/</span>
                <input id="slug" value={slug} onChange={(event) => { setSlug(cleanSlug(event.target.value)); setProblem(null); }} placeholder="promo-lebaran" className="h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-faint" {...plain} />
                <Button variant="ghost" size="sm" onClick={() => setSlug(randomSlug())} aria-label="Draw a random name"><Shuffle strokeWidth={1.75} /></Button>
              </div>
              <p className="mt-1.5 text-xs text-faint">Leave it empty for a random one. It can&apos;t be changed later, but the address behind it can.</p>
            </div>
            <Field label="Note for yourself (optional)" maxLength={120} autoComplete="off" value={title} onChange={(event) => setTitle(event.target.value)} />
            {problem ? <p role="alert" className="text-sm font-medium text-rose-ink">{problem}</p> : null}
            <Button type="submit" variant="primary" size="lg" className="h-14 w-full text-base" disabled={!destination || busy}>{busy ? "Saving…" : "Make short link"}</Button>
          </>
        ) : null}
      </form>
      {status === "loading" ? <p role="status" className="bento rounded-[28px] p-10 text-center text-sm text-muted">Opening your account…</p> : signedIn ? <List onOpen={(one) => { setChosen(one.id); setOpen(true); }} /> : <SignInPanel title="Sign in to make it short">A short link keeps working for years, so it has to belong to somebody who can change it. Campaign tags work without an account.</SignInPanel>}
      <LinkPanel link={link} open={open && link !== null} onClose={() => setOpen(false)} />
    </div>
  );
}
