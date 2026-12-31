import type { Database } from "./database.types";

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
export const databaseConfigured = URL_ !== "" && KEY !== "";

type Functions = Database["public"]["Functions"];
export class DatabaseProblem extends Error {
  constructor(readonly kind: "offline" | "refused", readonly code: string | null = null) {
    super(kind === "offline" ? "The database can't be reached." : "The database refused the request.");
  }
}

/** Calls one of the functions that visitors may use. Works on the server and in the browser, without the Supabase client. */
export async function call<Name extends keyof Functions>(name: Name, args: Functions[Name]["Args"]): Promise<Functions[Name]["Returns"]> {
  let response: Response;
  try {
    response = await fetch(`${URL_}/rest/v1/rpc/${name}`, {
      method: "POST",
      headers: { apikey: KEY, "Content-Type": "application/json" },
      body: JSON.stringify(args),
      cache: "no-store",
      signal: AbortSignal.timeout(12_000),
    });
  } catch {
    throw new DatabaseProblem("offline");
  }
  if (!response.ok) {
    const answer = (await response.json().catch(() => null)) as { code?: string } | null;
    throw new DatabaseProblem(response.status >= 500 ? "offline" : "refused", answer?.code ?? null);
  }
  return (await response.json()) as Functions[Name]["Returns"];
}
