import { describe, expect, it } from "vitest";
import { build, EMPTY, prefill, vcard, wifiPayload } from "@/lib/qr/payload";

const andi = { name: "Andi Bachdar Dachlan", phone: "0812-3456-7890", email: "andi@example.com", company: "Kopi Tugu, Jogja; Pusat", website: "kopitugu.id" };
const problem = (built: ReturnType<typeof build>) => (built.payload === null ? built.problem : "fine");

describe("vCard", () => {
  it("follows version 3.0, line by line", () => {
    expect(vcard(andi).split("\r\n")).toEqual([
      "BEGIN:VCARD",
      "VERSION:3.0",
      "N:Dachlan;Andi Bachdar;;;",
      "FN:Andi Bachdar Dachlan",
      "ORG:Kopi Tugu\\, Jogja\\; Pusat",
      "TEL;TYPE=CELL:+6281234567890",
      "EMAIL:andi@example.com",
      "URL:https://kopitugu.id/",
      "END:VCARD",
    ]);
  });
  it("keeps a single name as the first name, as most people in Indonesia need", () => {
    expect(vcard({ ...EMPTY.contact, name: "Suharti", phone: "0812-3456-7890" })).toContain("N:;Suharti;;;\r\nFN:Suharti\r\nTEL");
  });
  it("doesn't let a name write lines of its own", () => {
    expect(vcard({ ...EMPTY.contact, name: "A\nTEL:000", phone: "081234567890" }).split("\r\n").filter((line) => line.startsWith("TEL"))).toEqual(["TEL;TYPE=CELL:+6281234567890"]);
  });
});

describe("Wi-Fi", () => {
  it("escapes what would end a field", () => {
    expect(wifiPayload({ name: 'Kopi; "Tugu"', password: "a:b,c\\d;", security: "WPA", hidden: false })).toBe('WIFI:T:WPA;S:Kopi\\; \\"Tugu\\";P:a\\:b\\,c\\\\d\\;;;');
  });
  it("leaves the password out of an open network, and marks a hidden one", () => {
    expect(wifiPayload({ name: "Taman", password: "old", security: "nopass", hidden: true })).toBe("WIFI:T:nopass;S:Taman;H:true;;");
  });
  it("comes back from its own text unchanged", () => {
    const wifi = { name: "Kopi; Tugu:2", password: "p\\a;ss,word", security: "WPA" as const, hidden: true };
    expect(prefill(wifiPayload(wifi))).toMatchObject({ type: "wifi", fields: { wifi } });
  });
});

describe("build", () => {
  it("stays quiet about an empty form", () => {
    expect([build("link", EMPTY.link), build("wifi", EMPTY.wifi), build("contact", EMPTY.contact), build("whatsapp", EMPTY.whatsapp), build("place", EMPTY.place), build("text", EMPTY.text)].map(problem)).toEqual([null, null, null, null, null, null]);
  });
  it("says what is missing", () => {
    expect(problem(build("link", { url: "kopi tugu" }))).toMatch(/web address/);
    expect(problem(build("wifi", { ...EMPTY.wifi, name: "Kopi", password: "short" }))).toMatch(/8 characters/);
    expect(problem(build("contact", { ...EMPTY.contact, name: "Andi" }))).toMatch(/phone number or an email/);
    expect(problem(build("contact", { ...andi, email: "andi@" }))).toMatch(/email/);
    expect(problem(build("whatsapp", { phone: "0812", message: "" }))).toMatch(/incomplete/);
  });
  it("writes a WhatsApp message into the link", () => {
    expect(build("whatsapp", { phone: "0812 3456 7890", message: "Halo kak, pesan 2 & 1 ☕" }).payload).toBe("https://wa.me/6281234567890?text=Halo%20kak%2C%20pesan%202%20%26%201%20%E2%98%95");
  });
  it.each([
    ["-7.7829, 110.3671", "https://www.google.com/maps/search/?api=1&query=-7.7829,110.3671"],
    ["https://maps.app.goo.gl/abc", "https://maps.app.goo.gl/abc"],
    ["Tugu Jogja & sekitarnya", "https://www.google.com/maps/search/?api=1&query=Tugu%20Jogja%20%26%20sekitarnya"],
  ])("finds the place %s", (where, payload) => expect(build("place", { where }).payload).toBe(payload));
});

describe("prefill", () => {
  it.each([["tokopedia.com/kopi", "link"], ["081234567890", "whatsapp"], ["-7.78, 110.36", "place"], ["andi@example.com", "contact"], ["Halo", "text"]])("%s opens the form for a %s", (text, type) => expect(prefill(text)?.type).toBe(type));
});
