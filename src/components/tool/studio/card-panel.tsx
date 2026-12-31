"use client";

import { Download, Printer } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { SwitchField } from "@/components/ui/switch";
import { LANGS, useLang } from "@/hooks/use-lang";
import { formatPhone, normalizePhone } from "@/lib/phone";
import type { Card, Detail } from "@/lib/print/card";
import { cardFace, cardPdf, type Paper } from "@/lib/print/pdf";
import { detect } from "@/lib/qr/detect";
import { toBlob } from "@/lib/qr/draw";
import type { Look } from "@/lib/qr/look";
import type { Matrix } from "@/lib/qr/matrix";
import type { ContentType, Fields } from "@/lib/qr/payload";
import { save } from "@/lib/save";
import { WORDS, type Lang } from "@/lib/words";
import { cn } from "@/lib/utils";
import { useUi } from "@/stores/ui";

const phoneOf = (text: string) => {
  const number = normalizePhone(text);
  return number ? formatPhone(number) : "";
};

/** What stands under the code, for people whose phone won't scan. */
function detailsFor(type: ContentType, fields: Fields, lang: Lang, password: boolean): Detail[] {
  const words = WORDS[lang];
  const all: Record<ContentType, Detail[]> = {
    link: [{ label: words.linkLabel, value: fields.link.url.trim().replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "") }],
    wifi: [{ label: words.network, value: fields.wifi.name }, ...(password && fields.wifi.security !== "nopass" ? [{ label: words.password, value: fields.wifi.password, exact: true }] : [])],
    contact: [{ label: fields.contact.company.trim() || words.name, value: fields.contact.name.trim() }, fields.contact.phone.trim() ? { label: words.phone, value: phoneOf(fields.contact.phone) } : { label: words.email, value: fields.contact.email.trim() }],
    whatsapp: [{ label: "WhatsApp", value: phoneOf(fields.whatsapp.phone) }],
    place: detect(fields.place.where)?.kind === "text" ? [{ label: words.placeLabel, value: fields.place.where.trim() }] : [],
    text: [],
  };
  return all[type].filter(({ value }) => value);
}

/** The code on a card that can stand on a table, with a preview that is drawn by the same hand as the file. */
export function CardPanel({ type, fields, matrix, look, name }: { type: ContentType; fields: Fields; matrix: Matrix | null; look: Look; name: string }) {
  const [paper, setPaper] = useState<Paper>("a6");
  const [headlines, setHeadlines] = useState<Partial<Record<ContentType, string>>>({});
  const [password, setPassword] = useState(true);
  const [lang, setLang] = useLang();
  const [busy, setBusy] = useState(false);
  const preview = useRef<HTMLCanvasElement>(null);
  const say = useUi((state) => state.say);
  const headline = headlines[type] ?? WORDS[lang][type];

  const card = useMemo<Card | null>(() => (matrix ? { headline: headline.trim(), details: detailsFor(type, fields, lang, password), matrix, look } : null), [matrix, headline, type, fields, lang, password, look]);
  useEffect(() => {
    if (!card) return;
    let current = true;
    const timer = setTimeout(() => {
      cardFace(paper, card, paper === "a6" ? 8 : 5).then((face) => {
        const canvas = preview.current;
        if (!current || !canvas) return;
        canvas.width = face.width;
        canvas.height = face.height;
        canvas.getContext("2d")?.drawImage(face, 0, 0);
      }).catch(() => undefined);
    }, 120);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [card, paper]);

  async function run(make: () => Promise<Blob>, extension: string, done: string) {
    setBusy(true);
    try {
      save(await make(), `${name}-card.${extension}`);
      say(done);
    } catch {
      say("That didn't work. Try again");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="card" className="bento mt-4 grid grid-cols-1 gap-7 rounded-[28px] p-4 sm:p-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-12">
      <div>
        <h2 id="card" className="text-xl font-bold tracking-[-0.03em]">Card for the table</h2>
        <p className="mt-1.5 max-w-[52ch] text-[14.5px] leading-relaxed text-muted">Print it, or put it in an acrylic stand. It uses the colours and the logo from above.</p>
        <div className="mt-6 space-y-5">
          <Field label="Headline" value={headline} maxLength={60} onChange={(event) => setHeadlines({ ...headlines, [type]: event.target.value })} />
          <Segmented<Paper> label="Size" value={paper} onChange={setPaper} options={[{ value: "a6", label: "A6 card" }, { value: "tent", label: "A4 table tent" }]} hint={paper === "tent" ? "Fold the sheet in the middle and it stands by itself, with the card on both sides." : "Fits common acrylic stands. Print at 100%."} />
          <Segmented<Lang> label="Words for customers" value={lang} onChange={setLang} options={LANGS} />
          {type === "wifi" && fields.wifi.security !== "nopass" ? <SwitchField label="Show the password on the card" checked={password} onChange={setPassword} /> : null}
        </div>
        <div className="mt-7 flex flex-wrap gap-2">
          <Button variant="primary" size="lg" disabled={!card || busy} onClick={() => card && void run(() => cardPdf(paper, card, headline || "QR card"), "pdf", "PDF saved")}><Printer strokeWidth={2} />Save PDF</Button>
          <Button size="lg" disabled={!card || busy} onClick={() => card && void run(async () => toBlob(await cardFace(paper, card)), "png", "PNG saved")}><Download strokeWidth={2} />Save PNG</Button>
        </div>
      </div>
      <div className="grid min-h-[300px] place-items-center rounded-3xl bg-well p-6">
        {card ? <canvas ref={preview} role="img" aria-label={`Preview of the card: ${card.headline}`} className={cn("block h-auto rounded-lg shadow-[0_24px_48px_-20px_rgb(0_0_0/0.6)]", paper === "a6" ? "w-full max-w-[290px]" : "w-full max-w-[460px]")} /> : <p className="max-w-[30ch] text-center text-[14.5px] leading-relaxed text-muted">Your card appears here as soon as the code has something to say.</p>}
      </div>
    </section>
  );
}
