"use client";

import { create } from "zustand";
import type { ShortLink } from "@/lib/database.types";
import { cloud } from "@/lib/supabase";
import { useAccount } from "./account";

interface LinksState {
  links: ShortLink[] | null;
  failed: boolean;
  load: () => Promise<void>;
  add: (link: Pick<ShortLink, "slug" | "destination_url" | "title">) => Promise<ShortLink>;
  update: (id: string, change: Partial<Pick<ShortLink, "destination_url" | "title" | "is_active">>) => Promise<void>;
  remove: (id: string) => Promise<void>;
}

/** The codes are those of Postgres. The texts say what to do about it. */
export function explainLink(code: string | undefined): string {
  if (code === "23505") return "This name is taken. Choose another one.";
  if (code === "23514") return "This name or address can't be used. Check both.";
  if (code === "53400") return "You have reached 500 links. Delete some that you no longer need.";
  return "It wasn't saved. Check your connection and try again.";
}

export const useLinks = create<LinksState>((set, get) => ({
  links: null,
  failed: false,
  async load() {
    set({ failed: false });
    try {
      const { data, error } = await (await cloud()).from("deceng_link_links").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      set({ links: data });
    } catch {
      set({ failed: true });
    }
  },
  async add(link) {
    const { data, error } = await (await cloud()).from("deceng_link_links").insert(link).select("*").single();
    if (error) throw new Error(explainLink(error.code));
    set({ links: [data, ...(get().links ?? [])] });
    void useAccount.getState().refresh();
    return data;
  },
  async update(id, change) {
    const { error } = await (await cloud()).from("deceng_link_links").update(change).eq("id", id);
    if (error) throw new Error(explainLink(error.code));
    set({ links: (get().links ?? []).map((link) => (link.id === id ? { ...link, ...change } : link)) });
  },
  async remove(id) {
    const { error } = await (await cloud()).from("deceng_link_links").delete().eq("id", id);
    if (error) throw new Error(explainLink(error.code));
    set({ links: (get().links ?? []).filter((link) => link.id !== id) });
    void useAccount.getState().refresh();
  },
}));

// Somebody else may sign in on this device next.
useAccount.subscribe((state, before) => {
  if (state.status === "guest" && before.status !== "guest") useLinks.setState({ links: null, failed: false });
});
