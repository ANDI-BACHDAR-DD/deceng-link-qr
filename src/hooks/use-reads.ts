"use client";

import { useEffect, useState } from "react";
import { QUIET, toCanvas } from "@/lib/qr/draw";
import type { Look } from "@/lib/qr/look";
import type { Matrix } from "@/lib/qr/matrix";
import { readsBack } from "@/lib/qr/scan";

export type Verdict = "checking" | "reads" | "fails";

/** Scans the finished code, colours, shapes and logo included, before anybody prints it. */
export function useReads(matrix: Matrix | null, payload: string | null, look: Look): Verdict {
  const [verdict, setVerdict] = useState<Verdict>("checking");
  useEffect(() => {
    setVerdict("checking");
    if (!matrix || !payload) return;
    let current = true;
    const timer = setTimeout(() => {
      readsBack((pixels) => toCanvas(matrix, look, pixels), payload, matrix.size + QUIET * 2)
        .then((reads) => current && setVerdict(reads ? "reads" : "fails"))
        .catch(() => current && setVerdict("fails"));
    }, 320);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [matrix, payload, look]);
  return verdict;
}
