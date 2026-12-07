// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
    rows: {} as Record<string, { column: string; value: string }[]>,
    error: null as unknown,
    asked: [] as { table: string; ids: string[] }[],
}));

vi.mock("@/lib/supabaseClient", () => ({
    supabase: {
        from: (table: string) => {
            const chain: Record<string, unknown> = {};
            chain.select = () => chain;
            chain.eq = () => chain;
            chain.in = (_column: string, ids: string[]) => {
                state.asked.push({ table, ids });
                return Promise.resolve({ data: state.error ? null : (state.rows[table] ?? []), error: state.error });
            };
            return chain;
        },
    },
}));
vi.mock("@/lib/supabase/api/users", () => ({ getProfileUrl: vi.fn() }));

import { getListenedInPlaylist } from "@/lib/supabase/api/playlistProgress";
import { getPlaylistsContaining } from "@/lib/supabase/api/playlists";

beforeEach(() => {
    state.rows = {};
    state.error = null;
    state.asked = [];
    vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("listened items in a playlist", () => {
    it("sorts listened albums and songs apart", async () => {
        state.rows = { album_listens: [{ album_id: "a1" } as never], song_listens: [{ song_id: "s2" } as never] };
        const result = await getListenedInPlaylist("u1", ["a1", "a2"], ["s1", "s2"]);
        expect([...result.albums]).toEqual(["a1"]);
        expect([...result.songs]).toEqual(["s2"]);
    });

    it("asks in batches of 100 and skips duplicates", async () => {
        const songs = Array.from({ length: 150 }, (_, i) => `s${i % 120}`);
        await getListenedInPlaylist("u1", [], songs);
        expect(state.asked.map((call) => call.ids.length)).toEqual([100, 20]);
    });

    it("returns nothing, not an error, when the lookup fails", async () => {
        state.error = new Error("down");
        const result = await getListenedInPlaylist("u1", ["a1"], ["s1"]);
        expect(result.albums.size + result.songs.size).toBe(0);
    });

    it("makes no request without a person", async () => {
        await getListenedInPlaylist("", ["a1"], ["s1"]);
        expect(state.asked).toEqual([]);
    });
});

describe("playlists that already hold an item", () => {
    it("returns the playlist ids found", async () => {
        state.rows = { playlist_items: [{ playlist_id: "p2" } as never] };
        expect([...(await getPlaylistsContaining(["p1", "p2"], "s1"))]).toEqual(["p2"]);
    });

    it("returns nothing when there is nothing to ask about or the lookup fails", async () => {
        expect((await getPlaylistsContaining([], "s1")).size).toBe(0);
        state.error = new Error("down");
        expect((await getPlaylistsContaining(["p1"], "s1")).size).toBe(0);
    });
});
