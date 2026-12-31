import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { bioProblem, cleanUsername, contactFile, EMPTY_BIO, ICONS, isUsername, linkFrom, RESERVED, THEMES, tidy, type Bio } from "@/lib/bio/bio";
import { contrast } from "@/lib/qr/look";
import { andi, asker, startDatabase } from "./supabase";

const PIXEL = "data:image/jpeg;base64," + "QUJD".repeat(60);
const kopi: Bio = {
  username: "kopi_tugu",
  display_name: "Kopi Tugu Jogja",
  bio: "Kopi susu, dekat Tugu;\nbuka tiap hari",
  avatar_url: PIXEL,
  theme_accent: "amber",
  vcard_json: { phone: "0812-3456-7890", email: "halo@kopitugu.id", company: "PT Kopi, Tbk", website: "kopitugu.id" },
  links_json: [{ id: "a", label: " Menu ", url: "https://kopitugu.id/menu", icon: "book", highlight: true }],
};

describe("linkFrom", () => {
  it.each([
    ["0812-3456-7890", { url: "https://wa.me/6281234567890", label: "WhatsApp", icon: "chat" }],
    ["instagram.com/kopitugu", { url: "https://instagram.com/kopitugu", label: "Instagram", icon: "camera" }],
    ["https://www.tokopedia.com/kopi", { url: "https://www.tokopedia.com/kopi", label: "Shop", icon: "store" }],
    ["halo@kopitugu.id", { url: "mailto:halo@kopitugu.id", label: "Email", icon: "mail" }],
    ["-7.78, 110.36", { url: "https://www.google.com/maps/search/?api=1&query=-7.78,110.36", label: "Find us", icon: "map" }],
    ["https://maps.app.goo.gl/abc", { url: "https://maps.app.goo.gl/abc", label: "Find us", icon: "map" }],
    ["kopitugu.id/menu", { url: "https://kopitugu.id/menu", label: "kopitugu.id", icon: "link" }],
    ["fakeinstagram.com", { url: "https://fakeinstagram.com/", label: "fakeinstagram.com", icon: "link" }],
  ])("knows %s", (text, link) => expect(linkFrom(text)).toEqual(link));
  it.each(["javascript:alert(1)", "data:text/html,x", "menu kami", ""])("refuses %j", (text) => expect(linkFrom(text)).toBeNull());
});

describe("addresses", () => {
  it.each([["Kopi Tugu", "kopi_tugu"], ["@andi.bachdar", "andi_bachdar"], ["_x", "x"], ["Café", "cafe"]])("%s becomes %s", (typed, name) => expect(cleanUsername(typed)).toBe(name));
  it("need three letters", () => expect([isUsername("ab"), isUsername("abc"), isUsername("ab_")]).toEqual([false, true, false]));
});

describe("before publishing", () => {
  it("says what is missing, one thing at a time", () => {
    expect(bioProblem(EMPTY_BIO)).toMatch(/name/);
    expect(bioProblem({ ...kopi, username: "a" })).toMatch(/address/);
    expect(bioProblem({ ...kopi, vcard_json: { phone: "0812" } })).toMatch(/phone/);
    expect(bioProblem({ ...kopi, links_json: [{ id: "a", label: " ", url: "https://a.b", icon: "link", highlight: false }] })).toMatch(/no name/);
    expect(bioProblem(kopi)).toBeNull();
  });
  it("every colour can be read", () => {
    for (const { deep, soft, page } of Object.values(THEMES)) {
      expect(contrast(deep, "#ffffff")).toBeGreaterThan(4.5);
      expect(contrast(deep, soft)).toBeGreaterThan(4.5);
      expect(contrast(deep, page)).toBeGreaterThan(4.5);
      expect(contrast("#454c60", page)).toBeGreaterThan(4.5);
    }
  });
});

describe("the contact file", () => {
  const file = contactFile(tidy(kopi), "https://example.com/@kopi_tugu");
  it("unfolds to a valid vCard", () => {
    for (const line of file.split("\r\n")) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    expect(file.replace(/\r\n /g, "").trimEnd().split("\r\n")).toEqual([
      "BEGIN:VCARD", "VERSION:3.0", "N:Jogja;Kopi Tugu;;;", "FN:Kopi Tugu Jogja", "ORG:PT Kopi\\, Tbk", "TEL;TYPE=CELL:+6281234567890", "EMAIL:halo@kopitugu.id",
      "URL:https://kopitugu.id/", "URL:https://example.com/@kopi_tugu", "NOTE:Kopi susu\\, dekat Tugu\\;\\nbuka tiap hari", `PHOTO;ENCODING=b;TYPE=JPEG:${PIXEL.split(",")[1]}`, "END:VCARD",
    ]);
  });
  it("never breaks a letter in two", () => {
    const long = contactFile({ ...tidy(kopi), bio: "😀é東".repeat(60) }, "https://example.com");
    expect(long).not.toContain("\uFFFD");
    expect(long.replace(/\r\n /g, "")).toContain("😀é東".repeat(60));
  });
});

describe("with the database", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await startDatabase();
  });
  it("refuses the same names as the form", async () => {
    for (const name of RESERVED) await expect(asker(db)(andi, "insert into deceng_link_bio (username, display_name) values ($1, 'x')", [name])).rejects.toThrow(/check constraint/);
    expect(bioProblem({ ...kopi, username: "admin" })).toMatch(/reserved/);
  });
  it("a tidy page passes every check, with each colour and icon", async () => {
    const as = asker(db);
    await as(andi, "insert into deceng_link_profiles (id, email) values ($1, $2)", [andi.id, andi.email]);
    const page = tidy(kopi);
    const links = ICONS.map((icon, index) => ({ id: String(index), label: icon, url: "https://example.com", icon, highlight: index % 2 === 0 }));
    await as(andi, "insert into deceng_link_bio (username, display_name, bio, avatar_url, theme_accent, vcard_json, links_json) values ($1, $2, $3, $4, $5, $6, $7)", [page.username, page.display_name, page.bio, page.avatar_url, page.theme_accent, JSON.stringify(page.vcard_json), JSON.stringify(links)]);
    for (const accent of Object.keys(THEMES)) await as(andi, "update deceng_link_bio set theme_accent = $1", [accent]);
    const [shown] = await as<Bio>(null, "select * from deceng_link_public_bio('kopi_tugu')");
    expect(shown?.vcard_json).toEqual({ phone: "6281234567890", email: "halo@kopitugu.id", company: "PT Kopi, Tbk", website: "https://kopitugu.id/" });
    expect(shown?.links_json).toHaveLength(ICONS.length);
  });
});
