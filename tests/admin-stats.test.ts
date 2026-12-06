// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
    admin: true,
    rpc: { data: null as unknown, error: null as unknown },
    taste: { data: null as unknown, error: null as unknown },
    calls: [] as [string, unknown][],
}));

vi.mock("@/lib/supabaseClient", () => ({
    supabase: {
        rpc: (name: string, args: unknown) => (state.calls.push([name, args]), Promise.resolve(name === "admin_taste_stats" ? state.taste : state.rpc)),
    },
}));
vi.mock("@/lib/AuthContext", () => ({ useUserContext: () => ({ user: { accountId: "u1" }, isAuthenticated: true }) }));
vi.mock("@/lib/supabase/api/moderation", () => ({ checkIsAdmin: () => Promise.resolve(state.admin) }));
vi.mock("@/components/shared/NotFound", () => ({ default: () => createElement("p", null, "Not found") }));

import AdminStats from "@/_root/pages/AdminStats";
import { getAdminStats, getTasteStats } from "@/lib/supabase/api/adminStats";

const sample = {
    days: 30,
    totals: { users: 120, album_listens: 400, song_listens: 100, reviews: 33, follows: 80, active_1d: 5, active_7d: 20, active_30d: 60 },
    daily: [
        { day: "2026-12-01", signups: 2, active: 4, listens: 9, reviews: 1, follows: 0 },
        { day: "2026-12-02", signups: 0, active: 3, listens: 5, reviews: 0, follows: 1 },
    ],
    cohort: { size: 40, came_back: 10, reviewed: 8, followed: 20 },
};

const tasteSample = {
    days: 30,
    coverage: { artists: 50, artists_with_genres: 20, genres: 12, listens: 100, listens_with_genre: 40 },
    top_artists: [{ artist_id: "a1", name: "Phoebe Bridgers", listens: 12, listeners: 5 }],
    rising_artists: [{ artist_id: "a2", name: "Rising Act", listens: 6, before: 1, change: 5 }],
    top_genres: [{ name: "indie rock", listens: 30, listeners: 9, artists: 4 }],
    rated_genres: [{ name: "folk", average: 4.25, ratings: 8 }],
};

afterEach(() => {
    state.taste = { data: null, error: null };
    cleanup();
    state.admin = true;
    state.rpc = { data: null, error: null };
    state.calls = [];
});

describe("admin stats", () => {
    it("asks the admin_stats function for the chosen number of days", async () => {
        state.rpc = { data: sample, error: null };
        expect(await getAdminStats(90)).toEqual(sample);
        expect(state.calls).toEqual([["admin_stats", { p_days: 90 }]]);
    });

    it("throws when the function refuses", async () => {
        state.rpc = { data: null, error: { message: "not allowed" } };
        await expect(getAdminStats(30)).rejects.toBeTruthy();
    });

    it("shows totals and first-week percentages to an admin", async () => {
        state.rpc = { data: sample, error: null };
        render(createElement(AdminStats));
        expect(await screen.findByText("120")).toBeTruthy();
        expect(screen.getByText("500")).toBeTruthy(); // album plus song listens
        expect(screen.getByText("25%")).toBeTruthy(); // 10 of 40 came back
        expect(screen.getByText("50%")).toBeTruthy(); // 20 of 40 followed someone
    });

    it("looks like a missing page to anyone else, and never asks for the numbers", async () => {
        state.admin = false;
        render(createElement(AdminStats));
        expect(await screen.findByText("Not found")).toBeTruthy();
        expect(state.calls).toHaveLength(0);
    });

    it("explains the likely cause when the numbers can't load", async () => {
        state.rpc = { data: null, error: { message: "function not found" } };
        vi.spyOn(console, "error").mockImplementation(() => {});
        render(createElement(AdminStats));
        await waitFor(() => expect(screen.getByText(/migration has been run/)).toBeTruthy());
    });

    it("asks admin_taste_stats for the chosen number of days", async () => {
        state.taste = { data: tasteSample, error: null };
        expect(await getTasteStats(7)).toEqual(tasteSample);
        expect(state.calls).toEqual([["admin_taste_stats", { p_days: 7 }]]);
    });

    it("shows top artists, rising artists and genres, and warns when genres are patchy", async () => {
        state.rpc = { data: sample, error: null };
        state.taste = { data: tasteSample, error: null };
        render(createElement(AdminStats));
        expect(await screen.findByText("Phoebe Bridgers")).toBeTruthy();
        expect(screen.getByText("Rising Act")).toBeTruthy();
        expect(screen.getByText("+5 (1 → 6)")).toBeTruthy();
        expect(screen.getByText("indie rock")).toBeTruthy();
        expect(screen.getByText("4.25 · 8 ratings")).toBeTruthy();
        expect(screen.getByText(/covers 40%/)).toBeTruthy();
        expect(screen.getByText(/run the backfill script/)).toBeTruthy();
    });

    it("still shows the main numbers when the artist and genre migration hasn't been run", async () => {
        state.rpc = { data: sample, error: null };
        state.taste = { data: null, error: { message: "function not found" } };
        vi.spyOn(console, "error").mockImplementation(() => {});
        render(createElement(AdminStats));
        expect(await screen.findByText("120")).toBeTruthy();
        await waitFor(() => expect(screen.getByText(/genre_artist_stats migration/)).toBeTruthy());
    });
});
