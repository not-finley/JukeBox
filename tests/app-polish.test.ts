// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createElement } from "react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
    native: false,
    signedIn: false,
    toast: vi.fn(),
    rateAlbum: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@capacitor/core", () => ({ Capacitor: { isNativePlatform: () => state.native } }));
vi.mock("@/lib/AuthContext", () => ({ useUserContext: () => ({ user: { accountId: "me" }, isAuthenticated: state.signedIn }) }));
vi.mock("@/lib/react-query/queriesAndMutations", () => ({ useSignOutAccount: () => ({ mutate: vi.fn() }) }));
vi.mock("@/hooks/use-toast", () => ({ toast: state.toast, useToast: () => ({ toast: state.toast }) }));
vi.mock("@/lib/integrations/spotify", () => ({
    getSpotifyToken: vi.fn().mockResolvedValue("token"),
    SpotifyTrackById: vi.fn(),
    searchSpotify: vi.fn().mockResolvedValue({
        sorted: [{ id: "al1", type: "album", title: "Stranger in the Alps", album_cover_url: "", artists: [{ name: "Phoebe Bridgers" }] }],
    }),
}));
vi.mock("@/lib/supabase/api", () => ({
    addUpdateRatingAlbum: state.rateAlbum,
    addUpdateRatingSong: vi.fn(),
    addAlbumComplex: vi.fn().mockResolvedValue(undefined),
    addSongToDatabase: vi.fn(),
    addReviewAlbum: vi.fn(),
    addReviewSong: vi.fn(),
}));

import LogEntryModal from "@/components/shared/LogEntryModal";
import InfoHeader from "@/_info/InfoHeader";

const scrollTo = vi.fn();

beforeEach(() => {
    Object.defineProperty(window, "scrollY", { value: 500, configurable: true });
    window.scrollTo = scrollTo as unknown as typeof window.scrollTo;
    Element.prototype.scrollIntoView = vi.fn();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ json: async () => ({}) }));
});

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
    state.native = false;
    state.signedIn = false;
    document.body.removeAttribute("style");
});

const modal = (isOpen: boolean, onClose = vi.fn()) => createElement(LogEntryModal, { isOpen, onClose });

const searchAndPick = async () => {
    fireEvent.change(screen.getByPlaceholderText("Search songs or albums..."), { target: { value: "phoebe" } });
    fireEvent.click(await screen.findByText("Stranger in the Alps", undefined, { timeout: 2000 }));
};

describe("quick log", () => {
    it("keeps the page where it was while open, and puts it back on close", () => {
        const { rerender } = render(modal(true));
        expect(document.body.style.position).toBe("fixed");
        expect(document.body.style.top).toBe("-500px");

        rerender(modal(false));
        expect(document.body.style.position).toBe("");
        expect(document.body.style.top).toBe("");
        expect(scrollTo).toHaveBeenCalledWith({ top: 500, behavior: "instant" });
    });

    it("opens empty again after something was picked", async () => {
        const { rerender } = render(modal(true));
        await searchAndPick();
        expect(screen.getByText("Phoebe Bridgers")).toBeTruthy();
        expect(screen.queryByPlaceholderText("Search songs or albums...")).toBeNull();

        rerender(modal(false));
        rerender(modal(true));
        expect(screen.getByPlaceholderText("Search songs or albums...")).toBeTruthy();
        expect(screen.queryByText("Phoebe Bridgers")).toBeNull();
    });

    it("tells you it worked and closes", async () => {
        const onClose = vi.fn();
        render(modal(true, onClose));
        await searchAndPick();

        // Rating stars are the only buttons with the star masks: click the 4th at its right edge for a full star.
        const stars = screen.getAllByRole("img", { name: "star-empty" }).map((el) => el.closest("button")!);
        const fourth = stars[3];
        fireEvent.click(fourth, { clientX: 10_000 });
        fireEvent.click(screen.getByRole("button", { name: /log entry/i }));

        await waitFor(() => expect(onClose).toHaveBeenCalled());
        expect(state.rateAlbum).toHaveBeenCalledWith("al1", "me", expect.any(Number));
        expect(state.toast).toHaveBeenCalledWith(expect.objectContaining({ title: "Logged" }));
    });

    it("explains what to do before anything is picked, without hiding the rest", () => {
        render(modal(true));
        expect(screen.getByText("Pick a song or album, then rate it.")).toBeTruthy();
        expect(screen.getByText("Your Rating")).toBeTruthy();
    });
});

describe("info header (privacy and about)", () => {
    const header = () => render(createElement(MemoryRouter, null, createElement(InfoHeader)));

    it("leaves room for the status bar and keeps the website buttons in a browser", () => {
        header();
        expect(document.querySelector("header")!.className).toContain("pt-safe");
        expect(screen.getByText("Join free")).toBeTruthy();
    });

    it("is a plain back header inside the app, with room for the status bar", () => {
        state.native = true;
        header();
        expect(document.querySelector("header")!.className).toContain("pt-safe");
        expect(screen.getByRole("button", { name: "Back" })).toBeTruthy();
        expect(screen.queryByText("Join free")).toBeNull();
        expect(screen.queryByText("Sign In")).toBeNull();
    });
});
