import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/components/shared/Footer", () => ({ default: () => null }));

import AuthLayout from "@/_auth/AuthLayout";
import { SCROLL_CONTAINER_ATTR, resetScroll } from "@/lib/scroll";

const INSTANT_TOP = { top: 0, left: 0, behavior: "instant" };

describe("resetScroll", () => {
  it("scrolls the window and every marked scroll container to the top, without animating", () => {
    const win = { scrollTo: vi.fn() };
    const boxes = [{ scrollTo: vi.fn() }, { scrollTo: vi.fn() }];
    const doc = { querySelectorAll: vi.fn().mockReturnValue(boxes) };

    resetScroll(win, doc as unknown as Document);

    expect(win.scrollTo).toHaveBeenCalledWith(INSTANT_TOP);
    for (const box of boxes) expect(box.scrollTo).toHaveBeenCalledWith(INSTANT_TOP);
    expect(doc.querySelectorAll).toHaveBeenCalledWith(`[${SCROLL_CONTAINER_ATTR}]`);
  });

  it("still works on pages with no scroll container", () => {
    const win = { scrollTo: vi.fn() };
    const doc = { querySelectorAll: () => [] };

    expect(() => resetScroll(win, doc as unknown as Document)).not.toThrow();
    expect(win.scrollTo).toHaveBeenCalledTimes(1);
  });
});

describe("AuthLayout scrolling box", () => {
  const html = renderToString(createElement(MemoryRouter, null, createElement(AuthLayout)));
  const section = html.match(/<section[^>]*>/)?.[0] ?? "";
  const wrapper = html.match(/<section[^>]*>\s*<div class="([^"]*)"/)?.[1] ?? "";

  it("opts in to scroll resets, because it scrolls inside its own box rather than the window", () => {
    expect(section).toContain(SCROLL_CONTAINER_ATTR);
    expect(section).toContain("overflow-y-auto");
  });

  it("lets the page grow below xl, so the footer is not pinned to the screen on phones", () => {
    const root = html.match(/<div class="([^"]*)"/)?.[1] ?? "";
    expect(root).toContain("min-h-[100dvh]");
    expect(root).toContain("xl:h-[100dvh]");
    expect(root).not.toMatch(/(^|\s)h-\[100dvh\]/);
    expect(section).not.toMatch(/(^|\s)overflow-y-auto/);
    expect(section).toContain("xl:overflow-y-auto");
  });

  it("centres with auto margins, not justify-center, so the top of a tall form stays reachable", () => {
    expect(section).not.toContain("justify-center");
    expect(section).not.toContain("items-center");
    expect(wrapper).toContain("m-auto");
  });
});
