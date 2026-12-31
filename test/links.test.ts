import { describe, expect, it } from "vitest";
import { cleanSlug, finishSlug, cleanTag, destinationOf, deviceOf, isSlug, NO_TAGS, randomSlug, siteOf, withTags } from "@/lib/links/links";

describe("names of links", () => {
  it.each([["Promo Lebaran 2027", "promo-lebaran-2027"], ["Kopi & ", "kopi-"], ["Café Tugu", "cafe-tugu"], ["---a", "a"], ["東京", ""]])("%j is written %j", (typed, slug) => expect(cleanSlug(typed)).toBe(slug));
  it("lose the last dash when they are done", () => expect(finishSlug("Promo Lebaran 2027!")).toBe("promo-lebaran-2027"));
  it("are drawn from letters that can't be confused, and always fit", () => {
    const names = Array.from({ length: 500 }, () => randomSlug());
    for (const name of names) {
      expect(isSlug(name)).toBe(true);
      expect(name).toMatch(/^[abcdefghjkmnpqrstuvwxyz2-9]{6}$/);
    }
    expect(new Set(names).size).toBe(500);
  });
  it.each(["ab", "-ab", "ab-", "a b", "Promo", "a/b", "x".repeat(49)])("%s is refused", (name) => expect(isSlug(name)).toBe(false));
});

describe("campaign tags", () => {
  it("join what is already in the address", () => {
    expect(withTags("https://example.com/a?b=1#c", { source: "Instagram", medium: "bio", campaign: "Promo Lebaran" })).toBe("https://example.com/a?b=1&utm_source=instagram&utm_medium=bio&utm_campaign=promo-lebaran#c");
  });
  it("replace the same tags and leave out empty ones", () => {
    expect(withTags("https://example.com/?utm_source=old&utm_medium=x", { source: "new", medium: "", campaign: "" })).toBe("https://example.com/?utm_source=new&utm_medium=x");
    expect(withTags("https://example.com/", NO_TAGS)).toBe("https://example.com/");
  });
  it("are written one way", () => expect(cleanTag("  Bazar  UGM ")).toBe("bazar-ugm"));
  it.each([["tokopedia.com/kopi", "https://tokopedia.com/kopi"], ["javascript:alert(1)", null], ["kopi tugu", null], [`https://a.b/${"x".repeat(2050)}`, null]])("start from a web address: %s", (typed, address) => expect(destinationOf(typed)).toBe(address));
});

describe("visitors", () => {
  it.each([
    ["Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 350.0", "mobile"],
    ["Mozilla/5.0 (Linux; Android 16; SM-A556E) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36", "mobile"],
    ["Mozilla/5.0 (Linux; Android 15; SM-X710) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36", "tablet"],
    ["Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15", "tablet"],
    ["Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/140.0 Safari/537.36", "desktop"],
    ["Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140.0 Safari/537.36", "desktop"],
    ["WhatsApp/2.26.1 A", "bot"],
    ["facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)", "bot"],
    ["TelegramBot (like TwitterBot)", "bot"],
    ["Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)", "bot"],
    ["Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)", "bot"],
    ["curl/8.5.0", "bot"],
    [null, "unknown"],
    ["something else", "unknown"],
  ])("with %s have a %s", (agent, device) => expect(deviceOf(agent)).toBe(device));
  it.each([
    ["https://l.instagram.com/?u=secret", "l.instagram.com"],
    ["https://www.google.com/", "google.com"],
    ["android-app://com.instagram.android/", "com.instagram.android"],
    ["https://links.example/tools", null],
    ["not a url", null],
    [null, null],
  ])("from %s are counted for %s", (referrer, site) => expect(siteOf(referrer, "links.example")).toBe(site));
});
