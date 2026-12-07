import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({ rows: [] as { id: string }[], error: null as unknown, asked: [] as { playlist: unknown; ids: string[] }[] }));

vi.mock("@/lib/supabaseClient", () => ({
    supabase: {
        from: () => {
            let playlist: unknown;
            const chain: Record<string, unknown> = {};
            chain.select = () => chain;
            chain.eq = (_column: string, value: unknown) => ((playlist = value), chain);
            chain.in = (_column: string, ids: string[]) => (db.asked.push({ playlist, ids }), Promise.resolve({ data: db.error ? null : db.rows, error: db.error }));
            return chain;
        },
    },
}));
vi.mock("@/lib/supabase/api/playlists", () => ({ addItemToPlaylist: vi.fn(), removeItemFromPlaylist: vi.fn() }));

import { getListenNextIds } from "@/lib/supabase/api/listenNext";

beforeEach(() => {
    db.rows = [];
    db.error = null;
    db.asked = [];
});

describe("which items are in Listen next", () => {
    it("asks the person's own list, in batches, and returns the ones found", async () => {
        db.rows = [{ id: "a1" }];
        const found = await getListenNextIds("me", Array.from({ length: 120 }, (_, i) => `a${i + 1}`));
        expect([...found]).toEqual(["a1"]);
        expect(db.asked.map((call) => call.ids.length)).toEqual([100, 20]);
        expect(db.asked[0].playlist).toBe("me");
    });

    it("asks nothing for nobody or nothing", async () => {
        expect((await getListenNextIds("", ["a1"])).size).toBe(0);
        expect((await getListenNextIds("me", [])).size).toBe(0);
        expect(db.asked).toHaveLength(0);
    });

    it("gives an empty set when the lookup fails", async () => {
        db.error = { message: "boom" };
        vi.spyOn(console, "error").mockImplementation(() => {});
        expect((await getListenNextIds("me", ["a1"])).size).toBe(0);
    });
});
