// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { createElement } from "react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ rpc: vi.fn(), result: { data: null as unknown, error: null as unknown } }));

vi.mock("@/lib/supabaseClient", () => ({
    supabase: { rpc: (name: string, args: unknown) => (state.rpc(name, args), Promise.resolve(state.result)) },
}));

import { getArtistOverview } from "@/lib/supabase/api/artistOverview";
import { ArtistStats, FansAlsoListen, PopularSongs, TopReviews } from "@/components/artist/ArtistSections";

const raw = {
    stats: { listeners: 5, listens: 12, ratings: 4, average_rating: 4.25, reviews: 2 },
    top_songs: [{ song_id: "s1", title: "Kyoto", album_id: "al1", album_cover_url: null, listens: 7 }],
    reviews: [
        { review_id: "r1", title: "Great", text: "Loved it", created_at: "2026-12-01T00:00:00Z", user_id: "u1", username: "maya", avatar_url: "https://x/a.jpg", kind: "album", item_title: "Punisher", album_id: "al1", cover: null, likes: "3", rating: "4.5" },
        { review_id: "r2", title: null, text: "Nice", created_at: "2026-12-02T00:00:00Z", user_id: "u2", username: "jonah", avatar_url: null, kind: "song", item_title: "Kyoto", album_id: "al1", cover: null, likes: 0, rating: null },
    ],
    similar: [{ artist_id: "b1", name: "Julien Baker", image_url: null, shared: 4 }],
};

beforeEach(() => {
    state.rpc.mockClear();
    state.result = { data: raw, error: null };
});
afterEach(cleanup);

const inRouter = (node: ReturnType<typeof createElement>) => render(createElement(MemoryRouter, null, node));

describe("artist overview", () => {
    it("asks for the artist and reshapes the answer, turning number strings into numbers", async () => {
        const overview = await getArtistOverview("a1");
        expect(state.rpc).toHaveBeenCalledWith("get_artist_overview", { p_artist_id: "a1" });
        expect(overview!.stats.listeners).toBe(5);
        expect(overview!.topSongs[0]).toMatchObject({ songId: "s1", title: "Kyoto", listens: 7 });
        expect(overview!.reviews[0]).toMatchObject({ reviewId: "r1", avatarUrl: "https://x/a.jpg", likes: 3, rating: 4.5 });
        expect(overview!.reviews[1].rating).toBeNull();
        expect(overview!.similar[0]).toMatchObject({ artistId: "b1", shared: 4 });
    });

    it("gives null when it can't load", async () => {
        state.result = { data: null, error: { message: "missing" } };
        vi.spyOn(console, "error").mockImplementation(() => {});
        expect(await getArtistOverview("a1")).toBeNull();
    });
});

describe("artist sections", () => {
    it("shows numbers once someone has logged the artist, and nothing before", async () => {
        const overview = (await getArtistOverview("a1"))!;
        const { container, rerender } = inRouter(createElement(ArtistStats, { stats: overview.stats }));
        expect(screen.getByText("12")).toBeTruthy();
        expect(screen.getByText("4.3")).toBeTruthy();
        rerender(createElement(MemoryRouter, null, createElement(ArtistStats, { stats: { listeners: 0, listens: 0, ratings: 0, average_rating: null, reviews: 0 } })));
        expect(container.textContent).toBe("");
    });

    it("lists popular songs, reviews and similar artists with links", async () => {
        const overview = (await getArtistOverview("a1"))!;
        inRouter(createElement("div", null,
            createElement(PopularSongs, { songs: overview.topSongs }),
            createElement(TopReviews, { reviews: overview.reviews }),
            createElement(FansAlsoListen, { artists: overview.similar })));
        expect(screen.getByText("7 listens").closest("a")!.getAttribute("href")).toBe("/song/s1");
        expect(screen.getByText("Loved it").closest("a")!.getAttribute("href")).toBe("/review/r1");
        expect(screen.getByText("Julien Baker").closest("a")!.getAttribute("href")).toBe("/artist/b1");
    });

    it("invites the first review when there are none, and hides empty lists", () => {
        const { container } = inRouter(createElement("div", null, createElement(PopularSongs, { songs: [] }), createElement(FansAlsoListen, { artists: [] })));
        expect(container.textContent).toBe("");
        cleanup();
        inRouter(createElement(TopReviews, { reviews: [] }));
        expect(screen.getByText(/No one has reviewed this artist yet/)).toBeTruthy();
    });
});
