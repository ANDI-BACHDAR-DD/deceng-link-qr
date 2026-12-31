import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

export type Person = { id: string; email: string };
export const andi: Person = { id: "00000000-0000-4000-8000-000000000001", email: "andi@example.com" };
export const siti: Person = { id: "00000000-0000-4000-8000-000000000002", email: "siti@example.com" };

/** A real Postgres with the parts of a Supabase project that the migrations rely on, open default grants on public included. */
export async function startDatabase(): Promise<PGlite> {
  const db = new PGlite();
  await db.exec(`
    create role anon nologin; create role authenticated nologin;
    create schema auth; grant usage on schema auth, public to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant all on functions to anon, authenticated;
    create table auth.users (id uuid primary key, email text);
    create function auth.jwt() returns jsonb language sql stable as $$ select nullif(current_setting('request.jwt.claims', true), '')::jsonb $$;
    create function auth.uid() returns uuid language sql stable as $$ select (auth.jwt() ->> 'sub')::uuid $$;
    insert into auth.users values ('${andi.id}', '${andi.email}'), ('${siti.id}', '${siti.email}');
  `);
  const folder = new URL("../supabase/migrations/", import.meta.url);
  for (const file of readdirSync(folder).sort()) await db.exec(readFileSync(new URL(file, folder), "utf8"));
  return db;
}

/** Runs a statement the way the Data API does: with the role and the token of whoever asks. Nobody means a guest. */
export function asker(db: PGlite) {
  return async <T = Record<string, unknown>>(who: Person | null, sql: string, params: unknown[] = []): Promise<T[]> =>
    db.transaction(async (tx) => {
      await tx.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify(who ? { sub: who.id, email: who.email } : {})]);
      await tx.exec(`set local role ${who ? "authenticated" : "anon"}`);
      return (await tx.query<T>(sql, params)).rows;
    });
}
