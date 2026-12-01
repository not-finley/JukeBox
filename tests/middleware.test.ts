import { describe, expect, it } from "vitest";
import middleware from "../middleware";

const BOT = { "user-agent": "Twitterbot/1.0" };

describe("share-preview middleware", () => {
  it("lets normal browsers through", async () => {
    const res = await middleware(new Request("https://www.jukeboxd.ca/profile/abc", { headers: { "user-agent": "Mozilla/5.0" } }));
    expect(res).toBeUndefined();
  });

  it("ignores routes other than profile and review", async () => {
    const res = await middleware(new Request("https://www.jukeboxd.ca/album/abc", { headers: BOT }));
    expect(res).toBeUndefined();
  });

  it("serves OG tags to bots for a profile", async () => {
    const res = await middleware(new Request("https://www.jukeboxd.ca/profile/abc-123", { headers: BOT }));
    const html = await res!.text();
    expect(res!.headers.get("Content-Type")).toBe("text/html");
    expect(html).toContain('property="og:title" content="JukeBoxd | Profile"');
    expect(html).toContain("/functions/v1/share-preview/profile/abc-123");
    expect(html).toContain('property="og:url" content="https://www.jukeboxd.ca/profile/abc-123"');
  });

  it("serves OG tags to bots for a review", async () => {
    const res = await middleware(new Request("https://www.jukeboxd.ca/review/r_1", { headers: BOT }));
    expect(await res!.text()).toContain("JukeBoxd | Review");
  });

  it("does not reflect query strings into the HTML", async () => {
    const res = await middleware(new Request('https://www.jukeboxd.ca/profile/abc?x="><script>alert(1)</script>', { headers: BOT }));
    const html = await res!.text();
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("alert(1)");
  });

  it("rejects ids with unexpected characters", async () => {
    const res = await middleware(new Request("https://www.jukeboxd.ca/profile/a%22b", { headers: BOT }));
    expect(res).toBeUndefined();
  });
});
