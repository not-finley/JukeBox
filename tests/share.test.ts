// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { shareLink, shareUrl } from "@/lib/share";

afterEach(() => {
  vi.unstubAllGlobals();
});

const stubNavigator = (nav: Partial<Navigator>) => vi.stubGlobal("navigator", nav);

describe("share links", () => {
  it("always points at the real site, never localhost", () => {
    expect(shareUrl("/album/abc")).toBe("https://jukeboxd.ca/album/abc");
    expect(shareUrl("review/r1")).toBe("https://jukeboxd.ca/review/r1");
  });

  it("uses the share sheet when there is one", async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    stubNavigator({ share });
    expect(await shareLink("/album/abc", "Blonde")).toBe("shared");
    expect(share).toHaveBeenCalledWith({ title: "Blonde", text: undefined, url: "https://jukeboxd.ca/album/abc" });
  });

  it("treats closing the share sheet as cancelling, without copying", async () => {
    const writeText = vi.fn();
    stubNavigator({ share: vi.fn().mockRejectedValue(new DOMException("closed", "AbortError")), clipboard: { writeText } as unknown as Clipboard });
    expect(await shareLink("/album/abc", "Blonde")).toBe("cancelled");
    expect(writeText).not.toHaveBeenCalled();
  });

  it("copies the link when there is no share sheet", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    stubNavigator({ clipboard: { writeText } as unknown as Clipboard });
    expect(await shareLink("/profile/u1", "me")).toBe("copied");
    expect(writeText).toHaveBeenCalledWith("https://jukeboxd.ca/profile/u1");
  });

  it("copies when the share sheet breaks, and reports failure when nothing works", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    stubNavigator({ share: vi.fn().mockRejectedValue(new Error("nope")), clipboard: { writeText } as unknown as Clipboard });
    expect(await shareLink("/a", "t")).toBe("copied");

    stubNavigator({ clipboard: { writeText: vi.fn().mockRejectedValue(new Error("denied")) } as unknown as Clipboard });
    expect(await shareLink("/a", "t")).toBe("failed");
  });
});
