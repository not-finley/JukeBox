import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getSpotifyToken, searchSongInSpotify, searchSpotify } from "@/lib/integrations/spotify";

const platform = vi.hoisted(() => ({ native: false }));
vi.mock("@capacitor/core", () => ({ Capacitor: { isNativePlatform: () => platform.native } }));

function stubLocalStorage(initial: Record<string, string> = {}) {
  const store = new Map(Object.entries(initial));
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => { store.set(k, v); },
    removeItem: (k: string) => { store.delete(k); },
  });
  return store;
}

const jsonResponse = (body: unknown, ok = true, status = 200) => ({
  ok, status, json: async () => body, text: async () => JSON.stringify(body),
});

beforeEach(() => {
  platform.native = false;
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("getSpotifyToken", () => {
  it("returns a cached token that is not close to expiry", async () => {
    stubLocalStorage({ spotify_token: "cached", spotify_token_expiry: String(Date.now() + 3_600_000) });
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    expect(await getSpotifyToken()).toBe("cached");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("fetches and stores a new token when the cache is stale", async () => {
    const store = stubLocalStorage({ spotify_token: "old", spotify_token_expiry: String(Date.now() + 1000) });
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ access_token: "fresh", expires_in: 3600 }));
    vi.stubGlobal("fetch", fetchMock);

    expect(await getSpotifyToken()).toBe("fresh");
    expect(fetchMock.mock.calls[0][0]).toBe("/api/spotify-token");
    expect(store.get("spotify_token")).toBe("fresh");
    expect(Number(store.get("spotify_token_expiry"))).toBeGreaterThan(Date.now());
  });

  it("uses the production API URL on native platforms", async () => {
    platform.native = true;
    stubLocalStorage();
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ access_token: "t", expires_in: 3600 }));
    vi.stubGlobal("fetch", fetchMock);

    await getSpotifyToken();

    expect(fetchMock.mock.calls[0][0]).toBe("https://www.jukeboxd.ca/api/spotify-token");
  });

  it("throws when the server responds with an error", async () => {
    stubLocalStorage();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ error: "x" }, false, 500)));
    await expect(getSpotifyToken()).rejects.toThrow(/Server error: 500/);
  });

  it("throws when the response has no access_token", async () => {
    stubLocalStorage();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({})));
    await expect(getSpotifyToken()).rejects.toThrow("Token not found in response");
  });
});

describe("searchSongInSpotify", () => {
  it("maps the first track and sends the bearer token", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({
      tracks: { items: [{
        id: "t1", name: "Song", popularity: 80,
        album: { name: "Album", release_date: "2020-01-01", images: [{ url: "cover.jpg" }] },
        external_urls: { spotify: "https://open.spotify.com/track/t1" },
      }] },
    }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await searchSongInSpotify("a & b", "TOKEN");

    expect(result).toEqual({
      title: "Song", album_cover_url: "cover.jpg", songId: "t1",
      spotify_url: "https://open.spotify.com/track/t1", album: "Album",
      release_date: "2020-01-01", popularity: 80,
    });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toContain("q=a%20%26%20b");
    expect(init.headers.Authorization).toBe("Bearer TOKEN");
  });

  it("returns null when there are no results or the request fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ tracks: { items: [] } })));
    expect(await searchSongInSpotify("x", "t")).toBeNull();

    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network")));
    expect(await searchSongInSpotify("x", "t")).toBeNull();
  });
});

describe("searchSpotify", () => {
  const payload = {
    tracks: { items: [{ id: "t1", name: "Something Else", popularity: 10, artists: [{ id: "a1", name: "Nobody" }] }] },
    albums: { items: [{ id: "al1", name: "Radiohead Live", popularity: 10, artists: [{ id: "a2", name: "Someone" }] }] },
    artists: { items: [{ id: "a3", name: "Radiohead", popularity: 10, followers: { total: 5 }, genres: ["rock"] }] },
  };

  it("tags every result with its type and keeps the original order in `unsorted`", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(payload)));

    const { sorted, unsorted } = await searchSpotify("radiohead", "t");

    expect(unsorted.map((r) => r.type)).toEqual(["track", "album", "artist"]);
    expect(sorted).toHaveLength(3);
  });

  it("ranks an exact name match above a partial match", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(payload)));

    const { sorted } = await searchSpotify("radiohead", "t");

    expect(sorted[0].id).toBe("a3");
    expect(sorted[1].id).toBe("al1");
    expect(sorted[2].id).toBe("t1");
  });

  it("returns empty lists when the request fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network")));
    expect(await searchSpotify("x", "t")).toEqual({ sorted: [], unsorted: [] });
  });
});
