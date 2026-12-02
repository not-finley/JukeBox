import { describe, expect, it } from "vitest";
import { friendlyAuthError } from "@/lib/auth/errors";

describe("friendlyAuthError", () => {
  it.each([
    ["Invalid login credentials", "That email and password don't match."],
    ["Email not confirmed", "Please confirm your email first. Check your inbox for the link."],
    ["User already registered", "An account with this email already exists. Try signing in instead."],
    ["An account with this email already exists.", "An account with this email already exists. Try signing in instead."],
    ["email rate limit exceeded", "Too many attempts. Please wait a few minutes and try again."],
    ["Password is too weak", "That password is too easy to guess. Try a longer one."],
    ["Failed to fetch", "Can't reach the server. Check your connection and try again."],
  ])("explains %j", (raw, friendly) => {
    expect(friendlyAuthError(new Error(raw))).toBe(friendly);
  });

  it("passes through an unknown message so nothing is hidden", () => {
    expect(friendlyAuthError(new Error("Something specific broke"))).toBe("Something specific broke");
  });

  it("handles non-Error values", () => {
    expect(friendlyAuthError("Invalid login credentials")).toBe("That email and password don't match.");
    expect(friendlyAuthError(undefined)).toBe("Something went wrong. Please try again.");
    expect(friendlyAuthError(null)).toBe("Something went wrong. Please try again.");
  });
});
