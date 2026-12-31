"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Segmented } from "@/components/ui/segmented";
import { keep, recall } from "@/lib/keep";
import { normalizePhone } from "@/lib/phone";
import { FIRST_MESSAGE, nameColumn, phoneColumn, SAMPLE, type OpenIn, type Table } from "@/lib/whatsapp/contacts";
import { useDraft } from "@/stores/draft";
import { ListImport } from "./list-import";
import { OneNumber } from "./one-number";
import { Queue } from "./queue";

const KEY = "deceng-link-queue";
const THREE_DAYS = 3 * 24 * 60 * 60 * 1000;

/** The list and the place in it. Phones close pages in the background while WhatsApp is open, and nobody should be written to twice. */
export type Kept = { savedAt: number; name: string; table: Table; phone: number; template: string; sent: number[]; openIn: OpenIn; sample: boolean };

function remembered(): Kept | null {
  try {
    const kept = JSON.parse(recall(KEY) ?? "null") as Kept | null;
    if (!kept || !Array.isArray(kept.table?.rows) || !Array.isArray(kept.sent)) return null;
    if (Date.now() - kept.savedAt < THREE_DAYS) return kept;
  } catch {
    // Then it was written by an older version, and is of no use.
  }
  keep(KEY, null);
  return null;
}

type Mode = "one" | "list";
export function WhatsAppTool() {
  const [mode, setMode] = useState<Mode>("one");
  const [first, setFirst] = useState("");
  const [list, setList] = useState<Kept | null>(null);
  const [ready, setReady] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const draft = useDraft.getState().take();
    const kept = remembered();
    setList(kept);
    if (normalizePhone(draft)) setFirst(draft);
    else if (kept) setMode("list");
    setReady(true);
  }, []);

  const change = useCallback((next: Partial<Kept>) => setList((now) => {
    if (!now) return now;
    const kept = { ...now, ...next, savedAt: Date.now() };
    keep(KEY, JSON.stringify(kept));
    return kept;
  }), []);
  const start = useCallback((table: Table, name: string, sample = false) => {
    const phone = phoneColumn(table);
    const greeting = table.columns[nameColumn(table, phone)];
    const kept: Kept = { savedAt: Date.now(), name, table, phone, template: sample ? FIRST_MESSAGE : greeting ? `Halo {{${greeting}}}, ` : "Halo, ", sent: [], openIn: "web", sample };
    keep(KEY, JSON.stringify(kept));
    setList(kept);
  }, []);

  if (!ready) return <div className="min-h-[70dvh]" />;
  return (
    <div className="mt-6 lg:mt-8">
      <div className="mb-4 max-w-[420px]"><Segmented<Mode> label="Write to" value={mode} onChange={setMode} options={[{ value: "one", label: "One number" }, { value: "list", label: "A list of people" }]} /></div>
      {mode === "one" ? <OneNumber first={first} /> : list ? <Queue kept={list} onChange={change} onClose={() => { keep(KEY, null); setList(null); }} /> : <ListImport onList={start} onSample={() => start(SAMPLE, "Sample list", true)} />}
    </div>
  );
}
