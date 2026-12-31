"use client";

import { create } from "zustand";

/** Chrome, Edge and Samsung Internet hand this over when the app can be installed. */
export interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface UiState {
  commandOpen: boolean;
  setCommandOpen: (open: boolean) => void;
  installPrompt: InstallPromptEvent | null;
  setInstallPrompt: (event: InstallPromptEvent | null) => void;
  /** One short line at the bottom of the screen, such as "Link copied". */
  toast: { id: number; text: string } | null;
  say: (text: string) => void;
  hush: () => void;
}

export const useUi = create<UiState>((set) => ({
  commandOpen: false,
  setCommandOpen: (commandOpen) => set({ commandOpen }),
  installPrompt: null,
  setInstallPrompt: (installPrompt) => set({ installPrompt }),
  toast: null,
  say: (text) => set((state) => ({ toast: { id: (state.toast?.id ?? 0) + 1, text } })),
  hush: () => set({ toast: null }),
}));
