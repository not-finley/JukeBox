import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import middleware, { resolveImage } from "../middleware";

const BOT = { "user-agent": "Discordbot/2.0" };

// Answers each Supabase REST table with the rows given, and records the URLs asked for.
const stubSupabase = (tables: Record<string, unknown[]>) => {
  const calls: string[] = [];
  vi.stubGlobal("fetch", vi.fn(async (input: string) => {
    calls.push(input);
    const table = new URL(input).pathname.split("/").pop()!;
    return new Response(JSON.stringify(tables[table] ?? []), { status: 200 });
  }));
  return calls;
};

const ask = async (path: string, headers: Record<string, string> = BOT) => {
  const res = await middleware(new Request(`https://www.jukeboxd.ca${path}`, { headers }));
  return res ? { res, html: await res.text() } : undefined;
};

beforeEach(() => {
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY = "test-key";
});

afterEach(() => {
  vi.unstubAllGlobals();
  delete process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
});

describe("link preview middleware", () => {
  it("lets normal browsers through", async () => {
    expect(await ask("/profile/abc", { "user-agent": "Mozilla/5.0" })).toBeUndefined();
  });

  it("ignores routes that have no preview", async () => {
    expect(await ask("/trending")).toBeUndefined();
    expect(await ask("/artist/abc")).toBeUndefined();
  });

  it("rejects ids with unexpected characters", async () => {
    expect(await ask("/profile/a%22b")).toBeUndefined();
  });

  it("builds an album preview with the artist and cover", async () => {
    stubSupabase({
      albums: [{ title: "Blonde", album_cover_url: "https://i.scdn.co/image/abc", release_date: "2016-08-20" }],
      artistalbum: [{ artist: { name: "Frank Ocean" } }],
    });
    const { res, html } = (await ask("/album/a1"))!;
    expect(res.headers.get("Content-Type")).toContain("text/html");
    expect(html).toContain('property="og:title" content="Blonde by Frank Ocean | JukeBoxd"');
    expect(html).toContain("Album · 2016.");
    expect(html).toContain('property="og:image" content="https://i.scdn.co/image/abc"');
    expect(html).toContain('name="twitter:card" content="summary"');
    expect(html).toContain('property="og:url" content="https://www.jukeboxd.ca/album/a1"');
  });

  it("builds a review preview naming the author and the album", async () => {
    stubSupabase({
      searchable_reviews: [{ review_title: "Perfect", review_text: "I loved every second.", user_id: "u1", album_title: "Blonde", song_title: null, effective_cover_url: "https://i.scdn.co/image/abc" }],
      users: [{ username: "finley" }],
    });
    const { html } = (await ask("/review/r_1"))!;
    expect(html).toContain("@finley&#39;s review of Blonde | JukeBoxd");
    expect(html).toContain("Perfect – I loved every second.");
  });

  it("builds profile, song and playlist previews", async () => {
    stubSupabase({
      users: [{ username: "finley", name: "Finley", bio: "Albums only.", avatar_url: null }],
      songs: [{ title: "Nights", album: { title: "Blonde", album_cover_url: null } }],
      playlists: [{ name: "Road trip", description: null, cover_url: "/assets/icons/listen-next.svg" }],
    });
    expect((await ask("/profile/u1"))!.html).toContain("Finley (@finley) | JukeBoxd");
    expect((await ask("/song/s1"))!.html).toContain("Song from Blonde.");
    const playlist = (await ask("/playlist/p1"))!.html;
    expect(playlist).toContain("Road trip (playlist) | JukeBoxd");
    expect(playlist).toContain('content="https://www.jukeboxd.ca/assets/icons/listen-next.svg"');
  });

  it("falls back to the site tags when the item is missing", async () => {
    stubSupabase({});
    const { html } = (await ask("/album/gone"))!;
    expect(html).toContain("Music has a memory");
    expect(html).toContain("/assets/images/jukeboxd-preview.png");
    expect(html).toContain('name="twitter:card" content="summary_large_image"');
  });

  it("falls back to the site tags when the lookup fails or no key is set", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("timeout"); }));
    expect((await ask("/album/a1"))!.html).toContain("Music has a memory");

    delete process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
    const calls = stubSupabase({ albums: [{ title: "X" }] });
    expect((await ask("/album/a1"))!.html).toContain("Music has a memory");
    expect(calls).toHaveLength(0);
  });

  it("escapes user text and does not reflect query strings", async () => {
    stubSupabase({ users: [{ username: "x", name: '"><script>alert(1)</script>', bio: null, avatar_url: null }] });
    const { html } = (await ask('/profile/u1?x="><script>alert(2)</script>'))!;
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("alert(2)");
  });

  it("only lets https or site-relative images through", () => {
    const origin = "https://www.jukeboxd.ca";
    expect(resolveImage("https://x.test/a.png", origin)).toBe("https://x.test/a.png");
    expect(resolveImage("/a.png", origin)).toBe(`${origin}/a.png`);
    expect(resolveImage("//evil.test/a.png", origin)).toBeNull();
    expect(resolveImage("javascript:alert(1)", origin)).toBeNull();
    expect(resolveImage("http://x.test/a.png", origin)).toBeNull();
  });
});
