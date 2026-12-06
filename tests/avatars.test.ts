// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { createElement } from "react";
import { render, fireEvent } from "@testing-library/react";

const inFn = vi.fn();
vi.mock("@/lib/supabaseClient", () => ({
    supabase: { from: () => ({ select: () => ({ in: inFn }) }) },
}));

import Avatar, { AVATAR_PLACEHOLDER } from "@/components/shared/Avatar";
import { getProfileUrls } from "@/lib/supabase/api/avatars";

describe("Avatar", () => {
    it("shows the placeholder when there is no photo", () => {
        const { container } = render(createElement(Avatar, { src: null }));
        expect(container.querySelector("img")?.getAttribute("src")).toBe(AVATAR_PLACEHOLDER);
    });

    it("falls back when the photo fails, and retries when the photo changes", () => {
        const { container, rerender } = render(createElement(Avatar, { src: "https://x/a.jpg" }));
        const img = () => container.querySelector("img")!;
        expect(img().getAttribute("src")).toBe("https://x/a.jpg");
        fireEvent.error(img());
        expect(img().getAttribute("src")).toBe(AVATAR_PLACEHOLDER);
        rerender(createElement(Avatar, { src: "https://x/b.jpg" }));
        expect(img().getAttribute("src")).toBe("https://x/b.jpg");
    });
});

describe("getProfileUrls", () => {
    beforeEach(() => inFn.mockReset());

    it("prefers a saved avatar_url and guesses the storage path otherwise", async () => {
        inFn.mockResolvedValue({ data: [{ user_id: "g", avatar_url: "https://google/pic.jpg" }, { user_id: "s", avatar_url: null }], error: null });
        const urls = await getProfileUrls(["g", "s", "g"]);
        expect(urls.g).toBe("https://google/pic.jpg");
        expect(urls.s).toContain("/storage/v1/object/public/profiles/s/profile.jpg");
    });

    it("still returns urls when the lookup fails", async () => {
        inFn.mockResolvedValue({ data: null, error: { message: "boom" } });
        vi.spyOn(console, "error").mockImplementation(() => {});
        expect((await getProfileUrls(["u"])).u).toContain("/profiles/u/profile.jpg");
    });
});
