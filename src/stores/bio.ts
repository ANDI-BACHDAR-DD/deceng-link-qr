"use client";

import { create } from "zustand";
import { EMPTY_BIO, tidy, type Bio } from "@/lib/bio/bio";
import type { BioProfile } from "@/lib/database.types";
import { keep, recall } from "@/lib/keep";
import { cloud } from "@/lib/supabase";
import { useAccount } from "./account";

const KEY = "deceng-link-bio";

interface BioState {
  /** What is in the editor. It is kept on this device, so nothing is lost before it is published. */
  bio: Bio;
  /** What visitors see. Undefined until it is known, null while there is no page. */
  online: BioProfile | null | undefined;
  /** The editor differs from what visitors see. */
  changed: boolean;
  failed: boolean;
  start: () => void;
  edit: (change: Partial<Bio>) => void;
  load: () => Promise<void>;
  publish: () => Promise<void>;
  discard: () => void;
  takeDown: () => Promise<void>;
}

export function explainBio(code: string | undefined, message = ""): string {
  if (code === "23505") return "This address is taken. Choose another one.";
  if (code === "23514") return message.includes("username") ? "This address is reserved. Choose another one." : "Something on the page can't be saved. Check your links and your photo.";
  return "The page wasn't published. Check your connection and try again. Nothing you wrote is lost.";
}
const strip = ({ username, display_name, bio, avatar_url, theme_accent, vcard_json, links_json }: Bio): Bio => ({ username, display_name, bio, avatar_url, theme_accent, vcard_json, links_json });

export const useBio = create<BioState>((set, get) => ({
  bio: EMPTY_BIO,
  online: undefined,
  changed: false,
  failed: false,
  start() {
    if (get().changed) return;
    try {
      const draft = JSON.parse(recall(KEY) ?? "null") as Bio | null;
      if (draft && typeof draft.username === "string" && Array.isArray(draft.links_json)) set({ bio: { ...EMPTY_BIO, ...draft }, changed: true });
    } catch {
      keep(KEY, null);
    }
  },
  edit(change) {
    const bio = { ...get().bio, ...change };
    keep(KEY, JSON.stringify(bio));
    set({ bio, changed: true });
  },
  async load() {
    set({ failed: false });
    try {
      const { data, error } = await (await cloud()).from("deceng_link_bio").select("*").maybeSingle();
      if (error) throw error;
      // A draft that was begun on this device is newer than the page, and stays in the editor.
      set((state) => ({ online: data, bio: data && !state.changed ? strip(data) : state.bio }));
    } catch {
      set({ failed: true });
    }
  },
  async publish() {
    const page = tidy(get().bio);
    const { online } = get();
    const table = (await cloud()).from("deceng_link_bio");
    const { data, error } = await (online ? table.update(page).eq("id", online.id) : table.insert(page)).select("*").single();
    if (error) throw new Error(explainBio(error.code, error.message));
    keep(KEY, null);
    set({ online: data, bio: strip(data), changed: false });
    void useAccount.getState().refresh();
  },
  discard() {
    const { online } = get();
    keep(KEY, null);
    set({ bio: online ? strip(online) : EMPTY_BIO, changed: false });
  },
  async takeDown() {
    const { online } = get();
    if (!online) return;
    const { error } = await (await cloud()).from("deceng_link_bio").delete().eq("id", online.id);
    if (error) throw new Error("The page is still online. Check your connection and try again.");
    // What was on it goes back into the editor, in case it was a mistake.
    const bio = strip(online);
    keep(KEY, JSON.stringify(bio));
    set({ online: null, bio, changed: true });
    void useAccount.getState().refresh();
  },
}));

// Somebody else may sign in on this device next.
useAccount.subscribe((state, before) => {
  if (state.status === "guest" && before.status === "signed-in") {
    keep(KEY, null);
    useBio.setState({ bio: EMPTY_BIO, online: undefined, changed: false, failed: false });
  }
});
