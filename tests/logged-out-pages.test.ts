import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => ({ isAuthenticated: false }));
vi.mock("@/lib/AuthContext", () => ({ useUserContext: () => ({ isAuthenticated: auth.isAuthenticated, user: {} }) }));

import NotFound from "@/components/shared/NotFound";
import PrivacyPolicy from "@/_info/PrivacyPolicy";

const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
const render = (component: Parameters<typeof createElement>[0]) =>
  renderToString(createElement(MemoryRouter, null, createElement(component))).replace(/<!-- -->/g, "");

describe("sitemap", () => {
  const routerPaths = [...read("src/App.tsx").matchAll(/path="([^"]+)"/g)].map((m) => m[1]);
  const sitemapPaths = [...read("public/sitemap.xml").matchAll(/<loc>https:\/\/jukeboxd\.ca([^<]*)<\/loc>/g)].map((m) => m[1] || "/");

  it("lists some pages", () => {
    expect(sitemapPaths.length).toBeGreaterThan(3);
  });

  it.each(sitemapPaths)("%s is a real route, so crawlers do not get a 404", (path) => {
    // "/" is the index route, which has no path attribute.
    expect(path === "/" || routerPaths.includes(path)).toBe(true);
  });
});

describe("share tags in index.html", () => {
  const html = read("index.html");

  it("uses absolute image URLs, which social crawlers require", () => {
    expect(html).toMatch(/property="og:image" content="https:\/\//);
    expect(html).toMatch(/property="twitter:image" content="https:\/\//);
  });

  it("says the same thing everywhere", () => {
    const titles = [
      html.match(/<title>([^<]*)<\/title>/)?.[1],
      html.match(/property="og:title" content="([^"]*)"/)?.[1],
      html.match(/property="twitter:title" content="([^"]*)"/)?.[1],
    ];
    expect(new Set(titles).size).toBe(1);
  });

  it("does not promise features that do not exist", () => {
    expect(html.toLowerCase()).not.toContain("recommend");
    expect(html.toLowerCase()).not.toMatch(/build lists|create lists/);
  });
});

describe("404 page", () => {
  it("offers a guest a way home, not a feed they cannot see", () => {
    auth.isAuthenticated = false;
    const html = render(NotFound);
    expect(html).toContain("Back to Home");
    expect(html).not.toContain("Back to Feed");
  });

  it("keeps 'Back to Feed' for signed-in users", () => {
    auth.isAuthenticated = true;
    expect(render(NotFound)).toContain("Back to Feed");
  });
});

describe("privacy policy", () => {
  const html = render(PrivacyPolicy);

  it("describes the self-service deletion the app actually has", () => {
    expect(html).toContain("Settings, Delete account");
    expect(html).not.toContain("by contacting us");
  });

  it("discloses the services that receive data", () => {
    for (const service of ["Supabase", "Vercel", "Discord", "Google", "Spotify"]) expect(html).toContain(service);
  });

  it("shows list bullets despite the global list reset", () => {
    expect(html).toMatch(/<li style="list-style-type:disc">/);
  });
});
