import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabaseClient", () => ({ supabase: { from: vi.fn() } }));

import { supabase } from "@/lib/supabaseClient";
import { getSongById } from "@/lib/supabase/api/catalog/songs";
import { addAlbumComplex } from "@/lib/supabase/api/catalog/albums";

type Result = { data?: unknown; error?: unknown };

// Query-builder stand-in: every method returns the builder, awaiting it yields `result`, and calls are recorded.
function builder(result: Result, calls: [string, unknown[]][] = []) {
  const proxy: any = new Proxy({}, {
    get(_t, prop: string) {
      if (prop === "then") return (resolve: (v: unknown) => unknown) => resolve({ data: null, error: null, ...result });
      return (...args: unknown[]) => { calls.push([prop, args]); return proxy; };
    },
  });
  return proxy;
}

const from = supabase.from as unknown as ReturnType<typeof vi.fn>;

beforeEach(() => {
  from.mockReset();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("getSongById", () => {
  it("maps the album's title and the song's `pop` column", async () => {
    from.mockImplementation((table: string) =>
      builder(table === "songs"
        ? { data: { song_id: "s1", title: "Song", album_id: "a1", spotify_url: "https://s", pop: 77 } }
        : { data: { album_id: "a1", title: "Album Name", release_date: "2020-01-01", album_cover_url: "cover.jpg" } }));

    const song = await getSongById("s1");

    expect(song).toEqual({
      songId: "s1",
      title: "Song",
      album: "Album Name",
      release_date: "2020-01-01",
      spotify_url: "https://s",
      album_cover_url: "cover.jpg",
      popularity: 77,
    });
  });
});

describe("addAlbumComplex", () => {
  it("updates an existing, not-fully-loaded album with an object (not an array)", async () => {
    const albumCalls: [string, unknown[]][] = [];
    let albumQueries = 0;
    from.mockImplementation((table: string) => {
      if (table !== "albums") return builder({});
      albumQueries += 1;
      return builder(albumQueries === 1 ? { data: { fully_loaded: false } } : {}, albumCalls);
    });

    const album: any = {
      id: "a1", name: "Album", album_type: "album", release_date: "2020-01-01", total_tracks: 1,
      external_urls: { spotify: "https://a" }, images: [{ url: "cover.jpg" }],
      artists: [], tracks: { items: [] },
    };
    await addAlbumComplex(album).catch(() => undefined);

    const update = albumCalls.find(([method]) => method === "update");
    expect(update).toBeDefined();
    expect(Array.isArray(update![1][0])).toBe(false);
    expect(update![1][0]).toMatchObject({ title: "Album", fully_loaded: true });
  });
});
