// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { createElement } from "react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ rpc: vi.fn(), result: { data: null as unknown, error: null as unknown } }));

vi.mock("@/lib/supabaseClient", () => ({
    supabase: { rpc: (name: string, args: unknown) => (state.rpc(name, args), Promise.resolve(state.result)) },
}));

import { getAlbumRecommendations, mapRecommendations } from "@/lib/supabase/api/recommendations";
import { recommendationNote } from "@/lib/recommendations";
import Recommendations from "@/components/Recommendations";

const raw = [
    {
        seed: { album_id: "a1", title: "Punisher", album_cover_url: "c-a1" },
        items: [
            { album_id: "c", title: "Stranger in the Alps", album_cover_url: null, artists: "Phoebe Bridgers", reason: "fans", fans: "2", genre: null },
            { album_id: "g", title: "Turn Out the Lights", album_cover_url: "c-g", artists: "Julien Baker", reason: "genre", fans: null, genre: "Indie" },
        ],
    },
    { seed: { album_id: "a2", title: "Blonde", album_cover_url: null }, items: [] },
    { seed: { album_id: "a3", title: "Currents", album_cover_url: null }, items: [{ album_id: "x", title: "Lonerism", album_cover_url: null, artists: null, reason: "genre", fans: null, genre: null }] },
    { seed: { album_id: "a4", title: "Third", album_cover_url: null }, items: [{ album_id: "y", title: "Other", album_cover_url: null, artists: null, reason: "genre", fans: null, genre: null }] },
];

beforeEach(() => {
    state.rpc.mockClear();
    state.result = { data: raw, error: null };
    vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
});

describe("mapRecommendations", () => {
    it("maps rows, turns counts into numbers and drops seeds with nothing to recommend", () => {
        const rows = mapRecommendations(raw);
        expect(rows.map((r) => r.seed.albumId)).toEqual(["a1", "a3", "a4"]);
        expect(rows[0].items[0]).toEqual({ albumId: "c", title: "Stranger in the Alps", coverUrl: null, artists: "Phoebe Bridgers", reason: "fans", fans: 2, genre: null });
        expect(rows[0].items[1]).toMatchObject({ reason: "genre", fans: null, genre: "Indie" });
    });

    it("treats anything that is not a list as no recommendations", () => {
        expect(mapRecommendations(null)).toEqual([]);
        expect(mapRecommendations({})).toEqual([]);
        expect(mapRecommendations([{ nope: true }])).toEqual([]);
    });
});

describe("getAlbumRecommendations", () => {
    it("asks for the person's recommendations", async () => {
        const rows = await getAlbumRecommendations("u1", 6);
        expect(state.rpc).toHaveBeenCalledWith("get_album_recommendations", { p_user_id: "u1", p_per_seed: 6 });
        expect(rows).toHaveLength(3);
    });

    it("returns nothing, rather than throwing, when it fails", async () => {
        state.result = { data: null, error: { message: "boom" } };
        expect(await getAlbumRecommendations("u1")).toEqual([]);
    });
});

describe("recommendationNote", () => {
    it("says how many fans of the seed loved it", () => {
        expect(recommendationNote({ reason: "fans", fans: 1, genre: null }, "Punisher")).toBe("1 fan of Punisher loved this");
        expect(recommendationNote({ reason: "fans", fans: 3, genre: null }, "Punisher")).toBe("3 fans of Punisher loved this");
    });

    it("falls back to the genre, then to a plain line, and never claims fans it does not have", () => {
        expect(recommendationNote({ reason: "genre", fans: null, genre: "Indie" }, "Punisher")).toBe("Indie, like Punisher");
        expect(recommendationNote({ reason: "genre", fans: null, genre: null }, "Punisher")).toBe("Like Punisher");
        expect(recommendationNote({ reason: "fans", fans: 0, genre: null }, "Punisher")).toBe("Like Punisher");
    });
});

describe("Recommendations", () => {
    const renderIt = () => render(createElement(MemoryRouter, null, createElement(Recommendations, { userId: "u1" })));

    it("shows up to two rows, each headed by the album that led to it, with links to the albums", async () => {
        renderIt();
        expect(await screen.findByRole("link", { name: "Punisher" })).toHaveProperty("pathname", "/album/a1");
        expect(screen.getByRole("link", { name: "Currents" })).toBeTruthy();
        expect(screen.queryByRole("link", { name: "Third" })).toBeNull();
        expect(screen.getByText("2 fans of Punisher loved this")).toBeTruthy();
        expect(screen.getByText("Indie, like Punisher")).toBeTruthy();
        expect(screen.getByRole("link", { name: /Stranger in the Alps/ })).toHaveProperty("pathname", "/album/c");
    });

    it("renders nothing when there is nothing to recommend", async () => {
        state.result = { data: [], error: null };
        const { container } = renderIt();
        await waitFor(() => expect(state.rpc).toHaveBeenCalled());
        expect(container.querySelector("section")).toBeNull();
    });
});
