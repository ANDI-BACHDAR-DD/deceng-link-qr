import { getTableConfig, type PgTable } from "drizzle-orm/pg-core";
import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import * as schema from "@/db/schema";
import { startDatabase } from "./supabase";

const TABLES: Record<string, PgTable> = {
  profiles: schema.profiles,
  short_links: schema.shortLinks,
  link_clicks: schema.linkClicks,
  bio_profiles: schema.bioProfiles,
  secret_notes: schema.secretNotes,
};
let db: PGlite;
beforeAll(async () => {
  db = await startDatabase();
});

describe("the Drizzle schema matches the migrations", () => {
  it("in its tables", async () => {
    const { rows } = await db.query<{ tablename: string }>("select tablename from pg_tables where schemaname = 'deceng_link'");
    expect(rows.map((row) => row.tablename).sort()).toEqual(Object.keys(TABLES).sort());
  });
  it.each(Object.keys(TABLES))("in the columns of %s", async (name) => {
    const { rows } = await db.query("select column_name as name, data_type as type, is_nullable = 'NO' as required from information_schema.columns where table_schema = 'deceng_link' and table_name = $1 order by ordinal_position", [name]);
    const table = TABLES[name];
    if (!table) throw new Error(name);
    expect(getTableConfig(table).columns.map((column) => ({ name: column.name, type: column.getSQLType(), required: column.notNull }))).toEqual(rows);
  });
  it("and every table is locked by row-level security", async () => {
    const { rows } = await db.query("select relname from pg_class where relnamespace = 'deceng_link'::regnamespace and relkind = 'r' and not relrowsecurity");
    expect(rows).toEqual([]);
  });
});
