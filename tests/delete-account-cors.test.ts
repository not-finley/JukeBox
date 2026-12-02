import { describe, expect, it } from "vitest";
import { corsHeaders, isAllowedOrigin, parseExtraOrigins } from "../supabase/functions/delete-account/cors";

describe("isAllowedOrigin", () => {
  it.each([
    "https://www.jukeboxd.ca",
    "https://jukeboxd.ca",
    "capacitor://localhost",
    "http://localhost:5173",
  ])("allows %s", (origin) => {
    expect(isAllowedOrigin(origin)).toBe(true);
  });

  it.each([
    "https://juke-42hjof8r3-finleys-projects-4cc24f75.vercel.app",
    "https://juke-git-taste-onboarding-finleys-projects-4cc24f75.vercel.app",
  ])("allows this project's Vercel deployment %s", (origin) => {
    expect(isAllowedOrigin(origin)).toBe(true);
  });

  it.each([
    "https://juke-42hjof8r3-someone-elses-projects-1234.vercel.app", // another team
    "https://other-app-42hjof8r3-finleys-projects-4cc24f75.vercel.app", // another project
    "http://juke-42hjof8r3-finleys-projects-4cc24f75.vercel.app", // not https
    "https://juke-42hjof8r3-finleys-projects-4cc24f75.vercel.app.evil.com", // suffix trick
    "https://evil.com/juke-x-finleys-projects-4cc24f75.vercel.app", // path trick
    "https://evil-juke-x-finleys-projects-4cc24f75.vercel.app", // prefix trick
    "https://jukeboxd.ca.evil.com",
    "null",
    "",
  ])("rejects %s", (origin) => {
    expect(isAllowedOrigin(origin)).toBe(false);
  });

  it("rejects a missing origin", () => {
    expect(isAllowedOrigin(null)).toBe(false);
  });

  it("allows an origin added through the EXTRA_ALLOWED_ORIGINS secret", () => {
    expect(isAllowedOrigin("https://staging.example.com", ["https://staging.example.com"])).toBe(true);
    expect(isAllowedOrigin("https://staging.example.com")).toBe(false);
  });
});

describe("parseExtraOrigins", () => {
  it("splits, trims and drops blanks", () => {
    expect(parseExtraOrigins(" https://a.com , ,https://b.com ")).toEqual(["https://a.com", "https://b.com"]);
    expect(parseExtraOrigins(undefined)).toEqual([]);
    expect(parseExtraOrigins("")).toEqual([]);
  });
});

describe("corsHeaders", () => {
  it("echoes an allowed origin and the headers the browser asked for", () => {
    const headers = corsHeaders("https://juke-abc123-finleys-projects-4cc24f75.vercel.app");
    expect(headers["Access-Control-Allow-Origin"]).toBe("https://juke-abc123-finleys-projects-4cc24f75.vercel.app");
    expect(headers["Access-Control-Allow-Headers"]).toContain("authorization");
    expect(headers["Access-Control-Allow-Methods"]).toBe("POST,OPTIONS");
  });

  it("gives an unknown origin no CORS permission at all", () => {
    const headers = corsHeaders("https://evil.com");
    expect(headers["Access-Control-Allow-Origin"]).toBeUndefined();
    expect(headers.Vary).toBe("Origin");
  });
});
