"use client";

import { Copy, Flame, Share2 } from "lucide-react";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Vignette } from "@/components/hub/vignettes";
import { LiveCode } from "@/components/qr/live-code";
import { Button } from "@/components/ui/button";
import { Area } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { encode } from "@/lib/qr/matrix";
import { call, databaseConfigured, DatabaseProblem } from "@/lib/rpc";
import { MAX_BYTES, seal, secretLink } from "@/lib/secret/crypto";
import { useDraft } from "@/stores/draft";
import { useUi } from "@/stores/ui";

type Life = "15" | "60" | "1440" | "10080";
const LIVES: readonly { value: Life; label: string; until: string }[] = [
  { value: "15", label: "15 min", until: "15 minutes" },
  { value: "60", label: "1 hour", until: "1 hour" },
  { value: "1440", label: "24 hours", until: "24 hours" },
  { value: "10080", label: "7 days", until: "7 days" },
];
const LOOK = { shape: "rounded", ink: ["#9f1239", "#be123c"], paper: "#ffffff", level: "M", logo: null } as const;

function Made({ link, until, onAgain }: { link: string; until: string; onAgain: () => void }) {
  const say = useUi((state) => state.say);
  const matrix = useMemo(() => encode(link, "L"), [link]);
  const canShare = useSyncExternalStore(() => () => undefined, () => typeof navigator.share === "function", () => false);
  const [address = "", key = ""] = link.split("#");
  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      say("Link copied");
    } catch {
      say("Select the link and copy it by hand");
    }
  }
  return (
    <section aria-labelledby="made" className="bento grid grid-cols-1 gap-7 rounded-[28px] p-5 sm:p-8 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-12">
      <div>
        <h2 id="made" className="text-[28px] leading-[1.05] font-extrabold tracking-[-0.045em] sm:text-[38px]">Your secret is ready to send</h2>
        <p className="mt-3 max-w-[52ch] text-[15px] leading-relaxed text-muted">It can be opened once. If nobody opens it within {until}, it is deleted anyway.</p>
        <p data-testid="secret-link" className="mt-6 rounded-2xl bg-well p-4 font-mono text-[14px] leading-relaxed break-all select-all sm:text-[15px]"><span className="text-muted">{address}</span><span className="text-rose-ink">#{key}</span></p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="rose" size="lg" onClick={() => void copy()}><Copy strokeWidth={2} />Copy link</Button>
          {canShare ? <Button size="lg" onClick={() => void navigator.share({ url: link }).catch(() => undefined)}><Share2 strokeWidth={2} />Share</Button> : null}
          <Button variant="ghost" size="lg" onClick={onAgain}>Write another</Button>
        </div>
        <p className="mt-6 max-w-[56ch] text-[14px] leading-relaxed text-muted"><span className="font-semibold text-ink">Copy it before you leave.</span> The coloured part is the key, and this page has the only copy. Don&apos;t open the link to test it, because that uses it up.</p>
      </div>
      {matrix ? <div className="self-center rounded-3xl bg-white p-4 shadow-bento"><LiveCode matrix={matrix} look={LOOK} label="QR code of the secret link" /></div> : null}
    </section>
  );
}

export function SecretTool() {
  const [text, setText] = useState("");
  const [life, setLife] = useState<Life>("1440");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [link, setLink] = useState<string | null>(null);
  const until = LIVES.find(({ value }) => value === life)?.until ?? "";
  useEffect(() => {
    const draft = useDraft.getState().take();
    if (draft) setText(draft);
  }, []);
  const size = useMemo(() => new TextEncoder().encode(text).length, [text]);

  async function make() {
    setBusy(true);
    setProblem(null);
    try {
      const { sealed, key } = await seal(text);
      const [note] = await call("deceng_link_create_note", { ciphertext: sealed.ciphertext, iv: sealed.iv, burn: true, minutes: Number(life) as 15 | 60 | 1440 | 10080 });
      if (!note) throw new DatabaseProblem("offline");
      setLink(secretLink(location.origin, note.id, key));
      setText("");
    } catch (error) {
      setProblem(error instanceof DatabaseProblem && error.code === "53400" ? "Too many secrets are waiting to be read right now. Try again later." : "The encrypted note couldn't be stored. Check your connection and try again. Your text is still here.");
    } finally {
      setBusy(false);
    }
  }

  if (link) return <div className="mt-6 lg:mt-8"><Made link={link} until={until} onAgain={() => setLink(null)} /></div>;
  return (
    <div className="mt-6 grid grid-cols-1 gap-4 lg:mt-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <section aria-label="Your secret" className="bento space-y-5 rounded-[28px] p-5 sm:p-7">
        <Area label="What only one person may read" rows={7} value={text} onChange={(event) => setText(event.target.value)} placeholder="Wi-Fi password, PIN, private instructions…" autoComplete="off" spellCheck={false} className="min-h-[190px]" />
        {size > MAX_BYTES ? <p role="alert" className="text-sm font-medium text-rose-ink">This is too long. A secret can have about {Math.floor(MAX_BYTES / 1000)},000 characters.</p> : null}
        <Segmented<Life> label="Delete it unread after" value={life} onChange={setLife} options={LIVES} />
        {problem ? <p role="alert" className="text-sm leading-relaxed font-medium text-rose-ink">{problem}</p> : null}
        {databaseConfigured ? <Button variant="rose" size="lg" className="h-14 w-full text-base" disabled={busy || !text.trim() || size > MAX_BYTES} onClick={() => void make()}><Flame strokeWidth={2} />{busy ? "Encrypting…" : "Make a secret link"}</Button> : <p className="text-sm text-muted">Secret notes need a database, and this copy of the site has none connected.</p>}
      </section>
      <section aria-label="How it works" className="bento flex flex-col gap-6 rounded-[28px] p-6 sm:p-7">
        <div className="[&_div]:sm:flex-col [&_div]:sm:items-stretch"><Vignette slug="secret-note" /></div>
        <dl className="divide-y border-t [&_dd]:mt-1 [&_dd]:text-[14.5px] [&_dd]:leading-relaxed [&_dd]:text-muted [&_div]:py-4 [&_dt]:font-semibold">
          <div><dt>Encrypted before it leaves</dt><dd>AES-256-GCM in your browser, with a new key for every note. The server stores text it can&apos;t read, and not who wrote it.</dd></div>
          <div><dt>Whoever has the link can open it</dt><dd>Send it to one person, in a chat you trust. For a password, say in a different message what it is for.</dd></div>
        </dl>
      </section>
    </div>
  );
}
