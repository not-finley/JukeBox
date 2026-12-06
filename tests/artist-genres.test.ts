import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({ rpc: vi.fn(), rpcError: null as unknown }));

vi.mock("@/lib/supabaseClient", () => {
    const chain: Record<string, unknown> = {};
    const result = { data: [], error: null };
    for (const m of ["select", "eq", "in", "update", "insert", "upsert"]) chain[m] = () => chain;
    chain.single = () => Promise.resolve({ data: { artist_id: "a1" }, error: null });
    chain.then = (resolve: (v: unknown) => unknown) => resolve(result);
    return { supabase: { from: () => chain, rpc: (...args: unknown[]) => (db.rpc(...args), Promise.resolve({ error: db.rpcError })) } };
});

import { addUpdateArtist } from "@/lib/supabase/api/catalog/artists";

const artist = (genres: string[]) =>
    ({ id: "a1", name: "A", followers: { total: 1 }, genres, external_urls: { spotify: "" }, images: [], albums: [] }) as never;

describe("saving an artist's genres", () => {
    beforeEach(() => {
        db.rpc.mockClear();
        db.rpcError = null;
    });

    it("sends Spotify's genres to set_artist_genres", async () => {
        await addUpdateArtist(artist(["indie rock", "folk"]));
        expect(db.rpc).toHaveBeenCalledWith("set_artist_genres", { p_artist_id: "a1", p_genres: ["indie rock", "folk"] });
    });

    it("skips the call when there are no genres", async () => {
        await addUpdateArtist(artist([]));
        expect(db.rpc).not.toHaveBeenCalled();
    });

    it("still loads the artist when saving genres fails", async () => {
        db.rpcError = { message: "function not found" };
        vi.spyOn(console, "error").mockImplementation(() => {});
        await expect(addUpdateArtist(artist(["pop"]))).resolves.toBe(true);
    });
});
