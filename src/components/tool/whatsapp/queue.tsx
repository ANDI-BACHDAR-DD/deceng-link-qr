"use client";

import { ArrowUpRight, Check, Download, PartyPopper, Undo2 } from "lucide-react";
import { useDeferredValue, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Area } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { formatPhone } from "@/lib/phone";
import { fileName, save } from "@/lib/save";
import { blanksIn, chatLink, fill, nameColumn, peopleIn, report, type OpenIn, type Person } from "@/lib/whatsapp/contacts";
import { cn } from "@/lib/utils";
import { useUi } from "@/stores/ui";
import { Bubble } from "./bubble";
import type { Kept } from "./whatsapp-tool";

type Filter = "all" | "waiting" | "sent" | "problem";
const PAGE = 60;

export function Queue({ kept, onChange, onClose }: { kept: Kept; onChange: (change: Partial<Kept>) => void; onClose: () => void }) {
  const { table, phone, template, sent, openIn, sample } = kept;
  const [filter, setFilter] = useState<Filter>("all");
  const [shown, setShown] = useState(PAGE);
  const [chosen, setChosen] = useState<number | null>(null);
  const editor = useRef<HTMLTextAreaElement>(null);
  const say = useUi((state) => state.say);

  const written = useDeferredValue(template);
  const people = useMemo(() => peopleIn(table, phone, written), [table, phone, written]);
  const done = useMemo(() => new Set(sent), [sent]);
  const names = nameColumn(table, phone);
  const called = (person: Person) => table.rows[person.id]?.[names]?.trim() || (person.phone ? formatPhone(person.phone) : `Row ${person.id + 1}`);

  const reachable = people.filter(({ problem }) => problem === null);
  const waiting = reachable.filter(({ id }) => !done.has(id));
  const problems = people.filter(({ problem }) => problem !== null);
  const next = waiting.find(({ id }) => id === chosen) ?? waiting[0];
  const sentCount = reachable.length - waiting.length;
  const unknown = blanksIn(written).filter((name) => !table.columns.some((column) => column.toLowerCase() === name.toLowerCase()));
  const incomplete = waiting.filter(({ missing }) => missing.length > 0).length;
  const message = next ? fill(written, table.columns, table.rows[next.id] ?? []) : "";
  const blocked = !written.trim() || unknown.length > 0;

  const list = { all: people, waiting, sent: reachable.filter(({ id }) => done.has(id)), problem: problems }[filter];

  function insert(column: string) {
    const element = editor.current;
    const blank = `{{${column}}}`;
    const [start, end] = element ? [element.selectionStart, element.selectionEnd] : [template.length, template.length];
    onChange({ template: template.slice(0, start) + blank + template.slice(end) });
    requestAnimationFrame(() => {
      element?.focus();
      element?.setSelectionRange(start + blank.length, start + blank.length);
    });
  }
  function mark(id: number, isSent: boolean) {
    onChange({ sent: isSent ? [...sent.filter((one) => one !== id), id] : sent.filter((one) => one !== id) });
    setChosen(null);
  }
  function open(person: Person) {
    if (sample) say("Practice list: no chat was opened");
    mark(person.id, true);
  }
  function download() {
    const problem = { number: "no valid number", twice: "same number twice" };
    save(new Blob([report(table, (id) => { const reason = people[id]?.problem; return reason ? problem[reason] : done.has(id) ? "sent" : "waiting"; })], { type: "text/csv;charset=utf-8" }), `${fileName(kept.name.replace(/\.\w+$/, ""))}-status.csv`);
    say("List saved");
  }

  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_400px] xl:grid-cols-[minmax(0,1fr)_430px]">
      <section aria-label="Next message" className="bento bento-thick sticky top-[72px] z-20 rounded-3xl p-4 sm:p-6 lg:top-[88px] lg:order-2 lg:rounded-[28px]">
        <div className="flex items-baseline justify-between gap-3">
          <p role="status" className="text-[15px] font-bold tabular-nums">{sentCount} / {reachable.length} sent</p>
          <p className="text-[13px] text-muted tabular-nums">{problems.length > 0 ? `${problems.length} can't be reached` : null}</p>
        </div>
        <div role="progressbar" aria-label="Messages sent" aria-valuemin={0} aria-valuemax={reachable.length} aria-valuenow={sentCount} className="mt-2.5 h-2 overflow-hidden rounded-full bg-well">
          <div className="h-full origin-left rounded-full bg-emerald transition-transform duration-300 ease-out" style={{ transform: `scaleX(${reachable.length ? sentCount / reachable.length : 0})` }} />
        </div>
        {next ? (
          <>
            <div className="mt-4 hidden max-h-[340px] overflow-y-auto overscroll-contain lg:mt-6 lg:block">{message.trim() ? <Bubble text={message} /> : <p className="text-sm text-muted">Write a message first.</p>}</div>
            <div className="mt-3.5 min-w-0 lg:mt-6">
              <p className="truncate text-[19px] font-extrabold tracking-[-0.035em] lg:text-[22px]">{called(next)}</p>
              <p className="truncate text-[13px] text-muted tabular-nums">{next.phone ? formatPhone(next.phone) : ""}{next.missing.length > 0 ? <span className="font-semibold text-rose-ink"> Empty: {next.missing.join(", ")}</span> : null}</p>
            </div>
            {blocked || sample || !next.phone ? (
              <Button variant="emerald" size="lg" className="mt-3 h-14 w-full text-base" disabled={blocked} onClick={() => open(next)}>Open the chat<ArrowUpRight strokeWidth={2.25} /></Button>
            ) : (
              // The browser follows the link after this click has been handled. Marking the person at once would swap the address
              // for that of the next person first, and the wrong chat would open.
              <Button asChild variant="emerald" size="lg" className="mt-3 h-14 w-full text-base"><a href={chatLink(next.phone, message, openIn)} {...(openIn === "web" ? { target: "_blank", rel: "noopener noreferrer" } : {})} onClick={() => setTimeout(() => open(next))}>Open the chat<ArrowUpRight strokeWidth={2.25} /></a></Button>
            )}
            <p className="mt-2.5 text-[12.5px] leading-snug text-faint">{sample ? "This is a practice list. The people are invented, so no chat opens." : "Counts as sent when the chat opens. Undo it in the list if you didn't send."}</p>
          </>
        ) : (
          <div className="mt-6 text-center">
            <PartyPopper className="mx-auto size-9 text-emerald-ink" strokeWidth={1.5} aria-hidden="true" />
            <p className="mt-3 text-lg font-bold tracking-[-0.03em]">{reachable.length > 0 ? "Everybody has had their message" : "Nobody on this list can be reached"}</p>
            <p className="mt-1 text-sm text-muted">{reachable.length > 0 ? "Save the list to keep a record of it." : "Check which column holds the phone numbers."}</p>
          </div>
        )}
      </section>

      <div className="space-y-4 lg:order-1">
        <section aria-labelledby="message" className="bento rounded-[28px] p-5 sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0"><h2 id="message" className="text-xl font-bold tracking-[-0.03em]">Message</h2><p className="truncate text-[13px] text-muted">{kept.name}, {people.length.toLocaleString("en-US")} {people.length === 1 ? "person" : "people"}</p></div>
            <button type="button" onClick={onClose} className="h-9 shrink-0 rounded-lg px-2 text-[13.5px] font-semibold text-muted underline decoration-line-strong underline-offset-4 hover:text-ink">Use another list</button>
          </div>
          <div className="mt-5"><Area ref={editor} label="What everybody gets" rows={5} maxLength={4000} value={template} onChange={(event) => onChange({ template: event.target.value })} className="min-h-[136px]" /></div>
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-[13px] text-muted">Put in</span>
            {table.columns.map((column) => <button key={column} type="button" onClick={() => insert(column)} className="h-9 max-w-[200px] truncate rounded-xl bg-emerald/15 px-3 font-mono text-[13px] font-semibold text-emerald-ink transition-colors hover:bg-emerald/25">{column}</button>)}
          </div>
          {unknown.length > 0 ? <p role="alert" className="mt-4 text-sm leading-relaxed font-medium text-rose-ink">No column is called {unknown.map((name) => `“${name}”`).join(" or ")}. Choose one of the names above.</p> : null}
          {incomplete > 0 && unknown.length === 0 ? <p className="mt-4 text-sm leading-relaxed text-muted"><span className="font-semibold text-ink">{incomplete} {incomplete === 1 ? "person has" : "people have"} an empty cell</span> where the message needs a word. They are marked in the list.</p> : null}
          <div className="mt-6 grid grid-cols-1 gap-5 border-t pt-6 sm:grid-cols-2">
            <label className="block"><span className="mb-2 block text-[13px] font-medium text-muted">Phone numbers are in</span>
              <select value={phone} onChange={(event) => onChange({ phone: Number(event.target.value) })} className="h-12 w-full rounded-[14px] border border-line-strong bg-canvas px-3.5 text-base text-ink sm:text-[14.5px]">{phone < 0 ? <option value={-1}>Choose a column</option> : null}{table.columns.map((column, index) => <option key={column} value={index}>{column}</option>)}</select>
            </label>
            <Segmented<OpenIn> label="Open chats in" value={openIn} onChange={(value) => onChange({ openIn: value })} options={[{ value: "web", label: "Any WhatsApp" }, { value: "app", label: "Desktop app" }]} />
          </div>
        </section>

        <section aria-labelledby="people" className="bento rounded-[28px] p-5 sm:p-7">
          <div className="flex items-center justify-between gap-4"><h2 id="people" className="text-xl font-bold tracking-[-0.03em]">People</h2><Button size="sm" onClick={download}><Download />Save list</Button></div>
          <div className="mt-4"><Segmented<Filter> label="Show" value={filter} onChange={(value) => { setFilter(value); setShown(PAGE); }} options={[{ value: "all", label: "All" }, { value: "waiting", label: `Waiting ${waiting.length}`, name: "Waiting" }, { value: "sent", label: `Sent ${sentCount}`, name: "Sent" }, { value: "problem", label: `Issues ${problems.length}`, name: "Issues" }]} /></div>
          {list.length === 0 ? <p className="py-10 text-center text-sm text-muted">Nobody here.</p> : (
            <ul className="mt-3 divide-y">
              {list.slice(0, shown).map((person) => {
                const isSent = done.has(person.id) && !person.problem;
                return (
                  <li key={person.id} className="flex min-h-[60px] items-center gap-3 py-2">
                    <span aria-hidden="true" className={cn("grid size-8 shrink-0 place-items-center rounded-full text-[12px] font-bold tabular-nums", isSent ? "bg-emerald text-[#03150e]" : person.id === next?.id ? "bg-ink text-canvas" : "bg-well text-muted")}>{isSent ? <Check className="size-4" strokeWidth={3} /> : person.id + 1}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14.5px] font-semibold">{called(person)}</p>
                      <p className={cn("truncate text-[13px] tabular-nums", person.problem || person.missing.length ? "text-rose-ink" : "text-muted")}>{person.problem === "number" ? `No valid number: ${table.rows[person.id]?.[phone] || "empty"}` : person.problem === "twice" ? "Same number as somebody above" : person.missing.length ? `Empty: ${person.missing.join(", ")}` : person.phone ? formatPhone(person.phone) : null}</p>
                    </div>
                    {person.problem ? null : isSent ? <Button size="sm" variant="ghost" onClick={() => mark(person.id, false)} aria-label={`Not sent to ${called(person)}`}><Undo2 />Undo</Button> : person.id === next?.id ? <span className="px-3 text-[13px] font-semibold text-emerald-ink">Next</span> : <Button size="sm" variant="ghost" onClick={() => setChosen(person.id)} aria-label={`Write to ${called(person)} next`}>Pick</Button>}
                  </li>
                );
              })}
            </ul>
          )}
          {list.length > shown ? <Button className="mt-4 w-full" onClick={() => setShown(shown + PAGE)}>Show more</Button> : null}
        </section>
      </div>
    </div>
  );
}
