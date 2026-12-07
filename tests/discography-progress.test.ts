// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createElement } from "react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
    signedIn: true,
    listened: new Set<string>(),
    queued: new Set<string>(),
    toast: vi.fn(),
    ensure: vi.fn(),
    add: vi.fn(),
    remove: vi.fn(),
}));

const album = (albumId: string, title: string, album_type: string, release_date: string) => ({
    albumId, title, album_type, release_date, artists: [], tracks: [{ songId: "t", title: "Track" }], isLoaded: true, spotify_url: "", album_cover_url: "",
});

vi.mock("@/lib/AuthContext", () => ({
    useUserContext: () => ({ user: { accountId: "me" }, isAuthenticated: state.signedIn }),
}));
vi.mock("@/hooks/use-toast", () => ({ toast: state.toast, useToast: () => ({ toast: state.toast }) }));
vi.mock("@/components/shared/AuthModal", () => ({ default: ({ isOpen }: { isOpen: boolean }) => (isOpen ? createElement("p", null, "Sign in please") : null) }));
vi.mock("@/lib/discography", () => ({
    loadDiscography: () => Promise.resolve([
        album("a1", "First LP", "album", "2020-01-01"),
        album("a2", "Second LP", "album", "2018-01-01"),
        album("a3", "Third LP", "album", "2016-01-01"),
        album("s1", "A Single", "single", "2019-01-01"),
    ]),
}));
vi.mock("@/lib/supabase/api", () => ({
    getListenedAlbumIds: () => Promise.resolve(state.listened),
    getListenNextIds: () => Promise.resolve(state.queued),
    ensureAlbumInDatabase: (...args: unknown[]) => state.ensure(...args),
    addToListenNext: (...args: unknown[]) => state.add(...args),
    removeFromListenNext: (...args: unknown[]) => state.remove(...args),
}));

import Discography from "@/_root/pages/Discography";

const renderPage = () =>
    render(createElement(MemoryRouter, { initialEntries: ["/artist/x/discography"] },
        createElement(Routes, null, createElement(Route, { path: "/artist/:id/discography", element: createElement(Discography) }))));

beforeEach(() => {
    // jsdom has no IntersectionObserver, which each release row uses to load its tracks. Tracks are already loaded here.
    vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } });
    state.signedIn = true;
    state.listened = new Set(["a1"]);
    state.queued = new Set();
    state.toast.mockClear();
    state.ensure.mockReset().mockResolvedValue(true);
    state.add.mockReset().mockResolvedValue({ status: "added" });
    state.remove.mockReset().mockResolvedValue(true);
    sessionStorage.clear();
});
afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

describe("discography progress and listen next", () => {
    it("shows how many albums have been listened to, counting albums only", async () => {
        renderPage();
        expect(await screen.findByText("You've listened to 1 of 3 albums.")).toBeTruthy();
    });

    it("hides what has been listened to when asked, and says when nothing is left", async () => {
        renderPage();
        fireEvent.click(await screen.findByRole("button", { name: /Not listened yet \(3\)/ }));
        expect(screen.queryByText("First LP")).toBeNull();
        expect(screen.getByText("Second LP")).toBeTruthy();
        expect(screen.getByText("A Single")).toBeTruthy();
    });

    it("offers Listen next only on releases that have not been listened to", async () => {
        renderPage();
        await screen.findByText("You've listened to 1 of 3 albums.");
        expect(screen.getAllByRole("button", { name: /Listen next/ })).toHaveLength(3);
        expect(screen.getByText("Listened")).toBeTruthy();
    });

    it("makes sure the album is saved before adding it to Listen next", async () => {
        renderPage();
        await screen.findByText("You've listened to 1 of 3 albums.");
        fireEvent.click(screen.getAllByRole("button", { name: /^Listen next$/ })[0]);
        await waitFor(() => expect(state.add).toHaveBeenCalledWith("me", "a2", "album"));
        expect(state.ensure).toHaveBeenCalledWith("a2");
        expect(state.ensure.mock.invocationCallOrder[0]).toBeLessThan(state.add.mock.invocationCallOrder[0]);
        expect(await screen.findByText("In Listen next")).toBeTruthy();
    });

    it("removes an album that is already in Listen next", async () => {
        state.queued = new Set(["a2"]);
        renderPage();
        fireEvent.click(await screen.findByRole("button", { name: /In Listen next/ }));
        await waitFor(() => expect(state.remove).toHaveBeenCalledWith("me", "a2"));
        expect(state.add).not.toHaveBeenCalled();
    });

    it("tells the person when it fails", async () => {
        state.ensure.mockResolvedValue(false);
        vi.spyOn(console, "error").mockImplementation(() => {});
        renderPage();
        await screen.findByText("You've listened to 1 of 3 albums.");
        fireEvent.click(screen.getAllByRole("button", { name: /^Listen next$/ })[0]);
        await waitFor(() => expect(state.toast).toHaveBeenCalledWith(expect.objectContaining({ title: "Couldn't update Listen next" })));
        expect(state.add).not.toHaveBeenCalled();
    });

    it("asks signed-out people to sign in, and shows no progress or filter", async () => {
        state.signedIn = false;
        renderPage();
        await screen.findByText("First LP");
        expect(screen.queryByText(/You've listened/)).toBeNull();
        expect(screen.queryByRole("button", { name: /Not listened yet/ })).toBeNull();
        fireEvent.click(screen.getAllByRole("button", { name: /Listen next/ })[0]);
        expect(await screen.findByText("Sign in please")).toBeTruthy();
    });
});
