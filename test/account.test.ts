import { describe, expect, it } from "vitest";
import { explain } from "@/components/account/auth-form";

describe("messages of the account server", () => {
  it.each([
    ["Invalid login credentials", /don't match/],
    ["Email not confirmed", /Confirm your email/],
    ["User already registered", /Sign in instead/],
    ['Email address "siti@example.com" cannot be used as it is not authorized', /can't send email to that address/],
    ["email rate limit exceeded", /in an hour/],
    ["For security purposes, you can only request this after 42 seconds.", /Wait a minute/],
    ["Failed to fetch", /No connection/],
    ["Unexpected failure", /Try again in a moment/],
  ])("%s", (message, answer) => expect(explain(message)).toMatch(answer));
});
