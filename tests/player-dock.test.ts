// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { createElement } from "react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ track: null as null | { songId: string } }));

vi.mock("@/context/PlayerContext", () => ({ usePlayerContext: () => ({ currentTrack: state.track }) }));
vi.mock("@/components/shared/PreviewPlayer", () => ({ PreviewPlayer: () => createElement("div", null, "the player") }));
vi.mock("@/lib/AuthContext", () => ({ useUserContext: () => ({ isAuthenticated: true, user: { accountId: "me" } }) }));
vi.mock("@/components/shared/AuthModal", () => ({ default: () => null }));
vi.mock("@/components/shared/LogEntryModal", () => ({ default: () => null }));

import PlayerDock from "@/components/shared/PlayerDock";
import Bottombar from "@/components/shared/Bottombar";

const observers: { callback: () => void; observed: Element[]; disconnect: () => void }[] = [];

beforeEach(() => {
    state.track = null;
    observers.length = 0;
    vi.stubGlobal(
        "ResizeObserver",
        class {
            observed: Element[] = [];
            disconnect = vi.fn();
            constructor(public callback: () => void) {
                observers.push(this as never);
            }
            observe(element: Element) {
                this.observed.push(element);
            }
        },
    );
});

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    document.documentElement.style.removeProperty("--bottombar-reach");
});

describe("player dock", () => {
    it("shows nothing until something is playing", () => {
        const { container } = render(createElement(PlayerDock));
        expect(container.firstChild).toBeNull();
    });

    it("floats the player a little above the bottom bar's reach on a phone", () => {
        state.track = { songId: "s1" };
        render(createElement(PlayerDock));
        const dock = screen.getByText("the player").parentElement!.parentElement!;
        expect(dock.className).toContain("bottom-[calc(var(--bottombar-reach,4rem)+0.75rem)]");
        expect(dock.className).toContain("md:bottom-6");
        expect(dock.className).toContain("fixed");
    });
});

describe("bottom bar", () => {
    const renderBar = () => render(createElement(MemoryRouter, null, createElement(Bottombar)));

    // jsdom has no layout, so give the bar and the + button the sizes a phone would.
    const stubLayout = (barHeight: number, barTop: number, buttonTop: number) => {
        vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(barHeight);
        vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
            const isButton = this.tagName === "BUTTON" && this.className.includes("-top-10");
            return { top: isButton ? buttonTop : barTop } as DOMRect;
        });
    };

    it("publishes how far up it reaches, counting the + button that rises above it", () => {
        stubLayout(81, 559, 539); // a 81px bar (gesture area included) whose + button pokes 20px above it
        renderBar();
        expect(document.documentElement.style.getPropertyValue("--bottombar-reach")).toBe("101px");
    });

    it("grows the reach when the phone's gesture area is taller", () => {
        stubLayout(95, 545, 525);
        renderBar();
        expect(document.documentElement.style.getPropertyValue("--bottombar-reach")).toBe("115px");
    });

    it("measures again when the bar is resized, and cleans up when it goes away", () => {
        stubLayout(47, 593, 573);
        const { unmount } = renderBar();
        expect(document.documentElement.style.getPropertyValue("--bottombar-reach")).toBe("67px");

        stubLayout(81, 559, 539);
        observers[0].callback();
        expect(document.documentElement.style.getPropertyValue("--bottombar-reach")).toBe("101px");

        unmount();
        expect(observers[0].disconnect).toHaveBeenCalled();
        expect(document.documentElement.style.getPropertyValue("--bottombar-reach")).toBe("");
    });
});
