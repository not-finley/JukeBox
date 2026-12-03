// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

const rpcResult = vi.hoisted(() => ({ calls: [] as [string, unknown][], data: true as unknown, error: null as unknown }));
const db = vi.hoisted(() => {
    const calls: { table?: string; update?: unknown; eq: [string, unknown][] } = { eq: [] };
    const result = { data: null as unknown, error: null as unknown };
    const chain: Record<string, unknown> = {};
    chain.update = (values: unknown) => ((calls.update = values), chain);
    chain.eq = (col: string, val: unknown) => (calls.eq.push([col, val]), chain);
    chain.select = () => chain;
    chain.single = () => Promise.resolve(result);
    return { calls, result, from: (table: string) => ((calls.table = table), chain) };
});
vi.mock("@/lib/supabaseClient", () => ({
    supabase: {
        from: db.from,
        rpc: (name: string, args: unknown) => (rpcResult.calls.push([name, args]), Promise.resolve({ data: rpcResult.data, error: rpcResult.error })),
    },
}));

import ReviewEditForm from "@/components/ReviewEditForm";
import { deleteReview, updateReview } from "@/lib/supabase/api/reviews";

afterEach(() => {
    cleanup();
    db.calls.eq.length = 0;
    delete db.calls.update;
    db.result.error = null;
    vi.restoreAllMocks();
});

describe("updateReview", () => {
    it("saves trimmed text and title, stamps the edit time, and only touches your own review", async () => {
        db.result.data = { review_text: "Better now", review_title: "Redo", updated_at: "2026-12-03T10:00:00Z" };
        const saved = await updateReview("r1", "me", { text: "  Better now  ", title: "  Redo " });

        expect(saved).toEqual({ text: "Better now", title: "Redo", updatedAt: "2026-12-03T10:00:00Z" });
        expect(db.calls.table).toBe("reviews");
        expect(db.calls.eq).toEqual([["review_id", "r1"], ["user_id", "me"]]);
        expect(db.calls.update).toMatchObject({ review_text: "Better now", review_title: "Redo" });
        expect(typeof (db.calls.update as { updated_at: string }).updated_at).toBe("string");
    });

    it("clears the title when it is left blank", async () => {
        db.result.data = { review_text: "x", review_title: null, updated_at: "2026-12-03T10:00:00Z" };
        const saved = await updateReview("r1", "me", { text: "x", title: "   " });
        expect(db.calls.update).toMatchObject({ review_title: null });
        expect(saved?.title).toBeUndefined();
    });

    it("refuses an empty review without calling the database", async () => {
        db.calls.table = undefined;
        expect(await updateReview("r1", "me", { text: "   " })).toBeNull();
        expect(db.calls.table).toBeUndefined();
    });

    it("returns null when nothing was saved, such as someone else's review", async () => {
        vi.spyOn(console, "error").mockImplementation(() => {});
        db.result.data = null;
        db.result.error = { message: "no rows" };
        expect(await updateReview("r1", "me", { text: "hello" })).toBeNull();
    });
});

describe("ReviewEditForm", () => {
    const setup = (props = {}) => {
        const onSave = vi.fn();
        const onCancel = vi.fn();
        render(createElement(ReviewEditForm, { initialTitle: "Old", initialText: "Old text", saving: false, onSave, onCancel, ...props }));
        return { onSave, onCancel };
    };
    const save = () => screen.getByRole("button", { name: "Save changes" }) as HTMLButtonElement;

    it("starts with your review and nothing to save", () => {
        setup();
        expect((screen.getByLabelText("Review") as HTMLTextAreaElement).value).toBe("Old text");
        expect((screen.getByLabelText("Title") as HTMLInputElement).value).toBe("Old");
        expect(save().disabled).toBe(true);
    });

    it("saves what you changed", () => {
        const { onSave } = setup();
        fireEvent.change(screen.getByLabelText("Review"), { target: { value: "New text" } });
        expect(save().disabled).toBe(false);
        fireEvent.click(save());
        expect(onSave).toHaveBeenCalledWith({ title: "Old", text: "New text" });
    });

    it("won't save an empty review", () => {
        setup();
        fireEvent.change(screen.getByLabelText("Review"), { target: { value: "   " } });
        expect(save().disabled).toBe(true);
        expect(screen.getByText("A review can't be empty.")).toBeTruthy();
    });

    it("cancels with the button or Escape, and locks while saving", () => {
        const { onCancel } = setup();
        fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
        fireEvent.keyDown(screen.getByLabelText("Review"), { key: "Escape" });
        expect(onCancel).toHaveBeenCalledTimes(2);

        cleanup();
        const second = setup({ saving: true });
        fireEvent.keyDown(screen.getByLabelText("Review"), { key: "Escape" });
        expect(second.onCancel).not.toHaveBeenCalled();
        expect(screen.getByRole("button", { name: "Saving…" })).toBeTruthy();
    });
});

describe("DeleteReviewButton", () => {
    it("needs a second tap and only then deletes", async () => {
        const { default: DeleteReviewButton } = await import("@/components/DeleteReviewButton");
        const onDelete = vi.fn().mockResolvedValue(true);
        render(createElement(DeleteReviewButton, { onDelete }));

        fireEvent.click(screen.getByRole("button", { name: "Delete" }));
        expect(onDelete).not.toHaveBeenCalled();
        expect(screen.getByText(/Delete this review\?/)).toBeTruthy();

        fireEvent.click(screen.getByRole("button", { name: "Delete" }));
        expect(onDelete).toHaveBeenCalledTimes(1);
    });

    it("can be cancelled, and stays usable after a failed delete", async () => {
        const { default: DeleteReviewButton } = await import("@/components/DeleteReviewButton");
        const onDelete = vi.fn().mockResolvedValue(false);
        render(createElement(DeleteReviewButton, { onDelete }));

        fireEvent.click(screen.getByRole("button", { name: "Delete" }));
        fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
        expect(onDelete).not.toHaveBeenCalled();

        fireEvent.click(screen.getByRole("button", { name: "Delete" }));
        fireEvent.click(screen.getByRole("button", { name: "Delete" }));
        expect(await screen.findByRole("button", { name: "Delete" })).toBeTruthy();
        expect((screen.getByRole("button", { name: "Delete" }) as HTMLButtonElement).disabled).toBe(false);
    });
});

describe("deleteReview", () => {
    afterEach(() => {
        rpcResult.calls.length = 0;
        rpcResult.data = true;
        rpcResult.error = null;
    });

    it("asks the database to delete the review and everything attached to it", async () => {
        expect(await deleteReview("r1")).toBe(true);
        expect(rpcResult.calls).toEqual([["delete_review", { p_review_id: "r1" }]]);
    });

    it("reports false when the review is gone or the database refuses", async () => {
        vi.spyOn(console, "error").mockImplementation(() => {});
        rpcResult.data = false;
        expect(await deleteReview("r1")).toBe(false);
        rpcResult.data = null;
        rpcResult.error = { message: "You can only delete your own reviews" };
        expect(await deleteReview("r1")).toBe(false);
    });
});
