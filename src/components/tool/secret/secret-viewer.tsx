"use client";

import { MotionConfig } from "framer-motion";
import { Copy, Flame, LockKeyhole, Unlink } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Logo } from "@/components/logo";
import { Toast } from "@/components/shell/toast";
import { Button } from "@/components/ui/button";
import { call } from "@/lib/rpc";
import { keyFrom, unseal } from "@/lib/secret/crypto";
import { SITE } from "@/lib/site";
import { useUi } from "@/stores/ui";

type State = { step: "waiting" } | { step: "damaged" } | { step: "closed"; retry: boolean } | { step: "opening" } | { step: "open"; text: string } | { step: "gone" } | { step: "unreadable" };

function Card({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <div className="bento w-full max-w-[560px] rounded-[32px] p-6 sm:p-10">
      <div aria-hidden="true" className="grid size-14 place-items-center rounded-2xl bg-rose/15 text-rose-ink [&_svg]:size-7">{icon}</div>
      <h1 className="mt-6 text-[30px] leading-[1.05] font-extrabold tracking-[-0.045em] text-balance sm:text-[40px]">{title}</h1>
      {children}
    </div>
  );
}
const TEXT = "mt-4 text-[15px] leading-relaxed text-muted sm:text-base";

/** Nothing is fetched until the button is pressed, because fetching is what destroys the note. */
export function SecretViewer({ id }: { id: string }) {
  const [state, setState] = useState<State>({ step: "waiting" });
  const key = useRef<string | null>(null);
  const say = useUi((store) => store.say);

  useEffect(() => {
    key.current ??= keyFrom(location.hash);
    setState(key.current ? { step: "closed", retry: false } : { step: "damaged" });
  }, []);

  async function open() {
    const secret = key.current;
    if (!secret) return;
    setState({ step: "opening" });
    let note;
    try {
      [note] = await call("deceng_link_open_note", { note_id: id });
    } catch {
      return setState({ step: "closed", retry: true });
    }
    // From here on the link is used up. Without the key in the address, the history of this browser holds nothing either.
    history.replaceState(null, "", location.pathname);
    if (!note) return setState({ step: "gone" });
    try {
      setState({ step: "open", text: await unseal({ ciphertext: note.ciphertext_base64, iv: note.iv_base64 }, secret) });
    } catch {
      setState({ step: "unreadable" });
    }
  }
  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      say("Copied");
    } catch {
      say("Select the text and copy it by hand");
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      <main data-hue="rose" className="relative grid min-h-dvh grid-rows-[auto_1fr_auto] gap-8 p-4 sm:p-6">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(44rem_30rem_at_50%_38%,rgb(244_63_94/0.13),transparent_70%)]" />
        <Link href="/" className="relative flex items-center gap-2.5 justify-self-center rounded-lg py-2 text-[16px] font-extrabold tracking-[-0.035em]"><Logo className="size-7" />{SITE.name}</Link>
        <div className="relative grid place-items-center">
          {state.step === "waiting" ? <div className="min-h-[320px]" /> : null}
          {state.step === "closed" || state.step === "opening" ? (
            <Card icon={<LockKeyhole strokeWidth={1.75} />} title="Somebody sent you a secret">
              <p className={TEXT}>You can open it once. At that moment it is deleted for good, so open it when you have time to read it.</p>
              {state.step === "closed" && state.retry ? <p role="alert" className="mt-4 text-sm leading-relaxed font-medium text-rose-ink">The note couldn&apos;t be fetched. Check your connection and try again.</p> : null}
              <Button variant="rose" size="lg" className="mt-7 h-14 w-full text-base" disabled={state.step === "opening"} onClick={() => void open()}><Flame strokeWidth={2} />{state.step === "opening" ? "Opening…" : "Open the secret"}</Button>
            </Card>
          ) : null}
          {state.step === "open" ? (
            <Card icon={<Flame strokeWidth={1.75} />} title="Here it is, for the only time">
              <pre data-testid="secret-text" className="mt-6 max-h-[46dvh] overflow-auto rounded-2xl bg-well p-4 font-mono text-[15px] leading-relaxed break-words whitespace-pre-wrap select-text sm:p-5">{state.text}</pre>
              <Button variant="rose" size="lg" className="mt-4 h-14 w-full text-base" onClick={() => void copy(state.text)}><Copy strokeWidth={2} />Copy text</Button>
              <p className="mt-4 text-[14px] leading-relaxed text-muted">It is already gone from the server. When you close or reload this page, it is gone from here too.</p>
            </Card>
          ) : null}
          {state.step === "gone" ? (
            <Card icon={<Flame strokeWidth={1.75} />} title="This secret is gone">
              <p className={TEXT}>It was opened before, or its time ran out.</p>
              <p className={TEXT}><span className="font-semibold text-ink">You didn&apos;t open it yourself?</span> Tell the person who sent it. Somebody else may have read it, and a password in it should be changed.</p>
            </Card>
          ) : null}
          {state.step === "damaged" ? (
            <Card icon={<Unlink strokeWidth={1.75} />} title="A part of this link is missing">
              <p className={TEXT}>The key at its end, after the #, was cut off. Ask for the whole link, or copy it again to the last letter. The secret is still unopened.</p>
            </Card>
          ) : null}
          {state.step === "unreadable" ? (
            <Card icon={<Unlink strokeWidth={1.75} />} title="The key doesn't fit this secret">
              <p className={TEXT}>A letter in the link was changed on the way. The note was deleted when you opened it, so ask the sender to make a new one.</p>
            </Card>
          ) : null}
        </div>
        <p className="relative text-center text-[13px] text-faint"><Link href="/tools/secret-note" className="font-semibold underline decoration-line-strong underline-offset-4 hover:text-ink">Send a secret of your own</Link></p>
      </main>
      <Toast />
    </MotionConfig>
  );
}
