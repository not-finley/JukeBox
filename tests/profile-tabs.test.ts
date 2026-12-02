// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createElement } from "react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({
    getListenedWithLimit: vi.fn(),
    getRatedWithLimit: vi.fn(),
    getReviewedWithLimit: vi.fn(),
    getPlaylists: vi.fn(),
}));
vi.mock("@/lib/supabase/api", () => api);

import ListensTab from "@/components/profile/ListensTab";
import RatingsTab from "@/components/profile/RatingsTab";
import ReviewsTab from "@/components/profile/ReviewsTab";

const albums = (count: number, from = 0) =>
    Array.from({ length: count }, (_, i) => ({
        type: "album" as const,
        id: `a${from + i}`,
        name: `Album ${from + i}`,
        album_cover_url: null,
        listen_date: "2026-12-01T00:00:00Z",
    }));

const renderIn = (component: Parameters<typeof createElement>[0], props: Record<string, unknown>) =>
    render(createElement(MemoryRouter, null, createElement(component, props)));

const base = { userId: "u1", username: "maya", isCurrentUser: false };

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
});

describe("profile Listens tab", () => {
    it("loads one page, not everything, and shows more on request", async () => {
        api.getListenedWithLimit.mockResolvedValueOnce(albums(24)).mockResolvedValueOnce(albums(5, 24));
        renderIn(ListensTab, { ...base, editing: false, topFive: [], onTogglePick: vi.fn() });

        await screen.findByText("Album 0");
        expect(api.getListenedWithLimit).toHaveBeenCalledTimes(1);
        expect(api.getListenedWithLimit).toHaveBeenCalledWith("u1", 24, 0, "newest", "all");

        fireEvent.click(screen.getByRole("button", { name: "Show more" }));
        await screen.findByText("Album 28");
        expect(api.getListenedWithLimit).toHaveBeenLastCalledWith("u1", 24, 24, "newest", "all");
        expect(screen.queryByRole("button", { name: "Show more" })).toBeNull();
    });

    it("shows when each thing was listened to", async () => {
        api.getListenedWithLimit.mockResolvedValue([
            { type: "song", id: "s1", name: "Motion Sickness", album_cover_url: null, listen_date: "2026-12-02T12:00:00Z" },
        ]);
        renderIn(ListensTab, { ...base, editing: false, topFive: [], onTogglePick: vi.fn() });
        await screen.findByText("Motion Sickness");
        expect(screen.getByText(/Song • Dec 2, 2026/)).toBeTruthy();
    });

    it("keeps the list on screen while switching filters", async () => {
        let release: (rows: unknown[]) => void = () => {};
        api.getListenedWithLimit.mockResolvedValueOnce(albums(2)).mockImplementationOnce(() => new Promise((resolve) => (release = resolve)));
        renderIn(ListensTab, { ...base, editing: false, topFive: [], onTogglePick: vi.fn() });
        await screen.findByText("Album 0");

        fireEvent.click(screen.getByRole("button", { name: "Songs" }));
        await waitFor(() => expect(api.getListenedWithLimit).toHaveBeenCalledTimes(2));
        expect(screen.getByText("Album 0")).toBeTruthy(); // still there, not a blank skeleton

        release([{ type: "song", id: "s1", name: "A Song", album_cover_url: null, listen_date: "2026-12-01T00:00:00Z" }]);
        await screen.findByText("A Song");
        expect(screen.queryByText("Album 0")).toBeNull();
    });

    it("has no Show more when everything fit on the first page", async () => {
        api.getListenedWithLimit.mockResolvedValue(albums(3));
        renderIn(ListensTab, { ...base, editing: false, topFive: [], onTogglePick: vi.fn() });
        await screen.findByText("Album 2");
        expect(screen.queryByRole("button", { name: "Show more" })).toBeNull();
    });

    it("says who hasn't listened to anything when empty", async () => {
        api.getListenedWithLimit.mockResolvedValue([]);
        renderIn(ListensTab, { ...base, editing: false, topFive: [], onTogglePick: vi.fn() });
        await screen.findByText("maya hasn't listened to anything yet.");
    });

    it("filters by type through the server", async () => {
        api.getListenedWithLimit.mockResolvedValue(albums(2));
        renderIn(ListensTab, { ...base, editing: false, topFive: [], onTogglePick: vi.fn() });
        await screen.findByText("Album 0");

        fireEvent.click(screen.getByRole("button", { name: "Songs" }));
        await waitFor(() => expect(api.getListenedWithLimit).toHaveBeenLastCalledWith("u1", 24, 0, "newest", "song"));
    });

    it("lists only albums while editing, because songs cannot be favourites", async () => {
        api.getListenedWithLimit.mockResolvedValue(albums(2));
        const onTogglePick = vi.fn();
        renderIn(ListensTab, { ...base, isCurrentUser: true, editing: true, topFive: [{ id: "a1" }], onTogglePick });
        await screen.findByText("Album 0");

        expect(api.getListenedWithLimit).toHaveBeenCalledWith("u1", 24, 0, "newest", "album");
        expect(screen.queryByRole("button", { name: "Songs" })).toBeNull();
        fireEvent.click(screen.getByText("Album 0"));
        expect(onTogglePick).toHaveBeenCalledWith(expect.objectContaining({ id: "a0" }));
    });
});

describe("profile Ratings and Reviews tabs", () => {
    it("ratings sort through the server", async () => {
        api.getRatedWithLimit.mockResolvedValue([
            { type: "album", id: "a1", title: "OK Computer", rating: 4.5, rating_date: "2026-12-01T00:00:00Z", album_cover_url: null },
        ]);
        renderIn(RatingsTab, base);
        await screen.findByText("OK Computer");
        expect(screen.getByText("4.5")).toBeTruthy();

        fireEvent.click(screen.getByRole("button", { name: "Highest" }));
        await waitFor(() => expect(api.getRatedWithLimit).toHaveBeenLastCalledWith("u1", 24, 0, "rating", "all"));
    });

    it("a review card has one link to the review and one to the album, not links inside links", async () => {
        api.getReviewedWithLimit.mockResolvedValue([
            { reviewId: "r1", id: "a1", type: "album", name: "OK Computer", title: "Perfect", text: "Still great.", rating: 5, likes: 2, createdAt: "2026-12-01T00:00:00Z", album_cover_url: null },
        ]);
        const { container } = renderIn(ReviewsTab, base);
        await screen.findByText("Still great.");

        const links = [...container.querySelectorAll("a")].map((a) => a.getAttribute("href"));
        expect(links.sort()).toEqual(["/album/a1", "/review/r1"]);
        expect(container.querySelector("a a")).toBeNull();
    });

    it("says so when there are no reviews", async () => {
        api.getReviewedWithLimit.mockResolvedValue([]);
        renderIn(ReviewsTab, { ...base, isCurrentUser: true });
        await screen.findByText("You haven't written any reviews yet.");
    });
});
