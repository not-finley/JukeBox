// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
    listens: [] as { album_id: string }[],
    error: null as unknown,
    asked: [] as string[][],
    fetchDiscography: vi.fn(),
}));

vi.mock("@/lib/supabaseClient", () => ({
    supabase: {
        from: () => {
            const chain: Record<string, unknown> = {};
            chain.select = () => chain;
            chain.eq = () => chain;
            chain.in = (_column: string, ids: string[]) => (state.asked.push(ids), Promise.resolve({ data: state.error ? null : state.listens, error: state.error }));
            return chain;
        },
    },
}));
vi.mock("@/lib/integrations/spotify", () => ({
    getSpotifyToken: () => Promise.resolve("token"),
    getArtistDiscographyFromSpotify: (...args: unknown[]) => state.fetchDiscography(...args),
}));

import { getListenedAlbumIds } from "@/lib/supabase/api/artistProgress";
import { loadDiscography } from "@/lib/discography";
import { ListenProgress } from "@/components/artist/ArtistSections";

beforeEach(() => {
    state.listens = [];
    state.error = null;
    state.asked = [];
    state.fetchDiscography.mockReset();
    sessionStorage.clear();
});
afterEach(cleanup);

describe("which albums have been listened to", () => {
    it("returns the listened ones, in batches of 100", async () => {
        state.listens = [{ album_id: "a1" }, { album_id: "a2" }];
        const ids = Array.from({ length: 150 }, (_, i) => `a${i + 1}`);
        const listened = await getListenedAlbumIds("u1", ids);
        expect([...listened].sort()).toEqual(["a1", "a2"]);
        expect(state.asked.map((batch) => batch.length)).toEqual([100, 50]);
    });

    it("asks nothing when signed out or when there are no albums", async () => {
        expect((await getListenedAlbumIds("", ["a1"])).size).toBe(0);
        expect((await getListenedAlbumIds("u1", [])).size).toBe(0);
        expect(state.asked).toHaveLength(0);
    });

    it("gives an empty set rather than failing when the lookup errors", async () => {
        state.error = { message: "boom" };
        vi.spyOn(console, "error").mockImplementation(() => {});
        expect((await getListenedAlbumIds("u1", ["a1"])).size).toBe(0);
    });
});

describe("discography list", () => {
    const album = (albumId: string, release_date: string) => ({ albumId, title: albumId, release_date, album_type: "album", artists: [], tracks: [], isLoaded: false, spotify_url: "", album_cover_url: "" });

    it("sorts newest first and keeps it for the discography page, which uses the same key", async () => {
        state.fetchDiscography.mockResolvedValue([album("old", "2015-01-01"), album("new", "2020-01-01")]);
        expect((await loadDiscography("x")).map((a) => a.albumId)).toEqual(["new", "old"]);
        expect(JSON.parse(sessionStorage.getItem("discog_x")!).map((a: { albumId: string }) => a.albumId)).toEqual(["new", "old"]);
    });

    it("uses what is already kept without asking Spotify", async () => {
        sessionStorage.setItem("discog_x", JSON.stringify([album("kept", "2020-01-01")]));
        expect((await loadDiscography("x")).map((a) => a.albumId)).toEqual(["kept"]);
        expect(state.fetchDiscography).not.toHaveBeenCalled();
    });

    it("does not keep an empty answer, since that usually means Spotify failed", async () => {
        state.fetchDiscography.mockResolvedValue([]);
        await loadDiscography("x");
        expect(sessionStorage.getItem("discog_x")).toBeNull();
    });
});

describe("progress line", () => {
    it("reads naturally at the start, in the middle and at the end", () => {
        const { rerender } = render(createElement(ListenProgress, { total: 12, listened: 0 }));
        expect(screen.getByText("You haven't logged any of their 12 albums yet.")).toBeTruthy();
        rerender(createElement(ListenProgress, { total: 12, listened: 3 }));
        expect(screen.getByText("You've listened to 3 of 12 albums.")).toBeTruthy();
        expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("3");
        rerender(createElement(ListenProgress, { total: 1, listened: 1 }));
        expect(screen.getByText("You've listened to all 1 album.")).toBeTruthy();
    });
});
