import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabaseClient", () => ({ supabase: { from: vi.fn(), rpc: vi.fn() } }));
vi.mock("@/lib/supabase/api/users", () => ({ getProfileUrl: vi.fn() }));

import { supabase } from "@/lib/supabaseClient";
import { addToListenNext, clearFromListenNext, isInListenNext, listenNextPlaylistId } from "@/lib/supabase/api/listenNext";

type Result = { data?: unknown; error?: unknown; count?: number };
type Call = { table: string; method: string; args: unknown[] };

const from = supabase.from as unknown as ReturnType<typeof vi.fn>;
const rpc = supabase.rpc as unknown as ReturnType<typeof vi.fn>;
let calls: Call[];

// Each table gets a queue of results, consumed one query at a time; every method on a query returns the same builder.
function script(queues: Record<string, Result[]>) {
  calls = [];
  const next: Record<string, number> = {};
  from.mockImplementation((table: string) => {
    const result = (queues[table] ?? [])[next[table] = (next[table] ?? -1) + 1] ?? {};
    const proxy: any = new Proxy({}, {
      get(_t, method: string) {
        if (method === "then") return (resolve: (v: unknown) => unknown) => resolve({ data: null, error: null, count: null, ...result });
        return (...args: unknown[]) => { calls.push({ table, method, args }); return proxy; };
      },
    });
    return proxy;
  });
}
const callsOf = (table: string, method: string) => calls.filter((c) => c.table === table && c.method === method);

beforeEach(() => {
  from.mockReset();
  rpc.mockReset().mockResolvedValue({ error: null });
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("listenNextPlaylistId", () => {
  it("is the user's id, so each user has exactly one list", () => {
    expect(listenNextPlaylistId("user-1")).toBe("user-1");
  });
});

describe("isInListenNext", () => {
  it("is true when the item is in the user's list", async () => {
    script({ playlist_items: [{ data: { id: "s1" } }] });
    expect(await isInListenNext("u1", "s1")).toBe(true);
    expect(callsOf("playlist_items", "eq").map((c) => c.args)).toEqual([["playlist_id", "u1"], ["id", "s1"]]);
  });

  it("is false when it is not, or when the lookup fails", async () => {
    script({ playlist_items: [{ data: null }] });
    expect(await isInListenNext("u1", "s1")).toBe(false);

    script({ playlist_items: [{ error: new Error("rls") }] });
    expect(await isInListenNext("u1", "s1")).toBe(false);
  });
});

describe("addToListenNext", () => {
  it("creates the list on first use, then appends to the end", async () => {
    script({ playlists: [{ data: null }, {}], playlist_creators: [{ count: 0 }, {}], playlist_items: [{ count: 3 }, {}] });

    expect(await addToListenNext("u1", "song9", "song")).toEqual({ status: "added" });

    expect(callsOf("playlists", "insert")[0].args[0]).toMatchObject({ playlist_id: "u1", name: "Listen next", cover_url: "/assets/icons/listen-next.svg" });
    expect(callsOf("playlist_creators", "insert")[0].args[0]).toEqual({ playlist_id: "u1", user_id: "u1" });
    expect(callsOf("playlist_items", "insert")[0].args[0]).toEqual({ id: "song9", playlist_id: "u1", order: 3, type: "song", song_id: "song9" });
  });

  it("reuses an existing list instead of creating another", async () => {
    script({ playlists: [{ data: { playlist_id: "u1", cover_url: "/assets/icons/listen-next.svg" } }], playlist_creators: [{ count: 1 }], playlist_items: [{ count: 0 }, {}] });

    await addToListenNext("u1", "album1", "album");

    expect(callsOf("playlists", "insert")).toHaveLength(0);
    expect(callsOf("playlists", "update")).toHaveLength(0);
    expect(callsOf("playlist_items", "insert")[0].args[0]).toMatchObject({ album_id: "album1", type: "album", order: 0 });
  });

  it("does not add another creator row on later adds (the table has no unique key)", async () => {
    script({ playlists: [{ data: { playlist_id: "u1", cover_url: "/assets/icons/listen-next.svg" } }], playlist_creators: [{ count: 1 }], playlist_items: [{ count: 1 }, {}] });

    await addToListenNext("u1", "song2", "song");

    expect(callsOf("playlist_creators", "insert")).toHaveLength(0);
    expect(callsOf("playlist_creators", "upsert")).toHaveLength(0);
  });

  it("gives a list created with the old placeholder cover the dedicated one, but keeps a custom cover", async () => {
    script({ playlists: [{ data: { playlist_id: "u1", cover_url: "/assets/icons/music-placeholder.png" } }, {}], playlist_creators: [{ count: 1 }], playlist_items: [{ count: 0 }, {}] });
    await addToListenNext("u1", "song1", "song");
    expect(callsOf("playlists", "update")[0].args[0]).toEqual({ cover_url: "/assets/icons/listen-next.svg" });

    script({ playlists: [{ data: { playlist_id: "u1", cover_url: "https://example.com/mine.webp" } }], playlist_creators: [{ count: 1 }], playlist_items: [{ count: 0 }, {}] });
    await addToListenNext("u1", "song1", "song");
    expect(callsOf("playlists", "update")).toHaveLength(0);
  });

  it("says so when the item is already in the list", async () => {
    script({ playlists: [{ data: { playlist_id: "u1", cover_url: "/assets/icons/listen-next.svg" } }], playlist_creators: [{ count: 1 }], playlist_items: [{ count: 1 }, { error: { code: "23505" } }] });

    expect(await addToListenNext("u1", "song1", "song")).toEqual({ status: "exists" });
  });

  it("fails loudly if the list cannot be created", async () => {
    script({ playlists: [{ data: null }, { error: new Error("denied") }] });

    await expect(addToListenNext("u1", "song1", "song")).rejects.toThrow("denied");
  });
});

describe("clearFromListenNext", () => {
  it("does nothing when the item is not in the list", async () => {
    script({ playlist_items: [{ data: null }] });

    await clearFromListenNext("u1", "song1");

    expect(callsOf("playlist_items", "delete")).toHaveLength(0);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("removes the item from this user's list only and closes the gap", async () => {
    script({ playlist_items: [{ data: { id: "song1" } }, { data: { order: 2 } }, {}] });

    await clearFromListenNext("u1", "song1");

    expect(callsOf("playlist_items", "delete")).toHaveLength(1);
    expect(callsOf("playlist_items", "eq").map((c) => c.args)).toContainEqual(["playlist_id", "u1"]);
    expect(rpc).toHaveBeenCalledWith("reorder_items_on_delete", { p_playlist_id: "u1", p_deleted_order: 2 });
  });

  it("never throws, so it cannot break marking something as listened", async () => {
    from.mockImplementation(() => { throw new Error("network down"); });

    await expect(clearFromListenNext("u1", "song1")).resolves.toBeUndefined();
  });
});
