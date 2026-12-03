// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createElement } from "react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => ({ value: { user: { accountId: "me" }, isAuthenticated: true } }));
vi.mock("@/lib/AuthContext", () => ({ useUserContext: () => auth.value }));

const api = vi.hoisted(() => ({
    reportContent: vi.fn(),
    blockUser: vi.fn(),
    unblockUser: vi.fn(),
    getBlockedIds: vi.fn(),
    REPORT_REASONS: ["Spam or advertising", "Harassment or bullying", "Something else"],
}));
vi.mock("@/lib/supabase/api", () => api);
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: vi.fn() }) }));
vi.mock("@/components/shared/AuthModal", () => ({
    default: ({ isOpen }: { isOpen: boolean }) => (isOpen ? createElement("div", null, "sign in please") : null),
}));

import ReportButton from "@/components/shared/ReportButton";
import BlockUserButton from "@/components/shared/BlockUserButton";
import { filterBlocked, resetBlockedUsers, setBlockedUsersForTest } from "@/lib/blockedUsers";

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    auth.value = { user: { accountId: "me" }, isAuthenticated: true };
    resetBlockedUsers();
});

describe("filterBlocked", () => {
    const items = [{ by: "a" }, { by: "b" }, { by: undefined }];

    it("leaves everything alone when nobody is blocked", () => {
        expect(filterBlocked(items, new Set(), (i) => i.by)).toBe(items);
    });

    it("drops items by blocked authors and keeps ones with no author", () => {
        expect(filterBlocked(items, new Set(["a"]), (i) => i.by)).toEqual([{ by: "b" }, { by: undefined }]);
    });
});

describe("report button", () => {
    const renderReport = () =>
        render(createElement(MemoryRouter, null, createElement(ReportButton, { targetType: "review", targetId: "r1", reportedUserId: "u2", snapshot: "rude words" })));

    it("sends a report with the chosen reason and the reported text", async () => {
        api.reportContent.mockResolvedValue(true);
        renderReport();

        fireEvent.click(screen.getByRole("button", { name: /report review/i }));
        fireEvent.click(screen.getByLabelText("Harassment or bullying"));
        fireEvent.change(screen.getByLabelText("More details"), { target: { value: "  targeted me  " } });
        fireEvent.click(screen.getByRole("button", { name: "Send report" }));

        await waitFor(() => expect(api.reportContent).toHaveBeenCalledTimes(1));
        expect(api.reportContent).toHaveBeenCalledWith({
            reporterId: "me",
            targetType: "review",
            targetId: "r1",
            reportedUserId: "u2",
            reason: "Harassment or bullying",
            details: "  targeted me  ",
            snapshot: "rude words",
        });
        await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    });

    it("keeps the dialog open when sending fails so nothing is lost", async () => {
        api.reportContent.mockResolvedValue(false);
        renderReport();
        fireEvent.click(screen.getByRole("button", { name: /report review/i }));
        fireEvent.click(screen.getByRole("button", { name: "Send report" }));
        await waitFor(() => expect(api.reportContent).toHaveBeenCalled());
        expect(screen.getByRole("dialog")).toBeTruthy();
    });

    it("asks signed-out visitors to sign in instead of opening the form", () => {
        auth.value = { user: { accountId: "" }, isAuthenticated: false };
        renderReport();
        fireEvent.click(screen.getByRole("button", { name: /report review/i }));
        expect(screen.getByText("sign in please")).toBeTruthy();
        expect(screen.queryByRole("dialog")).toBeNull();
    });

    it("is not offered on your own content", () => {
        render(createElement(MemoryRouter, null, createElement(ReportButton, { targetType: "comment", targetId: "c1", reportedUserId: "me" })));
        expect(screen.queryByRole("button")).toBeNull();
    });

    it("does not let clicks reach a link around it", () => {
        const outer = vi.fn();
        render(createElement("div", { onClick: outer }, createElement(MemoryRouter, null, createElement(ReportButton, { targetType: "review", targetId: "r1", reportedUserId: "u2" }))));
        fireEvent.click(screen.getByRole("button", { name: /report review/i }));
        fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
        expect(outer).not.toHaveBeenCalled();
    });
});

describe("block button", () => {
    const renderBlock = (props = {}) =>
        render(createElement(MemoryRouter, null, createElement(BlockUserButton, { userId: "u2", username: "jonah", ...props })));

    it("needs a second tap, then blocks", async () => {
        api.blockUser.mockResolvedValue(true);
        setBlockedUsersForTest("me", []);
        const onBlocked = vi.fn();
        renderBlock({ onBlocked });

        fireEvent.click(screen.getByRole("button", { name: "Block jonah" }));
        expect(api.blockUser).not.toHaveBeenCalled();
        fireEvent.click(screen.getByRole("button", { name: "Block" }));

        await waitFor(() => expect(api.blockUser).toHaveBeenCalledWith("me", "u2"));
        await waitFor(() => expect(onBlocked).toHaveBeenCalled());
    });

    it("can be cancelled without blocking", () => {
        setBlockedUsersForTest("me", []);
        renderBlock();
        fireEvent.click(screen.getByRole("button", { name: "Block jonah" }));
        fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
        expect(api.blockUser).not.toHaveBeenCalled();
        expect(screen.getByRole("button", { name: "Block jonah" })).toBeTruthy();
    });

    it("is not offered on yourself", () => {
        renderBlock({ userId: "me" });
        expect(screen.queryByRole("button")).toBeNull();
    });
});
