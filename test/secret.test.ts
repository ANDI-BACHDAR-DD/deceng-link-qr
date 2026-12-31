import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { isNoteId, keyFrom, MAX_BYTES, seal, secretLink, unseal } from "@/lib/secret/crypto";
import { asker, startDatabase } from "./supabase";

const flip = (text: string) => (text.startsWith("A") ? "B" : "A") + text.slice(1);

describe("AES-256-GCM", () => {
  it.each(["1234", "Kata sandi: tugu#2026 ☕\nbaris dua — 東京 😀", " ", "x".repeat(MAX_BYTES)])("brings a text back exactly", async (text) => {
    const { sealed, key } = await seal(text);
    expect(await unseal(sealed, key)).toBe(text);
  });
  it("uses a key of 256 bits and never the same one twice", async () => {
    const notes = await Promise.all(Array.from({ length: 50 }, () => seal("sama")));
    for (const { key, sealed } of notes) {
      expect(Buffer.from(key, "base64url")).toHaveLength(32);
      expect(Buffer.from(sealed.iv, "base64")).toHaveLength(12);
    }
    expect(new Set(notes.map(({ key }) => key)).size).toBe(50);
    expect(new Set(notes.map(({ sealed }) => sealed.iv)).size).toBe(50);
    expect(new Set(notes.map(({ sealed }) => sealed.ciphertext)).size).toBe(50);
  });
  it("can be opened by any other implementation, with the key alone", async () => {
    const { createDecipheriv } = await import("node:crypto");
    const { sealed, key } = await seal("Halo");
    const bytes = Buffer.from(sealed.ciphertext, "base64");
    const decipher = createDecipheriv("aes-256-gcm", Buffer.from(key, "base64url"), Buffer.from(sealed.iv, "base64")).setAuthTag(bytes.subarray(-16));
    const plain = Buffer.concat([decipher.update(bytes.subarray(0, -16)), decipher.final()]);
    expect(plain.subarray(4, 4 + plain.readUInt32BE(0)).toString()).toBe("Halo");
  });
  it("refuses a wrong key and a changed text", async () => {
    const { sealed, key } = await seal("rahasia");
    await expect(unseal(sealed, flip(key))).rejects.toThrow();
    await expect(unseal({ ...sealed, ciphertext: flip(sealed.ciphertext) }, key)).rejects.toThrow();
    await expect(unseal({ ...sealed, iv: flip(sealed.iv) }, key)).rejects.toThrow();
  });
  it("doesn't give away how long a password is", async () => {
    const lengths = await Promise.all(["1", "123456", "a much longer pass phrase with seven words"].map(async (text) => (await seal(text)).sealed.ciphertext.length));
    expect(new Set(lengths).size).toBe(1);
  });
  it("refuses more than the table can hold", () => expect(seal("x".repeat(MAX_BYTES + 1))).rejects.toThrow(RangeError));
});

describe("the link", () => {
  const id = "9b1c4e70-1111-4222-8333-444455556666";
  it("carries the key where browsers don't send it", async () => {
    const { key } = await seal("x");
    const link = new URL(secretLink("https://example.com", id, key));
    expect(link.pathname + link.search).toBe(`/secret/${id}`);
    expect(keyFrom(link.hash)).toBe(key);
  });
  it.each(["", "#", "#k=", "#k=short", `#k=${"a".repeat(42)}`, `#k=${"a".repeat(44)}`, `#k=${"a".repeat(42)}%`])("is recognised as damaged: %j", (hash) => expect(keyFrom(hash)).toBeNull());
  it("only takes real ids", () => {
    expect(isNoteId(id)).toBe(true);
    for (const bad of ["1", `${id}x`, "../account", id.toUpperCase()]) expect(isNoteId(bad)).toBe(false);
  });
});

describe("with the database", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await startDatabase();
  });
  it.each(["1234", "x".repeat(MAX_BYTES)])("a note goes in unreadable and comes out once", async (text) => {
    const as = asker(db);
    const { sealed, key } = await seal(text);
    const [made] = await as<{ id: string }>(null, "select id from deceng_link_create_note($1, $2, true, 15)", [sealed.ciphertext, sealed.iv]);
    expect(isNoteId(made?.id ?? "")).toBe(true);
    const stored = JSON.stringify((await db.query("select * from deceng_link.secret_notes")).rows);
    expect(stored).not.toContain(key);
    if (text.length < 20) expect(stored).not.toContain(text);
    const open = "select * from deceng_link_open_note($1)";
    const [note] = await as<{ ciphertext_base64: string; iv_base64: string }>(null, open, [made?.id]);
    expect(await unseal({ ciphertext: note?.ciphertext_base64 ?? "", iv: note?.iv_base64 ?? "" }, key)).toBe(text);
    expect(await as(null, open, [made?.id])).toEqual([]);
  });
});
