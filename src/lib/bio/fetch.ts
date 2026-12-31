import { cache } from "react";
import { call } from "@/lib/rpc";
import { isUsername, type Bio } from "./bio";

/** One page by its name, once for each request. Null when there is none. */
export const bioByName = cache(async (raw: string): Promise<Bio | null> => {
  const username = decodeURIComponent(raw).toLowerCase();
  if (!isUsername(username)) return null;
  const [bio] = await call("deceng_link_public_bio", { bio_username: username });
  return bio ?? null;
});
