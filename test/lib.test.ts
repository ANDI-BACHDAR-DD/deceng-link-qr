import { describe, expect, it } from "vitest";
import { formatPhone, normalizePhone } from "@/lib/phone";
import { matchScore, TOOLS } from "@/lib/tools";

describe("normalizePhone", () => {
  it.each([
    ["081234567890", "6281234567890"],
    ["0812 3456 7890", "6281234567890"],
    ["+62 812-3456-7890", "6281234567890"],
    ["62812.3456.7890", "6281234567890"],
    ["81234567890", "6281234567890"],
    ["+62 0812 3456 7890", "6281234567890"],
    ["0062 812 3456 7890", "6281234567890"],
    ["(0274) 512345 6", "622745123456"],
    ["+41 44 632 11 11", "41446321111"],
    ["+65 8123 4567", "6581234567"],
  ])("%s → %s", (raw, digits) => expect(normalizePhone(raw)).toBe(digits));
  it.each(["", "halo", "0812", "12345678", "0812345678901234", "0812-abc", "+", "2026-12-31"])("refuses %j", (raw) => expect(normalizePhone(raw)).toBeNull());
  it("reads back in groups", () => {
    expect(formatPhone("6281234567890")).toBe("+62 812-3456-7890");
    expect(formatPhone("41446321111")).toBe("+41446321111");
  });
});

describe("tools", () => {
  const best = (query: string) =>
    TOOLS.map((tool) => ({ slug: tool.slug, score: matchScore(tool.name, query, tool.keywords) })).filter((one) => one.score > 0).sort((a, b) => b.score - a.score).map((one) => one.slug);
  it.each([["qris", "qris-dynamic"], ["rahasia", "secret-note"], ["kirim pesan", ""], ["pesan", "whatsapp-ops"], ["pendek", "shortlinks"], ["linktree", "biolink"], ["wifi", "qr-studio"]])("%s finds %s", (query, slug) => {
    expect(best(query)[0] ?? "").toBe(slug);
  });
  it("say who can use them, as the product plan does", () => {
    expect(TOOLS.filter((tool) => !tool.guest).map((tool) => tool.slug)).toEqual(["shortlinks", "biolink"]);
  });
});
