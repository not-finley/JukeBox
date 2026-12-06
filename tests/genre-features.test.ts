// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { createElement } from "react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
    linked: [] as { artist_id: string }[],
    genreRows: [] as { genres: { name: string } | null }[],
    rpc: vi.fn(),
    rpcResult: { data: null as unknown, error: null as unknown },
    spotify: new Map<string, string[]>(),
}));

vi.mock("@/lib/supabaseClient", () => {
    const query = (table: string) => {
        const chain: Record<string, unknown> = {};
        chain.select = () => chain;
        chain.in = () => Promise.resolve({ data: table === "artist_genres" && state.genreRows.length ? state.genreRows : state.linked, error: null });
        return chain;
    };
    return {
        supabase: {
            from: query,
            rpc: (name: string, args: unknown) => (state.rpc(name, args), Promise.resolve(state.rpcResult)),
        },
    };
});
vi.mock("@/lib/integrations/spotify", () => ({
    getSpotifyToken: () => Promise.resolve("token"),
    getArtistGenres: () => Promise.resolve(state.spotify),
}));

import { saveGenresForArtists } from "@/lib/supabase/api/catalog/artistGenres";
import { getGenresForArtists, getUserTaste } from "@/lib/supabase/api/genres";
import GenreChips from "@/components/shared/GenreChips";
import TasteCard from "@/components/profile/TasteCard";
import Genre from "@/_root/pages/Genre";

beforeEach(() => {
    state.linked = [];
    state.genreRows = [];
    state.rpc.mockClear();
    state.rpcResult = { data: null, error: null };
    state.spotify = new Map();
});
afterEach(cleanup);

describe("saving genres when artists are added", () => {
    it("saves Spotify's genres for artists that have none", async () => {
        state.spotify = new Map([["a1", ["indie rock"]], ["a2", []]]);
        await saveGenresForArtists(["a1", "a2"]);
        expect(state.rpc).toHaveBeenCalledTimes(1);
        expect(state.rpc).toHaveBeenCalledWith("set_artist_genres", { p_artist_id: "a1", p_genres: ["indie rock"] });
    });

    it("leaves artists that already have genres alone, and does not ask twice in one session", async () => {
        state.linked = [{ artist_id: "b1" }];
        state.spotify = new Map([["b1", ["pop"]]]);
        await saveGenresForArtists(["b1"]);
        await saveGenresForArtists(["b1"]);
        expect(state.rpc).not.toHaveBeenCalled();
    });

    it("never throws", async () => {
        state.rpcResult = { data: null, error: { message: "boom" } };
        state.spotify = new Map([["c1", ["rock"]]]);
        vi.spyOn(console, "error").mockImplementation(() => {});
        await expect(saveGenresForArtists(["c1"])).resolves.toBeUndefined();
    });
});

describe("genre helpers", () => {
    it("asks for the genres of the artists, once each", async () => {
        state.rpcResult = { data: ["indie rock", "folk"], error: null };
        expect(await getGenresForArtists(["a1", "a2", "a1"], 4)).toEqual(["indie rock", "folk"]);
        expect(state.rpc).toHaveBeenCalledWith("get_genres_for_artists", { p_artist_ids: ["a1", "a2"], p_limit: 4 });
    });

    it("shows no chips rather than failing when genres can't load", async () => {
        state.rpcResult = { data: null, error: { message: "missing" } };
        vi.spyOn(console, "error").mockImplementation(() => {});
        expect(await getGenresForArtists(["a1"])).toEqual([]);
    });

    it("returns nothing for no artists without asking", async () => {
        expect(await getGenresForArtists([])).toEqual([]);
    });

    it("gives null when taste can't load", async () => {
        state.rpcResult = { data: null, error: { message: "missing" } };
        vi.spyOn(console, "error").mockImplementation(() => {});
        expect(await getUserTaste("u1")).toBeNull();
    });
});

const taste = (withGenre: number) => ({
    total: 20,
    with_genre: withGenre,
    genres: [{ name: "indie rock", listens: 6 }, { name: "folk", listens: 3 }],
    artists: [{ artist_id: "a1", name: "Phoebe Bridgers", image_url: null, listens: 4 }],
});

describe("genre UI", () => {
    it("links each chip to its genre page", () => {
        render(createElement(MemoryRouter, null, createElement(GenreChips, { genres: ["indie rock"] })));
        expect(screen.getByRole("link", { name: "indie rock" }).getAttribute("href")).toBe("/genre/indie%20rock");
    });

    it("shows taste once there are enough listens with a genre", async () => {
        state.rpcResult = { data: taste(9), error: null };
        render(createElement(MemoryRouter, null, createElement(TasteCard, { userId: "u1", isCurrentUser: false, username: "sam" })));
        expect(await screen.findByText("sam's taste")).toBeTruthy();
        expect(screen.getByText("67%")).toBeTruthy(); // 6 of 9
        expect(screen.getByText("Phoebe Bridgers")).toBeTruthy();
    });

    it("shows nothing when there is too little to say", async () => {
        state.rpcResult = { data: taste(3), error: null };
        const { container } = render(createElement(MemoryRouter, null, createElement(TasteCard, { userId: "u1", isCurrentUser: true, username: "me" })));
        await waitFor(() => expect(state.rpc).toHaveBeenCalled());
        expect(container.textContent).toBe("");
    });

    it("shows the albums and artists on a genre page", async () => {
        state.rpcResult = {
            data: {
                name: "indie rock", artist_count: 2,
                artists: [{ artist_id: "a1", name: "Phoebe Bridgers", image_url: null, listens: 4 }],
                albums: [{ album_id: "al1", title: "Punisher", album_cover_url: null, artists: "Phoebe Bridgers", listens: 3 }],
            },
            error: null,
        };
        const routes = createElement(Routes, null, createElement(Route, { path: "/genre/:name", element: createElement(Genre) }));
        render(createElement(MemoryRouter, { initialEntries: ["/genre/indie%20rock"] }, routes));
        expect(await screen.findByText("Punisher")).toBeTruthy();
        expect(state.rpc).toHaveBeenCalledWith("get_genre_overview", { p_genre: "indie rock" });
    });
});
