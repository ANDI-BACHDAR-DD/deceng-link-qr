import { Check, Globe, MapPin, MessageCircle, Store, UserRoundPlus } from "lucide-react";
import { dotsPath, marksPath } from "@/lib/qr/draw";
import type { Shape } from "@/lib/qr/look";
import { encode } from "@/lib/qr/matrix";
import type { ToolSlug } from "@/lib/tools";
import { cn } from "@/lib/utils";

/** What each tool makes, drawn small. The names and numbers are examples, so screen readers skip them. */
const matrix = encode("https://deceng-link-qr.vercel.app");
const STYLES: readonly { shape: Shape; ink: string; paper: string; place: string }[] = [
  { shape: "square", ink: "#10131d", paper: "#ffffff", place: "-rotate-[9deg] -translate-x-[58%] group-hover:-translate-x-[74%] group-hover:-rotate-[12deg]" },
  { shape: "dots", ink: "#9f1239", paper: "#fff1f3", place: "rotate-[9deg] translate-x-[58%] group-hover:translate-x-[74%] group-hover:rotate-[12deg]" },
  { shape: "rounded", ink: "#3730a3", paper: "#ffffff", place: "group-hover:-translate-y-1.5" },
];

function Codes() {
  if (!matrix) return null;
  const box = `-3 -3 ${matrix.size + 6} ${matrix.size + 6}`;
  return (
    <div className="grid h-full place-items-center">
      {STYLES.map(({ shape, ink, paper, place }) => (
        <div key={shape} className={cn("col-start-1 row-start-1 size-[136px] max-[359px]:size-[108px] rounded-2xl shadow-[0_14px_30px_-10px_rgb(0_0_0/0.55)] transition-transform duration-300 ease-out sm:size-[150px]", place)} style={{ background: paper }}>
          <svg viewBox={box} className="size-full"><g fill={ink}><path d={marksPath(matrix.size, shape)} fillRule="evenodd" /><path d={dotsPath(matrix, shape)} /></g></svg>
        </div>
      ))}
    </div>
  );
}

function Cashier() {
  return (
    <div className="mx-auto flex h-full max-w-[320px] flex-col justify-center">
      <p className="text-center text-[42px] leading-none font-extrabold tracking-[-0.05em] tabular-nums sm:text-[50px]"><span className="mr-2 align-[0.42em] text-lg tracking-normal text-muted">Rp</span>45.000</p>
      <div className="mt-6 grid grid-cols-4 gap-1.5">
        {["+10k", "+25k", "+50k", "+100k"].map((amount) => <span key={amount} className={cn("rounded-xl py-3 text-center font-mono text-[13px] font-semibold transition-colors", amount === "+25k" ? "bg-hue/20 text-hue-ink" : "bg-well text-muted")}>{amount}</span>)}
      </div>
    </div>
  );
}

function Blank({ children }: { children: string }) {
  return <span className="rounded-md bg-hue/20 px-1 py-0.5 font-mono text-[0.88em] font-semibold text-hue-ink">{children}</span>;
}

function Queue() {
  return (
    <div className="mx-auto flex h-full max-w-[380px] flex-col justify-center gap-3">
      <p className="self-start rounded-2xl rounded-bl-md bg-raised-2 px-4 py-3 text-[14px] leading-relaxed">Halo <Blank>{"{{nama}}"}</Blank>, nomor BIB kamu <Blank>{"{{bib}}"}</Blank></p>
      <ul className="divide-y rounded-2xl bg-well px-4 text-[13.5px]">
        {[["Rina", true], ["Bagus", true], ["Dewi", false]].map(([name, sent]) => (
          <li key={String(name)} className="flex h-10 items-center justify-between"><span className="font-medium">{name}</span>{sent ? <span className="flex items-center gap-1.5 text-hue-ink"><Check className="size-4" strokeWidth={2.5} />Sent</span> : <span className="text-muted">Next</span>}</li>
        ))}
      </ul>
    </div>
  );
}

const VISITS = [18, 26, 22, 38, 34, 52, 47, 41, 60, 74, 66, 92];
function Visits() {
  return (
    <div className="mx-auto flex h-full max-w-[360px] flex-col justify-center">
      <p className="text-center font-mono text-[17px] font-semibold tracking-[-0.02em]"><span className="text-muted">/s/</span>promo-lebaran</p>
      <div className="mt-5 flex h-[104px] items-end gap-1.5">
        {VISITS.map((height, day) => <span key={day} className={cn("flex-1 origin-bottom rounded-t-[5px] rounded-b-[2px] transition-transform duration-300 ease-out group-hover:scale-y-105", day === VISITS.length - 1 ? "bg-hue" : "bg-hue/30")} style={{ height: `${height}%`, transitionDelay: `${day * 14}ms` }} />)}
      </div>
    </div>
  );
}

function Phone() {
  const row = "flex h-10 items-center gap-2.5 rounded-xl px-3 text-[12.5px] font-semibold [&_svg]:size-4";
  return (
    <div className="mx-auto h-full w-full max-w-[216px] overflow-hidden">
      <div className="flex min-h-full flex-col rounded-t-[34px] border-[7px] border-b-0 border-[#272c3b] bg-[#f6f7fb] px-3.5 pt-8 pb-5 text-[#10131d] shadow-[0_0_0_1px_rgb(255_255_255/0.08)] transition-transform duration-300 ease-out group-hover:translate-y-1.5">
        <div className="mx-auto grid size-16 place-items-center rounded-full bg-[#4338ca] text-xl font-extrabold text-white">KT</div>
        <p className="mt-3 text-center text-[16px] font-extrabold tracking-[-0.03em]">Kopi Tugu</p>
        <p className="mt-0.5 text-center text-[11.5px] text-[#4b5268]">Kopi susu dekat Tugu Jogja</p>
        <div className="mt-4 space-y-1.5">
          <p className={cn(row, "bg-[#4338ca] text-white")}><UserRoundPlus />Save contact</p>
          <p className={cn(row, "bg-white")}><MessageCircle />WhatsApp</p>
          <p className={cn(row, "bg-white")}><Store />Menu</p>
          <p className={cn(row, "bg-white")}><Globe />Website</p>
          <p className={cn(row, "bg-white")}><MapPin />Find us</p>
        </div>
        {/* Streets around a pin. Takes whatever height is left, and disappears where there is none. */}
        <div className="mt-1.5 min-h-0 flex-1 basis-0 overflow-hidden rounded-xl bg-[#e4e8f3]">
          <svg viewBox="0 0 174 260" preserveAspectRatio="xMidYMid slice" className="size-full" fill="none">
            <path stroke="#fff" strokeWidth="9" d="M88-10v280M-10 128h194M-10 40l194 30M-10 216l194-24" />
            <path stroke="#fff" strokeWidth="4" d="M34-10v280M140-10v280M-10 84h194M-10 172h194" />
            <path fill="#4338ca" d="M88 98a17 17 0 0 0-17 17c0 12 17 27 17 27s17-15 17-27a17 17 0 0 0-17-17Z" />
            <circle cx="88" cy="115" r="6" fill="#fff" />
          </svg>
        </div>
      </div>
    </div>
  );
}

/** The one idea behind a secret note: which half of the link the server gets to see. */
function SplitLink() {
  const part = "min-w-0 flex-1";
  const code = "block truncate rounded-2xl px-4 py-4 font-mono text-[14px] font-semibold sm:text-[16px]";
  return (
    <div className="flex h-full flex-col justify-center gap-3 sm:flex-row sm:items-center sm:gap-2">
      <div className={part}><span className={cn(code, "bg-well text-muted")}>/secret/9b1c4e70</span><span className="mt-2 block px-1 text-[13px] text-muted">The server gets this half and a text it can&apos;t read</span></div>
      <div className={part}><span className={cn(code, "bg-hue/15 text-hue-ink")}>#k=Qm7xT2vLr0a</span><span className="mt-2 block px-1 text-[13px] text-muted">The key stays in the browser of whoever has the link</span></div>
    </div>
  );
}

const DRAWN: Record<ToolSlug, () => React.ReactNode> = { "qr-studio": Codes, "qris-dynamic": Cashier, "whatsapp-ops": Queue, shortlinks: Visits, biolink: Phone, "secret-note": SplitLink };

export function Vignette({ slug }: { slug: ToolSlug }) {
  const Drawing = DRAWN[slug];
  return <div aria-hidden="true" className="h-full select-none">{Drawing()}</div>;
}
