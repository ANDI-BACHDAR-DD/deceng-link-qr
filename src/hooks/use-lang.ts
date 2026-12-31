"use client";

import { useEffect, useState } from "react";
import { keep, recall } from "@/lib/keep";
import type { Lang } from "@/lib/words";

const KEY = "deceng-link-lang";

/** The language of the customers. Indonesian until somebody says otherwise. */
export function useLang(): [Lang, (lang: Lang) => void] {
  const [lang, setLang] = useState<Lang>("id");
  useEffect(() => {
    if (recall(KEY) === "en") setLang("en");
  }, []);
  return [lang, (next) => { setLang(next); keep(KEY, next); }];
}
export const LANGS = [{ value: "id", label: "Indonesia" }, { value: "en", label: "English" }] as const;
