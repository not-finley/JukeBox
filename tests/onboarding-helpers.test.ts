import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { hasCompletedWelcome, isNewAccount, markWelcomeDone, shouldShowWelcome, welcomeDoneKey } from "@/lib/onboarding";

const NOW = new Date("2026-12-01T12:00:00Z").getTime();
const minutesAgo = (m: number) => new Date(NOW - m * 60_000).toISOString();

let store: Map<string, string>;
beforeEach(() => {
  store = new Map();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => { store.set(k, v); },
  });
});
afterEach(() => vi.unstubAllGlobals());

describe("isNewAccount", () => {
  it("is true for an account created a moment ago", () => {
    expect(isNewAccount(minutesAgo(1), NOW)).toBe(true);
  });

  it("is false once the account is older than the window, so returning Google users are not interrupted", () => {
    expect(isNewAccount(minutesAgo(11), NOW)).toBe(false);
    expect(isNewAccount(minutesAgo(60 * 24 * 30), NOW)).toBe(false);
  });

  it("is false for missing, invalid or future dates", () => {
    expect(isNewAccount(undefined, NOW)).toBe(false);
    expect(isNewAccount(null, NOW)).toBe(false);
    expect(isNewAccount("not a date", NOW)).toBe(false);
    expect(isNewAccount(new Date(NOW + 60_000).toISOString(), NOW)).toBe(false);
  });
});

describe("welcome completion", () => {
  it("remembers per user that the step was finished or skipped", () => {
    expect(hasCompletedWelcome("u1")).toBe(false);
    markWelcomeDone("u1");
    expect(hasCompletedWelcome("u1")).toBe(true);
    expect(hasCompletedWelcome("u2")).toBe(false);
    expect(store.has(welcomeDoneKey("u1"))).toBe(true);
  });

  it("does not break when storage is blocked", () => {
    vi.stubGlobal("localStorage", { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("blocked"); } });
    expect(() => markWelcomeDone("u1")).not.toThrow();
    expect(hasCompletedWelcome("u1")).toBe(false);
  });
});

describe("shouldShowWelcome", () => {
  it("shows for a new account that has not finished the step", () => {
    expect(shouldShowWelcome({ id: "u1", createdAt: minutesAgo(2) }, NOW)).toBe(true);
  });

  it("does not show again after it was finished", () => {
    markWelcomeDone("u1");
    expect(shouldShowWelcome({ id: "u1", createdAt: minutesAgo(2) }, NOW)).toBe(false);
  });

  it("does not show for an established account", () => {
    expect(shouldShowWelcome({ id: "u1", createdAt: minutesAgo(5000) }, NOW)).toBe(false);
  });
});
