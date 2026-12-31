"use client";

import { useCallback, useEffect, useState } from "react";
import { keep, recall } from "@/lib/keep";
import { readQris, type Qris } from "@/lib/qris/qris";
import { useDraft } from "@/stores/draft";
import { Cashier } from "./cashier";
import { ImportQris } from "./import-qris";

const KEY = "deceng-link-qris";

/** A shop adds its QRIS once. From then on the page opens on the keypad. */
export function QrisTool() {
  const [qris, setQris] = useState<Qris | null | undefined>(undefined);
  const use = useCallback((next: Qris) => {
    keep(KEY, next.payload);
    setQris(next);
  }, []);
  useEffect(() => {
    const pasted = readQris(useDraft.getState().take());
    if (pasted.ok) return use(pasted.qris);
    const kept = readQris(recall(KEY) ?? "");
    setQris(kept.ok ? kept.qris : null);
  }, [use]);

  if (qris === undefined) return <div className="min-h-[60dvh]" />;
  if (!qris) return <ImportQris onRead={use} />;
  return <Cashier key={qris.payload} qris={qris} onForget={() => { keep(KEY, null); setQris(null); }} />;
}
