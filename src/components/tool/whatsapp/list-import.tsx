"use client";

import { FileSpreadsheet, LoaderCircle } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { Table } from "@/lib/whatsapp/contacts";
import { ListProblem, readList } from "@/lib/whatsapp/read-file";
import { cn } from "@/lib/utils";

export function ListImport({ onList, onSample }: { onList: (table: Table, name: string) => void; onSample: () => void }) {
  const picker = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function open(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setProblem(null);
    try {
      onList(await readList(file), file.name);
    } catch (error) {
      setProblem(error instanceof ListProblem ? error.message : "This file can't be read. Save it again as .xlsx or .csv and try that.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <section aria-label="Your list" className="bento flex flex-col rounded-[28px] p-4 sm:p-6">
        <div onDragOver={(event) => { event.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(event) => { event.preventDefault(); setOver(false); void open(event.dataTransfer.files[0]); }} className={cn("grid min-h-[300px] flex-1 place-items-center rounded-[20px] border-[1.5px] border-dashed border-line-strong bg-well p-6 text-center transition-colors", over && "border-emerald bg-emerald/10")}>
          <div>
            {busy ? <LoaderCircle className="mx-auto size-11 animate-spin text-emerald-ink" strokeWidth={1.5} aria-hidden="true" /> : <FileSpreadsheet className="mx-auto size-11 text-emerald-ink" strokeWidth={1.5} aria-hidden="true" />}
            <p className="mt-4 text-xl font-bold tracking-[-0.03em]">{busy ? "Reading your list…" : over ? "Let go to read it" : "Add your list of people"}</p>
            <p className="mx-auto mt-1.5 max-w-[42ch] text-sm leading-relaxed text-muted">Excel or CSV, with one person in each row and headings such as nama, whatsapp and bib</p>
            <input ref={picker} type="file" accept=".xlsx,.xls,.xlsm,.ods,.csv,.tsv,.txt" className="sr-only" tabIndex={-1} aria-label="Spreadsheet with your list" onChange={(event) => { void open(event.target.files?.[0]); event.target.value = ""; }} />
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <Button variant="emerald" size="lg" disabled={busy} onClick={() => picker.current?.click()}>Choose a file</Button>
              <Button size="lg" disabled={busy} onClick={onSample}>Try a sample list</Button>
            </div>
          </div>
        </div>
        {problem ? <p role="alert" className="mt-4 rounded-2xl bg-rose/12 px-4 py-3 text-[14.5px] leading-relaxed font-medium text-rose-ink">{problem}</p> : null}
      </section>
      <section aria-label="Good to know" className="bento rounded-[28px] p-6 sm:p-7">
        <dl className="divide-y [&_dd]:mt-1 [&_dd]:text-[14.5px] [&_dd]:leading-relaxed [&_dd]:text-muted [&_div]:py-4.5 [&_div:first-child]:pt-0 [&_dt]:font-semibold">
          <div><dt>Your list stays on this device</dt><dd>Names and numbers are read in the browser and not uploaded. Your place in the list is kept for three days, so you can take a break.</dd></div>
          <div><dt>You press send each time</dt><dd>One tap opens the next chat with the message typed in. That is slower than a robot, and it keeps you in control.</dd></div>
          <div><dt>Write to people who expect it</dt><dd>WhatsApp blocks accounts that many people report, whoever presses the button. Participants and customers are fine, bought lists are not.</dd></div>
        </dl>
      </section>
    </div>
  );
}
