"use client";

import { create } from "zustand";

/** Carries what somebody pasted on the start page into the tool they chose for it. Kept in memory only. */
export const useDraft = create<{ text: string; set: (text: string) => void; take: () => string }>((set, get) => ({
  text: "",
  set: (text) => set({ text }),
  take() {
    const { text } = get();
    if (text) set({ text: "" });
    return text;
  },
}));
