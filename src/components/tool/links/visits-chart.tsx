"use client";

import { useState } from "react";
import type { Stats } from "@/lib/database.types";
import { cn } from "@/lib/utils";

const long = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const short = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const date = (day: string) => new Date(`${day}T00:00:00Z`);
const visitsOf = (n: number) => `${n.toLocaleString("en-US")} ${n === 1 ? "visit" : "visits"}`;

/** A round number at or above the highest bar, so that the one line of the grid can be read. */
function ceilingOf(highest: number): number {
  if (highest <= 4) return 4;
  const unit = 10 ** Math.floor(Math.log10(highest));
  return [1, 2, 4, 5, 10].map((step) => step * unit).find((top) => top >= highest) ?? highest;
}

export function VisitsChart({ days }: { days: Stats["days"] }) {
  const [at, setAt] = useState<number | null>(null);
  const top = ceilingOf(Math.max(...days.map(({ visits }) => visits)));
  const shown = at === null ? null : days[at];
  const [first, last] = [days[0], days.at(-1)];
  return (
    <figure>
      <div className="relative pr-9">
        <p aria-hidden="true" className="h-6 text-[13px] tabular-nums">{shown ? <><span className="font-semibold">{visitsOf(shown.visits)}</span> <span className="text-muted">on {long.format(date(shown.day))}</span></> : <span className="text-faint">Visits by day</span>}</p>
        <div className="relative mt-2 h-[150px]" onPointerLeave={() => setAt(null)}>
          {[1, 0.5].map((share) => <div key={share} aria-hidden="true" className="absolute inset-x-0 border-t border-line" style={{ top: `${(1 - share) * 100}%` }}><span className="absolute -top-2 left-full ml-2 text-[11.5px] text-faint tabular-nums">{(top * share).toLocaleString("en-US")}</span></div>)}
          <div role="group" aria-label="Visits by day. Use the arrow keys to read each day." tabIndex={0} className="absolute inset-0 flex items-end gap-[2px] rounded-sm border-b border-line-strong outline-offset-4" onBlur={() => setAt(null)} onKeyDown={(event) => {
            const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
            if (!step) return;
            event.preventDefault();
            setAt((now) => Math.min(days.length - 1, Math.max(0, now === null ? days.length - 1 : now + step)));
          }}>
            {days.map(({ day, visits }, index) => (
              // The whole column answers to the pointer, because a day with one visit is only a few pixels tall.
              <div key={day} className="flex h-full min-w-0 flex-1 items-end justify-center" onPointerEnter={() => setAt(index)} onPointerDown={() => setAt(index)}>
                <div className={cn("w-full max-w-6 rounded-t-[4px] bg-hue-ink transition-opacity duration-100", at !== null && at !== index && "opacity-40")} style={{ height: visits ? `max(3px, ${(visits / top) * 100}%)` : 0 }} />
              </div>
            ))}
          </div>
        </div>
        <div aria-hidden="true" className="mt-2 flex justify-between text-[11.5px] text-faint"><span>{first ? short.format(date(first.day)) : ""}</span><span>{last ? short.format(date(last.day)) : ""}</span></div>
      </div>
      <p role="status" className="sr-only">{shown ? `${long.format(date(shown.day))}: ${visitsOf(shown.visits)}` : ""}</p>
      <details className="mt-3 text-[13px]">
        <summary className="w-fit cursor-pointer rounded font-semibold text-muted hover:text-ink">As a table</summary>
        <table className="mt-2 w-full tabular-nums"><thead><tr className="text-left text-muted"><th className="py-1.5 font-medium">Day</th><th className="py-1.5 text-right font-medium">Visits</th></tr></thead>
          <tbody className="divide-y border-t">{[...days].reverse().map(({ day, visits }) => <tr key={day}><td className="py-1.5">{long.format(date(day))}</td><td className="py-1.5 text-right">{visits.toLocaleString("en-US")}</td></tr>)}</tbody></table>
      </details>
    </figure>
  );
}

/** Shares of one whole, as rows. The number stands beside every bar, so nothing depends on its colour or length. */
export function Shares({ title, rows, total }: { title: string; rows: readonly { name: string; visits: number }[]; total: number }) {
  return (
    <section>
      <h4 className="text-[13px] font-medium text-muted">{title}</h4>
      <ul className="mt-2 space-y-2.5">
        {rows.map(({ name, visits }) => (
          <li key={name}>
            <div className="flex justify-between gap-4 text-[14px]"><span className="truncate font-medium">{name}</span><span className="shrink-0 text-muted tabular-nums">{visits.toLocaleString("en-US")} ({Math.round((visits / total) * 100)}%)</span></div>
            <div aria-hidden="true" className="mt-1 h-1.5 overflow-hidden rounded-full bg-well"><div className="h-full rounded-full bg-hue-ink" style={{ width: `${(visits / total) * 100}%` }} /></div>
          </li>
        ))}
      </ul>
    </section>
  );
}
