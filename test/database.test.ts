import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { andi, asker, siti, startDatabase } from "./supabase";

let db: PGlite;
let as: ReturnType<typeof asker>;
const CIPHER = "q83vEjRWeJASNFZ4kBI0VniQEjRWeJASNFZ4kA==";
const IV = "AAECAwQFBgcICQoL";

beforeAll(async () => {
  db = await startDatabase();
  as = asker(db);
  for (const person of [andi, siti]) await as(person, "insert into deceng_link_profiles (id, email) values ($1, $2)", [person.id, person.email]);
});

describe("profiles", () => {
  it("can be made twice without harm, as the app does on every sign-in", async () => {
    await as(andi, "insert into deceng_link_profiles (id, email) values ($1, $2) on conflict (id) do nothing", [andi.id, andi.email]);
    expect(await as(andi, "select email from deceng_link_profiles")).toEqual([{ email: andi.email }]);
  });
  it("cannot be made for somebody else, or under another address", async () => {
    const insert = "insert into deceng_link_profiles (id, email) values ($1, $2)";
    await expect(as(andi, insert, ["00000000-0000-4000-8000-000000000009", andi.email])).rejects.toThrow(/row-level security/);
    await expect(as({ id: andi.id, email: "x@example.com" }, insert, [andi.id, siti.email])).rejects.toThrow(/row-level security/);
  });
  it("let people change their name, not their address", async () => {
    await as(andi, "update deceng_link_profiles set full_name = 'Andi'");
    expect(await as(siti, "select full_name from deceng_link_profiles")).toEqual([{ full_name: null }]);
    await expect(as(andi, "update deceng_link_profiles set email = 'x'")).rejects.toThrow(/permission denied/);
  });
});

describe("short links", () => {
  const insert = "insert into deceng_link_links (slug, destination_url) values ($1, $2)";
  const open = "select deceng_link_resolve($1, $2, $3) as url";
  it("belong to their owner", async () => {
    await as(andi, insert, ["promo-lebaran", "https://example.com/promo?utm_source=ig"]);
    expect(await as(andi, "select owner_id, is_active, click_count from deceng_link_links")).toEqual([{ owner_id: andi.id, is_active: true, click_count: 0 }]);
    expect(await as(siti, "select * from deceng_link_links")).toEqual([]);
    expect(await as(siti, "update deceng_link_links set destination_url = 'https://evil.example' returning id")).toEqual([]);
    expect(await as(siti, "delete from deceng_link_links returning id")).toEqual([]);
    await expect(as(siti, insert, ["promo-lebaran", "https://evil.example"])).rejects.toThrow(/unique/);
  });
  it.each(["javascript:alert(1)", "data:text/html,x", "file:///etc/passwd", "https://", "https://a b", "//example.com"])("never lead to %s", async (url) => {
    await expect(as(andi, insert, ["bad-link", url])).rejects.toThrow(/check constraint/);
  });
  it.each(["a", "Promo", "-promo", "promo-", "a/b", "promo lebaran", "x".repeat(49)])("refuse the name %s", async (slug) => {
    await expect(as(andi, insert, [slug, "https://example.com"])).rejects.toThrow(/check constraint/);
  });
  it("don't let an owner write the number of clicks", async () => {
    await expect(as(andi, "update deceng_link_links set click_count = 999")).rejects.toThrow(/permission denied/);
    await expect(as(andi, "insert into deceng_link_links (slug, destination_url, click_count) values ('fake', 'https://example.com', 9)")).rejects.toThrow(/permission denied/);
    await expect(as(andi, "insert into deceng_link_clicks (link_id) select id from deceng_link_links")).rejects.toThrow(/permission denied/);
  });
  it("send a visitor on and count the visit", async () => {
    expect(await as(null, open, ["Promo-Lebaran", "mobile", "L.Instagram.com"])).toEqual([{ url: "https://example.com/promo?utm_source=ig" }]);
    await as(null, open, ["promo-lebaran", "toaster", "<script>"]);
    expect(await as(andi, "select device_type, referrer from deceng_link_clicks order by device_type")).toEqual([{ device_type: "mobile", referrer: "l.instagram.com" }, { device_type: "unknown", referrer: null }]);
    expect(await as(siti, "select * from deceng_link_clicks")).toEqual([]);
    expect(await as(andi, "select links, clicks from deceng_link_totals")).toEqual([{ links: 1, clicks: 2 }]);
  });
  it("don't count the preview that a chat app draws", async () => {
    expect(await as(null, open, ["promo-lebaran", "bot", null])).toEqual([{ url: "https://example.com/promo?utm_source=ig" }]);
    expect(await as(andi, "select clicks from deceng_link_totals")).toEqual([{ clicks: 2 }]);
  });
  it("lead nowhere while paused, or when nobody made them", async () => {
    await as(andi, "update deceng_link_links set is_active = false");
    expect(await as(null, open, ["promo-lebaran", "mobile", null])).toEqual([{ url: null }]);
    expect(await as(null, open, ["nothing-here", "mobile", null])).toEqual([{ url: null }]);
    expect(await as(andi, "select clicks from deceng_link_totals")).toEqual([{ clicks: 2 }]);
  });
  it("count visits by day, device, site and country, for the owner alone", async () => {
    await as(andi, insert, ["bazar", "https://example.com/bazar"]);
    const [link] = await as<{ id: string }>(andi, "select id from deceng_link_links where slug = 'bazar'");
    const visit = "select deceng_link_resolve('bazar', $1, $2, $3)";
    for (const visitor of [["mobile", "l.instagram.com", "ID"], ["mobile", null, "ID"], ["desktop", "l.instagram.com", "CH"], ["tablet", null, "id; drop"]]) await as(null, visit, visitor);
    await db.query("update deceng_link.link_clicks set clicked_at = now() - interval '20 days' where country = 'CH'");
    type Stats = { stats: { total: number; days: { day: string; visits: number }[]; devices: unknown; referrers: unknown; countries: unknown } };
    const read = async (who: typeof andi, days: number, zone = "Asia/Jakarta") => (await as<Stats>(who, "select deceng_link_stats($1, $2, $3) as stats", [link?.id, days, zone]))[0]?.stats;
    const week = await read(andi, 7);
    expect(week?.days).toHaveLength(7);
    expect(week?.days.at(-1)?.visits).toBe(3);
    expect(week).toMatchObject({ total: 3, devices: [{ name: "mobile", visits: 2 }, { name: "tablet", visits: 1 }], countries: [{ name: "ID", visits: 2 }, { name: null, visits: 1 }] });
    const month = await read(andi, 30);
    expect(month?.total).toBe(4);
    expect(month?.days.reduce((sum, { visits }) => sum + visits, 0)).toBe(4);
    expect(month?.referrers).toEqual([{ name: "l.instagram.com", visits: 2 }, { name: null, visits: 2 }]);
    expect((await read(siti, 30))?.total).toBe(0);
    await expect(read(andi, 5)).rejects.toThrow(/Unknown period/);
    await expect(read(andi, 7, "Mars/Olympus")).rejects.toThrow(/time zone/);
    await expect(as(null, "select deceng_link_stats($1)", [link?.id])).rejects.toThrow(/permission denied/);
  });
  it("end at 500 for one account", async () => {
    await as(siti, "insert into deceng_link_links (slug, destination_url) select 'siti-' || n, 'https://example.com' from generate_series(1, 500) as n");
    await expect(as(siti, insert, ["siti-lagi", "https://example.com"])).rejects.toThrow(/500 links/);
    await as(siti, "delete from deceng_link_links");
  });
  it("take their clicks along when they are deleted", async () => {
    await as(andi, "delete from deceng_link_links");
    expect((await db.query("select * from deceng_link.link_clicks")).rows).toEqual([]);
  });
});

describe("bio pages", () => {
  const insert = "insert into deceng_link_bio (username, display_name, links_json, vcard_json) values ($1, $2, $3, $4)";
  const good = JSON.stringify([{ id: "1", label: "Toko", url: "https://example.com", icon: "store", highlight: true }]);
  it("are found by their exact name, without the account behind them", async () => {
    await as(andi, insert, ["andi_kopi", "Andi Kopi", good, '{"phone":"6281234567890"}']);
    const [page] = await as(null, "select * from deceng_link_public_bio('Andi_Kopi')");
    expect(page).toMatchObject({ username: "andi_kopi", theme_accent: "indigo", vcard_json: { phone: "6281234567890" } });
    expect(Object.keys(page ?? {})).not.toContain("owner_id");
    expect(await as(null, "select * from deceng_link_public_bio('%')")).toEqual([]);
    expect(await as(andi, "select username from deceng_link_totals")).toEqual([{ username: "andi_kopi" }]);
  });
  it("are one to a person, and changed by that person alone", async () => {
    await expect(as(andi, insert, ["andi_dua", "Andi", "[]", "{}"])).rejects.toThrow(/unique/);
    expect(await as(siti, "update deceng_link_bio set display_name = 'x' returning id")).toEqual([]);
    expect(await as(siti, "select * from deceng_link_bio")).toEqual([]);
  });
  it.each(["admin", "deceng", "Siti", "si ti", "_siti", "ab"])("refuse the name %s", async (name) => {
    await expect(as(siti, insert, [name, "Siti", "[]", "{}"])).rejects.toThrow(/check constraint/);
  });
  it.each([
    ["a script", '[{"id":"1","label":"x","url":"javascript:alert(1)","icon":"","highlight":false}]'],
    ["a script with a space in front", '[{"id":"1","label":"x","url":" javascript:alert(1)","icon":"","highlight":false}]'],
    ["a field nobody knows", '[{"id":"1","label":"x","url":"https://a.b","icon":"","highlight":false,"html":"<b>"}]'],
    ["a link without an address", '[{"id":"1","label":"x","icon":"","highlight":false}]'],
    ["no list", "{}"],
    ["too many links", JSON.stringify(Array.from({ length: 25 }, (_, i) => ({ id: String(i), label: "x", url: "https://a.b", icon: "", highlight: false })))],
  ])("refuse links with %s", async (_, links) => {
    await expect(as(siti, insert, ["siti_batik", "Siti", links, "{}"])).rejects.toThrow(/check constraint/);
  });
  it.each(['{"website":"javascript:alert(1)"}', '{"ktp":"1"}', '{"phone":62}', "[]"])("refuse the contact card %s", async (card) => {
    await expect(as(siti, insert, ["siti_batik", "Siti", "[]", card])).rejects.toThrow(/check constraint/);
  });
  it("refuse a picture that could carry a script", async () => {
    await expect(as(andi, "update deceng_link_bio set avatar_url = 'data:image/svg+xml;base64,PHN2Zz4='")).rejects.toThrow(/check constraint/);
    await as(andi, "update deceng_link_bio set avatar_url = 'data:image/webp;base64,UklGRg=='");
  });
});

describe("secret notes", () => {
  const create = "select id from deceng_link_create_note($1, $2, $3, $4)";
  const open = "select * from deceng_link_open_note($1)";
  const make = async (burn: boolean, minutes: number) => (await as<{ id: string }>(null, create, [CIPHER, IV, burn, minutes]))[0]?.id ?? "";
  it("can be opened once, and are gone from the table after it", async () => {
    const id = await make(true, 60);
    expect(await as(null, open, [id])).toEqual([{ ciphertext_base64: CIPHER, iv_base64: IV, burned: true }]);
    expect(await as(null, open, [id])).toEqual([]);
    expect((await db.query("select 1 from deceng_link.secret_notes")).rows).toEqual([]);
  });
  it("stay until their time is up if the writer wants that", async () => {
    const id = await make(false, 15);
    expect(await as(null, open, [id])).toHaveLength(1);
    expect(await as(null, open, [id])).toHaveLength(1);
    await db.query("update deceng_link.secret_notes set created_at = now() - interval '20 minutes', expires_at = now() - interval '5 minutes'");
    expect(await as(null, open, [id])).toEqual([]);
    expect((await db.query("select 1 from deceng_link.secret_notes")).rows).toEqual([]);
  });
  it("have no column that could name a person or hold a key", async () => {
    const { rows } = await db.query<{ column_name: string }>("select column_name from information_schema.columns where table_schema = 'deceng_link' and table_name = 'secret_notes' order by ordinal_position");
    expect(rows.map((row) => row.column_name)).toEqual(["id", "ciphertext_base64", "iv_base64", "burn_after_read", "expires_at", "created_at"]);
  });
  it.each([
    ["plain text", "Password wifi: kopi123", IV, 60],
    ["a wrong starting value", CIPHER, "short", 60],
    ["more than the table should hold", "A".repeat(24_577), IV, 60],
    ["a lifetime of its own", CIPHER, IV, 525_600],
  ])("refuse %s", async (_, text, iv, minutes) => {
    await expect(as(null, create, [text, iv, true, minutes])).rejects.toThrow(/check constraint|Unknown lifetime/);
  });
  it("cannot be read or listed by going around the function", async () => {
    await make(true, 60);
    for (const who of [null, andi]) await expect(as(who, "select * from deceng_link.secret_notes")).rejects.toThrow(/permission denied/);
  });
});

describe("guests", () => {
  it.each(["profiles", "links", "clicks", "bio", "totals"])("cannot read %s", async (view) => {
    await expect(as(null, `select * from deceng_link_${view}`)).rejects.toThrow(/permission denied/);
  });
});
