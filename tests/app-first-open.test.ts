// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { createElement } from "react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ native: false, auth: { isAuthenticated: false, isLoading: false } }));
vi.mock("@capacitor/core", () => ({ Capacitor: { isNativePlatform: () => state.native } }));
vi.mock("@/lib/AuthContext", () => ({ useUserContext: () => state.auth }));
vi.mock("@/_info/About", () => ({ default: () => createElement("p", null, "marketing page") }));

import LandingRedirect from "@/_info/LandingRedirect";
import Footer from "@/components/shared/Footer";

afterEach(() => {
    cleanup();
    state.native = false;
    state.auth = { isAuthenticated: false, isLoading: false };
});

const openRoot = () =>
    render(
        createElement(
            MemoryRouter,
            { initialEntries: ["/"] },
            createElement(
                Routes,
                null,
                createElement(Route, { index: true, element: createElement(LandingRedirect) }),
                createElement(Route, { path: "/auth-select", element: createElement("p", null, "sign in screen") }),
                createElement(Route, { path: "/home", element: createElement("p", null, "home feed") }),
            ),
        ),
    );

describe("first open", () => {
    it("shows the marketing page in a browser", () => {
        openRoot();
        expect(screen.getByText("marketing page")).toBeTruthy();
    });

    it("goes straight to signing in inside the app", () => {
        state.native = true;
        openRoot();
        expect(screen.getByText("sign in screen")).toBeTruthy();
        expect(screen.queryByText("marketing page")).toBeNull();
    });

    it("opens the home feed for a signed-in person, in the app or a browser", () => {
        state.auth = { isAuthenticated: true, isLoading: false };
        state.native = true;
        openRoot();
        expect(screen.getByText("home feed")).toBeTruthy();
    });

    it("waits while the session loads instead of flashing a screen", () => {
        state.native = true;
        state.auth = { isAuthenticated: false, isLoading: true };
        openRoot();
        expect(screen.getByText("Loading...")).toBeTruthy();
        expect(screen.queryByText("sign in screen")).toBeNull();
    });
});

describe("footer", () => {
    const renderFooter = () => render(createElement(MemoryRouter, null, createElement(Footer)));

    it("has the full website links in a browser", () => {
        renderFooter();
        for (const name of ["Sign Up", "About", "Privacy", "Contact", "Support"]) expect(screen.getByText(name)).toBeTruthy();
    });

    it("keeps only Privacy and Contact in the app: no marketing page, sign-up prompt or donation link", () => {
        state.native = true;
        renderFooter();
        expect(screen.getByText("Privacy")).toBeTruthy();
        expect(screen.getByText("Contact")).toBeTruthy();
        for (const name of ["Sign Up", "About", "Support"]) expect(screen.queryByText(name)).toBeNull();
    });
});
