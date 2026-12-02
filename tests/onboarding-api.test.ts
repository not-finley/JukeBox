import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabaseClient", () => ({ supabase: { from: vi.fn() } }));
vi.mock("@/lib/integrations/spotify", () => ({ getSpotifyToken: vi.fn().mockResolvedValue("token"), SpotifyAlbumById: vi.fn() }));
vi.mock("@/lib/supabase/api/catalog/albums", () => ({ addAlbumComplex: vi.fn().mockResolvedValue(undefined) }));
vi.mock("@/lib/supabase/api/catalog/songs", () => ({ addListenedAlbum: vi.fn().mockResolvedValue(undefined), hasListenedAlbum: vi.fn() }));
vi.mock("@/lib/supabase/api/users", () => ({ getProfileUrl: (id: string, url?: string | null) => url ?? `/avatar/${id}` }));

import { supabase } from "@/lib/supabaseClient";
import { SpotifyAlbumById } from "@/lib/integrations/spotify";
import { addAlbumComplex } from "@/lib/supabase/api/catalog/albums";
import { addListenedAlbum, hasListenedAlbum } from "@/lib/supabase/api/catalog/songs";
import { ensureAlbumInDatabase, getSuggestedPeople, saveTasteSelections, type TastePick } from "@/lib/supabase/api/onboarding";

type Result = { data?: unknown; error?: unknown };
type Call = { table: string; method: string; args: unknown[] };

const from = supabase.from as unknown as ReturnType<typeof vi.fn>;
const spotifyAlbum = SpotifyAlbumById as unknown as ReturnType<typeof vi.fn>;
const addAlbum = addAlbumComplex as unknown as ReturnType<typeof vi.fn>;
const addListen = addListenedAlbum as unknown as ReturnType<typeof vi.fn>;
const hasListened = hasListenedAlbum as unknown as ReturnType<typeof vi.fn>;
let calls: Call[];

// Each table gets a queue of results, consumed one query at a time; every method on a query returns the same builder.
function script(queues: Record<string, Result[]>) {
  calls = [];
  const next: Record<string, number> = {};
  from.mockImplementation((table: string) => {
    const result = (queues[table] ?? [])[(next[table] = (next[table] ?? -1) + 1)] ?? {};
    const proxy: any = new Proxy({}, {
      get(_t, method: string) {
        if (method === "then") return (resolve: (v: unknown) => unknown) => resolve({ data: null, error: null, ...result });
        return (...args: unknown[]) => { calls.push({ table, method, args }); return proxy; };
      },
    });
    return proxy;
  });
}
const callsOf = (table: string, method: string) => calls.filter((c) => c.table === table && c.method === method);

const pick = (id: string): TastePick => ({ id, name: `Album ${id}`, artist: `Artist ${id}`, album_cover_url: `${id}.jpg` });

beforeEach(() => {
  from.mockReset();
  spotifyAlbum.mockReset();
  addAlbum.mockClear();
  addListen.mockClear();
  hasListened.mockReset().mockResolvedValue(false);
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("ensureAlbumInDatabase", () => {
  it("does nothing when the album is already fully loaded", async () => {
    script({ albums: [{ data: { album_id: "a1", fully_loaded: true } }] });

    expect(await ensureAlbumInDatabase("a1")).toBe(true);
    expect(spotifyAlbum).not.toHaveBeenCalled();
    expect(addAlbum).not.toHaveBeenCalled();
  });

  it("fetches the album from Spotify and stores it when it is missing", async () => {
    script({ albums: [{ data: null }] });
    spotifyAlbum.mockResolvedValue({ id: "a1" });

    expect(await ensureAlbumInDatabase("a1")).toBe(true);
    expect(addAlbum).toHaveBeenCalledWith({ id: "a1" });
  });

  it("reports false when Spotify does not know the album", async () => {
    script({ albums: [{ data: null }] });
    spotifyAlbum.mockResolvedValue(null);

    expect(await ensureAlbumInDatabase("nope")).toBe(false);
    expect(addAlbum).not.toHaveBeenCalled();
  });
});

describe("saveTasteSelections", () => {
  it("records each pick as a listen and saves them as the top five in the profile's shape", async () => {
    script({ albums: [{ data: { fully_loaded: true } }, { data: { fully_loaded: true } }], users: [{}] });

    const { saved, failed } = await saveTasteSelections("u1", [pick("a1"), pick("a2")]);

    expect(saved.map((p) => p.id)).toEqual(["a1", "a2"]);
    expect(failed).toEqual([]);
    expect(addListen.mock.calls).toEqual([["a1", "u1"], ["a2", "u1"]]);

    const topFive = (callsOf("users", "update")[0].args[0] as { top_five: Record<string, unknown>[] }).top_five;
    expect(topFive).toHaveLength(2);
    expect(topFive[0]).toMatchObject({ type: "album", id: "a1", name: "Album a1", artist_name: "Artist a1", album_cover_url: "a1.jpg" });
    expect(typeof topFive[0].listen_date).toBe("string");
    expect(callsOf("users", "eq")[0].args).toEqual(["user_id", "u1"]);
  });

  it("does not record a second listen for an album the user already listened to", async () => {
    script({ albums: [{ data: { fully_loaded: true } }], users: [{}] });
    hasListened.mockResolvedValue(true);

    const { saved } = await saveTasteSelections("u1", [pick("a1")]);

    expect(saved).toHaveLength(1);
    expect(addListen).not.toHaveBeenCalled();
  });

  it("keeps going when one album fails, and leaves it out of the top five", async () => {
    script({ albums: [{ data: null }, { data: { fully_loaded: true } }], users: [{}] });
    spotifyAlbum.mockResolvedValue(null);

    const { saved, failed } = await saveTasteSelections("u1", [pick("bad"), pick("good")]);

    expect(failed.map((p) => p.id)).toEqual(["bad"]);
    expect(saved.map((p) => p.id)).toEqual(["good"]);
    const topFive = (callsOf("users", "update")[0].args[0] as { top_five: { id: string }[] }).top_five;
    expect(topFive.map((a) => a.id)).toEqual(["good"]);
  });

  it("does not touch the profile when nothing could be saved", async () => {
    script({ albums: [{ data: null }] });
    spotifyAlbum.mockResolvedValue(null);

    const { saved, failed } = await saveTasteSelections("u1", [pick("bad")]);

    expect(saved).toEqual([]);
    expect(failed).toHaveLength(1);
    expect(callsOf("users", "update")).toHaveLength(0);
  });

  it("only takes the first five picks and reports progress", async () => {
    script({ albums: Array.from({ length: 6 }, () => ({ data: { fully_loaded: true } })), users: [{}] });
    const progress: number[] = [];

    const { saved } = await saveTasteSelections("u1", ["1", "2", "3", "4", "5", "6"].map(pick), (done) => progress.push(done));

    expect(saved).toHaveLength(5);
    expect(progress).toEqual([1, 2, 3, 4, 5]);
  });

  it("throws if the profile update fails, so the page can tell the user", async () => {
    script({ albums: [{ data: { fully_loaded: true } }], users: [{ error: new Error("rls") }] });

    await expect(saveTasteSelections("u1", [pick("a1")])).rejects.toThrow("rls");
  });
});

describe("getSuggestedPeople", () => {
  const userRows = ["t1", "t2", "r1"].map((id) => ({ user_id: id, username: `user_${id}`, name: `Name ${id}`, avatar_url: null }));

  it("puts people who rated the picks highly first, then recently active people, never self or already-followed", async () => {
    script({
      followers: [{ data: [{ following_id: "f1" }] }],
      album_rating: [{ data: [{ user_id: "t1" }, { user_id: "t1" }, { user_id: "t2" }, { user_id: "f1" }, { user_id: "u1" }] }],
      recent_activity: [{ data: [{ user_id: "t2" }, { user_id: "r1" }, { user_id: null }, { user_id: "u1" }, { user_id: "f1" }] }],
      users: [{ data: userRows }],
    });

    const people = await getSuggestedPeople("u1", ["a1", "a2"]);

    expect(people.map((p) => p.userId)).toEqual(["t1", "t2", "r1"]);
    expect(people.map((p) => p.reason)).toEqual(["Rated 2 of your picks highly", "Rated one of your picks highly", "Recently active"]);
    expect(people[0]).toMatchObject({ username: "user_t1", name: "Name t1", avatarUrl: "/avatar/t1" });
    expect(callsOf("album_rating", "gte")[0].args).toEqual(["rating", 4]);
  });

  it("skips the taste lookup when there are no picks", async () => {
    script({ followers: [{ data: [] }], recent_activity: [{ data: [{ user_id: "r1" }] }], users: [{ data: userRows }] });

    const people = await getSuggestedPeople("u1", []);

    expect(callsOf("album_rating", "select")).toHaveLength(0);
    expect(people.map((p) => p.userId)).toEqual(["r1"]);
  });

  it("respects the limit", async () => {
    script({
      followers: [{ data: [] }],
      recent_activity: [{ data: ["a", "b", "c", "d"].map((user_id) => ({ user_id })) }],
      users: [{ data: ["a", "b"].map((id) => ({ user_id: id, username: id, name: id, avatar_url: null })) }],
    });

    const people = await getSuggestedPeople("u1", [], 2);

    expect(callsOf("users", "in")[0].args).toEqual(["user_id", ["a", "b"]]);
    expect(people).toHaveLength(2);
  });

  it("returns nothing, without asking for profiles, when nobody qualifies", async () => {
    script({ followers: [{ data: [] }], recent_activity: [{ data: [{ user_id: "u1" }] }] });

    expect(await getSuggestedPeople("u1", [])).toEqual([]);
    expect(callsOf("users", "select")).toHaveLength(0);
  });
});
