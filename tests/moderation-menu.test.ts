// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createElement } from "react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => ({ value: { user: { accountId: "me" }, isAuthenticated: true } }));
vi.mock("@/lib/AuthContext", () => ({ useUserContext: () => auth.value }));

const api = vi.hoisted(() => ({
    reportContent: vi.fn().mockResolvedValue(true),
    blockUser: vi.fn().mockResolvedValue(true),
    unblockUser: vi.fn(),
    getBlockedIds: vi.fn().mockResolvedValue([]),
    REPORT_REASONS: ["Spam or advertising", "Harassment or bullying", "Something else"],
}));
vi.mock("@/lib/supabase/api", () => api);
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: vi.fn() }) }));
vi.mock("@/components/shared/AuthModal", () => ({ default: () => null }));

import ModerationMenu from "@/components/shared/ModerationMenu";
import { resetBlockedUsers } from "@/lib/blockedUsers";

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    auth.value = { user: { accountId: "me" }, isAuthenticated: true };
    resetBlockedUsers();
});

const renderMenu = (reportedUserId = "u2") =>
    render(
        createElement(
            MemoryRouter,
            null,
            createElement(ModerationMenu, { targetType: "comment", targetId: "c1", reportedUserId, username: "maya", snapshot: "rude words" }),
        ),
    );

const menu = () => screen.getByRole("menu", { hidden: true });

describe("moderation menu", () => {
    it("starts closed and opens from the more button", () => {
        renderMenu();
        const trigger = screen.getByRole("button", { name: "More actions" });
        expect(menu().hasAttribute("hidden")).toBe(true);
        expect(trigger.getAttribute("aria-expanded")).toBe("false");

        fireEvent.click(trigger);
        expect(menu().hasAttribute("hidden")).toBe(false);
        expect(trigger.getAttribute("aria-expanded")).toBe("true");
    });

    it("closes on Escape and on a tap elsewhere", () => {
        renderMenu();
        const trigger = screen.getByRole("button", { name: "More actions" });

        fireEvent.click(trigger);
        fireEvent.keyDown(document, { key: "Escape" });
        expect(menu().hasAttribute("hidden")).toBe(true);

        fireEvent.click(trigger);
        fireEvent.pointerDown(document.body);
        expect(menu().hasAttribute("hidden")).toBe(true);
    });

    it("shows nothing at all for your own content", () => {
        renderMenu("me");
        expect(screen.queryByRole("button", { name: "More actions" })).toBeNull();
    });

    it("closes the menu when Report is chosen, and the report form still opens and sends", async () => {
        renderMenu();
        fireEvent.click(screen.getByRole("button", { name: "More actions" }));
        fireEvent.click(screen.getByRole("button", { name: "Report comment" }));

        expect(menu().hasAttribute("hidden")).toBe(true);
        fireEvent.click(await screen.findByRole("button", { name: "Send report" }));
        await waitFor(() => expect(api.reportContent).toHaveBeenCalledWith(expect.objectContaining({ targetType: "comment", targetId: "c1", reportedUserId: "u2", snapshot: "rude words" })));
    });

    it("keeps the menu open for Block's confirmation, then closes once blocked", async () => {
        renderMenu();
        fireEvent.click(screen.getByRole("button", { name: "More actions" }));
        fireEvent.click(screen.getByRole("button", { name: "Block maya" }));

        expect(menu().hasAttribute("hidden")).toBe(false);
        expect(screen.getByText("Block @maya?")).toBeTruthy();
        expect(api.blockUser).not.toHaveBeenCalled();

        fireEvent.click(screen.getByRole("button", { name: "Block" }));
        await waitFor(() => expect(api.blockUser).toHaveBeenCalledWith("me", "u2"));
        await waitFor(() => expect(menu().hasAttribute("hidden")).toBe(true));
    });
});
