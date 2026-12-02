import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabaseClient", () => ({ supabase: { from: vi.fn(), rpc: vi.fn() } }));
vi.mock("@/lib/supabase/api/users", () => ({ getProfileUrl: vi.fn() }));

import { supabase } from "@/lib/supabaseClient";
import { addItemToPlaylist, removeItemFromPlaylist } from "@/lib/supabase/api/playlists";

type Call = [string, unknown[]];

// Query-builder stand-in: every method returns the builder, awaiting it yields `result`, and calls are recorded.
function builder(result: { data?: unknown; error?: unknown }, calls: Call[]) {
  const proxy: any = new Proxy({}, {
    get(_t, prop: string) {
      if (prop === "then") return (resolve: (v: unknown) => unknown) => resolve({ data: null, error: null, ...result });
      return (...args: unknown[]) => { calls.push([prop, args]); return proxy; };
    },
  });
  return proxy;
}

const from = supabase.from as unknown as ReturnType<typeof vi.fn>;
const rpc = supabase.rpc as unknown as ReturnType<typeof vi.fn>;
const eqCalls = (calls: Call[]) => calls.filter(([m]) => m === "eq").map(([, a]) => a);

beforeEach(() => {
  from.mockReset();
  rpc.mockReset().mockResolvedValue({ error: null });
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("removeItemFromPlaylist", () => {
  it("only touches the given playlist, because the same song id exists in other playlists", async () => {
    const calls: Call[] = [];
    from.mockReturnValue(builder({ data: { order: 2 } }, calls));

    expect(await removeItemFromPlaylist("p1", "song1")).toBe(true);

    const selects = calls.slice(0, calls.findIndex(([m]) => m === "delete"));
    expect(eqCalls(selects)).toContainEqual(["playlist_id", "p1"]);
    expect(eqCalls(calls.slice(calls.findIndex(([m]) => m === "delete")))).toContainEqual(["playlist_id", "p1"]);
    expect(rpc).toHaveBeenCalledWith("reorder_items_on_delete", { p_playlist_id: "p1", p_deleted_order: 2 });
  });

  it("returns false when the delete fails, so the page can keep the item", async () => {
    from.mockReturnValue(builder({ error: new Error("rls") }, []));

    expect(await removeItemFromPlaylist("p1", "song1")).toBe(false);
    expect(rpc).not.toHaveBeenCalled();
  });
});

describe("addItemToPlaylist", () => {
  it("inserts a row whose id is the item id, with the item's own column set", async () => {
    const calls: Call[] = [];
    from.mockReturnValue(builder({}, calls));

    expect(await addItemToPlaylist("p1", "album9", "album", 4)).toEqual({ success: true });
    expect(calls.find(([m]) => m === "insert")![1][0]).toEqual({ id: "album9", playlist_id: "p1", order: 4, type: "album", album_id: "album9" });
  });

  it("reports a duplicate instead of pretending it was added", async () => {
    from.mockReturnValue(builder({ error: { code: "23505" } }, []));

    expect(await addItemToPlaylist("p1", "song1", "song", 0)).toEqual({ success: true, message: "Already in playlist" });
  });
});
