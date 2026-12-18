// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/AuthContext", () => ({ useUserContext: () => ({ isAuthenticated: true, user: { accountId: "me" } }) }));
vi.mock("@/components/shared/AuthModal", () => ({ default: () => null }));
vi.mock("@/components/shared/LogEntryModal", () => ({ default: () => null }));

import { isNavActive } from "@/constants";
import Bottombar from "@/components/shared/Bottombar";
import RatingChip from "@/components/shared/RatingChip";

afterEach(cleanup);

describe("navigation", () => {
    it("keeps a tab highlighted on its sub-pages, but not on look-alike routes", () => {
        expect(isNavActive("/library", "/library")).toBe(true);
        expect(isNavActive("/library/reviews", "/library")).toBe(true);
        expect(isNavActive("/libraryx", "/library")).toBe(false);
        expect(isNavActive("/home", "/library")).toBe(false);
    });

    it("labels every bottom-bar tab and marks the current one", () => {
        render(createElement(MemoryRouter, { initialEntries: ["/library/ratings"] }, createElement(Bottombar)));
        for (const label of ["Home", "Search", "Trending", "Library"]) expect(screen.getByText(label)).toBeTruthy();
        expect(screen.getByRole("link", { name: "Library" }).getAttribute("aria-current")).toBe("page");
        expect(screen.getByRole("link", { name: "Home" }).getAttribute("aria-current")).toBeNull();
        expect(screen.getByRole("button", { name: "Log music" })).toBeTruthy();
    });
});

describe("rating chip", () => {
    it("shows whole and half ratings compactly, with a readable label", () => {
        render(createElement("div", null, createElement(RatingChip, { rating: 4 }), createElement(RatingChip, { rating: 3.5 })));
        expect(screen.getByRole("img", { name: "Rated 4 out of 5" }).textContent).toBe("4");
        expect(screen.getByRole("img", { name: "Rated 3.5 out of 5" }).textContent).toBe("3.5");
    });
});

describe("type scale", () => {
    const files = (dir: string): string[] =>
        readdirSync(dir).flatMap((name) => {
            const path = join(dir, name);
            return statSync(path).isDirectory() ? files(path) : /\.(tsx|css)$/.test(name) ? [path] : [];
        });

    it("uses no text smaller than 12px", () => {
        const offenders = files(join(process.cwd(), "src")).filter((file) =>
            /text-\[(?:[1-9]|1[01])px\]/.test(readFileSync(file, "utf8")),
        );
        expect(offenders).toEqual([]);
    });
});
