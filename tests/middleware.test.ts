import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import middleware, { resolveImage, stars } from "../middleware";

const BOT = { "user-agent": "Discordbot/2.0" };

// Answers each Supabase REST table with the rows given, and records the URLs asked for. Count requests
// (which send a Range header) get a Content-Range total, and photo checks (HEAD) succeed only if `photo` is true.
const stubSupabase = (tables: Record<string, unknown[]>, options: { counts?: Record<string, number>; photo?: boolean } = {}) => {
  const calls: string[] = [];
  vi.stubGlobal("fetch", vi.fn(async (input: string, init?: RequestInit) => {
    calls.push(input);
    const url = new URL(input);
    if (init?.method === "HEAD") return new Response(null, { status: options.photo ? 200 : 404 });
    const table = url.pathname.split("/").pop()!;
    if ((init?.headers as Record<string, string> | undefined)?.Range) {
      const total = options.counts?.[table] ?? 0;
      return new Response("[]", { status: 206, headers: { "content-range": `0-0/${total}` } });
    }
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
    expect(await ask("/genre/rock")).toBeUndefined();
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

  it("builds a review preview with the stars, the author, the album and the artist", async () => {
    stubSupabase({
      searchable_reviews: [{ review_title: "Perfect", review_text: "I loved every second.", user_id: "u1", album_id: "a1", song_id: null, album_title: "Blonde", song_title: null, effective_cover_url: "https://i.scdn.co/image/abc" }],
      users: [{ username: "finley" }],
      album_rating: [{ rating: 4.5 }],
      artistalbum: [{ artist: { name: "Frank Ocean" } }],
    });
    const { html } = (await ask("/review/r_1"))!;
    expect(html).toContain("★★★★½ @finley&#39;s review of Blonde by Frank Ocean | JukeBoxd");
    expect(html).toContain("“Perfect – I loved every second.”");
  });

  it("leaves the stars out when the author never rated it, and uses the song rating for songs", async () => {
    stubSupabase({
      searchable_reviews: [{ review_title: null, review_text: "Nice.", user_id: "u1", album_id: null, song_id: "s1", album_title: null, song_title: "Nights", effective_cover_url: null }],
      users: [{ username: "finley" }],
      song_rating: [{ rating: 3 }],
    });
    expect((await ask("/review/r_2"))!.html).toContain("★★★ @finley&#39;s review of Nights | JukeBoxd");

    stubSupabase({
      searchable_reviews: [{ review_title: null, review_text: "Nice.", user_id: "u1", album_id: "a1", song_id: null, album_title: "Blonde", song_title: null, effective_cover_url: null }],
      users: [{ username: "finley" }],
    });
    expect((await ask("/review/r_3"))!.html).toContain("<title>@finley&#39;s review of Blonde | JukeBoxd</title>");
  });

  it("describes a profile with counts, favorite albums and bio, using the stored photo", async () => {
    const calls = stubSupabase(
      { users: [{ username: "finley", name: "Finley", bio: "Albums only.", avatar_url: null, top_five: [{ name: "Blonde", album_cover_url: "https://i.scdn.co/image/blonde" }, { name: "Currents" }] }] },
      { counts: { user_history_view: 142, searchable_reviews: 1, followers: 58 }, photo: true },
    );
    const { html } = (await ask("/profile/u1"))!;
    expect(html).toContain("Finley (@finley) | JukeBoxd");
    expect(html).toContain("142 listens · 1 review · 58 followers · Favorites: Blonde, Currents · Albums only.");
    expect(html).toContain("/storage/v1/object/public/profiles/u1/profile.jpg");
    expect(calls.some((url) => url.includes("followers?following_id=eq.u1"))).toBe(true);
  });

  it("falls back to the first favorite album's cover when there is no photo", async () => {
    stubSupabase(
      { users: [{ username: "finley", name: null, bio: null, avatar_url: null, top_five: [{ name: "Blonde", album_cover_url: "https://i.scdn.co/image/blonde" }] }] },
      { photo: false },
    );
    expect((await ask("/profile/u1"))!.html).toContain('property="og:image" content="https://i.scdn.co/image/blonde"');
  });

  it("formats half stars", () => {
    expect(stars(5)).toBe("★★★★★");
    expect(stars(0.5)).toBe("½");
    expect(stars(2.5)).toBe("★★½");
    expect(stars(0)).toBeNull();
    expect(stars(null)).toBeNull();
  });

  it("builds an artist preview with their photo", async () => {
    stubSupabase({ artists: [{ name: "Phoebe Bridgers", image_url: "https://i.scdn.co/image/pb" }] });
    const { html } = (await ask("/artist/a1"))!;
    expect(html).toContain("Phoebe Bridgers");
    expect(html).toContain("https://i.scdn.co/image/pb");
  });

  it("builds song and playlist previews", async () => {
    stubSupabase({
      songs: [{ title: "Nights", album: { title: "Blonde", album_cover_url: null } }],
      playlists: [{ name: "Road trip", description: null, cover_url: "/assets/icons/listen-next.svg" }],
    });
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
    stubSupabase({ users: [{ username: "x", name: '"><script>alert(1)</script>', bio: null, avatar_url: null, top_five: null }] });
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
