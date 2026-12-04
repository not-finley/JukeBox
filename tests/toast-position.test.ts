// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ track: null as null | { songId: string } }));
vi.mock("@/context/PlayerContext", () => ({ usePlayerContext: () => ({ currentTrack: state.track }) }));
vi.mock("@/components/shared/PreviewPlayer", () => ({ PreviewPlayer: () => createElement("div", null, "the player") }));

import { ToastProvider, ToastViewport } from "@/components/ui/toast";
import PlayerDock from "@/components/shared/PlayerDock";

const observers: { callback: () => void; disconnect: () => void }[] = [];

beforeEach(() => {
    state.track = null;
    observers.length = 0;
    vi.stubGlobal(
        "ResizeObserver",
        class {
            disconnect = vi.fn();
            constructor(public callback: () => void) {
                observers.push(this as never);
            }
            observe() {}
        },
    );
});

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    document.documentElement.style.removeProperty("--player-reach");
});

describe("toast position", () => {
    it("sits along the bottom on a phone, above the player or the bottom bar, never at the top", () => {
        render(createElement(ToastProvider, null, createElement(ToastViewport)));
        const viewport = document.querySelector("ol")!;
        expect(viewport.className).toContain("bottom-[var(--player-reach,var(--bottombar-reach,var(--safe-bottom,0px)))]");
        expect(viewport.className).not.toMatch(/(^|\s)top-0(\s|$)/);
    });

    it("goes back to the bottom right from the md breakpoint, where there is no bottom bar", () => {
        render(createElement(ToastProvider, null, createElement(ToastViewport)));
        const viewport = document.querySelector("ol")!;
        expect(viewport.className).toContain("md:bottom-0");
        expect(viewport.className).toContain("md:right-0");
        expect(viewport.className).toContain("md:max-w-[420px]");
    });
});

describe("player reach (what toasts sit above)", () => {
    const stubDock = (top: number) => {
        Object.defineProperty(window, "innerHeight", { value: 640, configurable: true });
        vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ top } as DOMRect);
    };

    it("is published while something is playing", () => {
        stubDock(469); // the player's top edge, 171px above the bottom of a 640px screen
        state.track = { songId: "s1" };
        render(createElement(PlayerDock));
        expect(document.documentElement.style.getPropertyValue("--player-reach")).toBe("171px");
    });

    it("follows the player when it resizes, and is removed when it goes away", () => {
        stubDock(469);
        state.track = { songId: "s1" };
        const { unmount } = render(createElement(PlayerDock));

        stubDock(440);
        observers[0].callback();
        expect(document.documentElement.style.getPropertyValue("--player-reach")).toBe("200px");

        unmount();
        expect(observers[0].disconnect).toHaveBeenCalled();
        expect(document.documentElement.style.getPropertyValue("--player-reach")).toBe("");
    });

    it("is not set when nothing is playing, so toasts fall back to the bottom bar", () => {
        stubDock(469);
        render(createElement(PlayerDock));
        expect(document.documentElement.style.getPropertyValue("--player-reach")).toBe("");
    });
});
