"use client";

import { ArrowUpRight, Copy, QrCode, Rocket } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AuthForm } from "@/components/account/auth-form";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { bioProblem } from "@/lib/bio/bio";
import { cloudConfigured } from "@/lib/supabase";
import { useAccount } from "@/stores/account";
import { useBio } from "@/stores/bio";
import { useDraft } from "@/stores/draft";
import { useUi } from "@/stores/ui";

export function PublishBar() {
  const { bio, online, changed, failed, load, publish, discard, takeDown } = useBio();
  const status = useAccount((state) => state.status);
  const say = useUi((state) => state.say);
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sure, setSure] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const signedIn = status === "signed-in";
  const address = online ? `${location.origin}/@${online.username}` : null;
  const moved = online && online.username !== bio.username && bio.username !== "";

  useEffect(() => {
    if (signedIn) {
      setAsking(false);
      if (useBio.getState().online === undefined) void load();
    }
  }, [signedIn, load]);
  useEffect(() => setProblem(null), [bio]);

  async function run(work: () => Promise<void>, done: string) {
    setBusy(true);
    setProblem(null);
    try {
      await work();
      say(done);
      setSure(false);
    } catch (error) {
      setProblem(error instanceof Error ? error.message : "That didn't work. Try again.");
    } finally {
      setBusy(false);
    }
  }
  function press() {
    const missing = bioProblem(bio);
    if (missing) return setProblem(missing);
    if (!signedIn) return setAsking(true);
    void run(publish, online ? "Changes are online" : "Your page is online");
  }

  return (
    <section aria-label="Publish" className="bento rounded-[28px] p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1 basis-[200px]">
          {address ? <a href={address} target="_blank" rel="noopener noreferrer" className="flex w-fit max-w-full items-center gap-1 rounded font-mono text-[16px] font-semibold hover:underline"><span className="truncate">/@{online?.username}</span><ArrowUpRight className="size-4 shrink-0 text-muted" strokeWidth={2} aria-hidden="true" /></a> : <p className="text-[16px] font-bold tracking-[-0.02em]">Not published yet</p>}
          <p role="status" className="mt-0.5 text-[13px] text-muted">{failed ? "Your page couldn't be loaded." : online ? (changed ? "You have changes that visitors don't see yet" : "Online, and up to date") : signedIn && online === undefined ? "Looking for your page…" : "Only you can see this, on this device"}</p>
        </div>
        {failed ? <Button onClick={() => void load()}>Try again</Button> : <Button variant="primary" size="lg" disabled={busy || (online !== null && online !== undefined && !changed) || (signedIn && online === undefined)} onClick={press}><Rocket strokeWidth={2} />{busy ? "One moment…" : online ? "Publish changes" : "Publish page"}</Button>}
      </div>
      {problem ? <p role="alert" className="mt-3 text-sm leading-relaxed font-medium text-rose-ink">{problem}</p> : null}
      {moved && changed ? <p className="mt-3 text-sm leading-relaxed text-muted"><span className="font-semibold text-ink">Your address will change.</span> Links and printed codes to /@{online.username} stop working, and somebody else can take that name.</p> : null}
      {address ? (
        <div className="mt-4 flex flex-wrap gap-1.5 border-t pt-4">
          <Button size="sm" onClick={() => void navigator.clipboard.writeText(address).then(() => say("Link copied"), () => say("This browser doesn't allow copying"))}><Copy />Copy link</Button>
          <Button size="sm" onClick={() => { useDraft.getState().set(address); router.push("/tools/qr-studio"); }}><QrCode />Make a QR</Button>
          {changed ? <Button size="sm" variant="ghost" onClick={discard}>Undo changes</Button> : null}
          <Button size="sm" variant="ghost" className="ml-auto" onClick={() => setSure(true)}>Take offline</Button>
        </div>
      ) : null}
      {sure ? (
        <div className="mt-3 rounded-2xl bg-rose/12 p-4">
          <p className="text-sm leading-relaxed font-medium">Visitors will find nothing at this address, and somebody else can take the name. What you wrote stays here on this device.</p>
          <div className="mt-3 flex gap-2"><Button variant="rose" disabled={busy} onClick={() => void run(takeDown, "Your page is offline")}>Take it offline</Button><Button onClick={() => setSure(false)}>Keep it online</Button></div>
        </div>
      ) : null}
      <Panel open={asking && !signedIn} onOpenChange={setAsking} title="Sign in to publish" description="The page gets an address under your name. Everything you wrote stays as it is.">
        <div className="pt-3">{cloudConfigured ? <AuthForm /> : <p className="text-sm text-muted">This copy of the site has no accounts connected.</p>}</div>
      </Panel>
    </section>
  );
}
