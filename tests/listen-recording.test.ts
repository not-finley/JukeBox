import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabaseClient", () => ({ supabase: { from: vi.fn() } }));
vi.mock("@/lib/supabase/api/users", () => ({ getProfileUrl: vi.fn() }));
vi.mock("@/lib/supabase/api/listenNext", () => ({ clearFromListenNext: vi.fn().mockResolvedValue(undefined) }));

import { supabase } from "@/lib/supabaseClient";
import { clearFromListenNext } from "@/lib/supabase/api/listenNext";
import { addListenedAlbum, addListenedSong, addUpdateRatingSong } from "@/lib/supabase/api/catalog/songs";
import { addUpdateRatingAlbum } from "@/lib/supabase/api/catalog/albums";
import { addReviewAlbum, addReviewSong } from "@/lib/supabase/api/reviews";

const from = supabase.from as unknown as ReturnType<typeof vi.fn>;
const clear = clearFromListenNext as unknown as ReturnType<typeof vi.fn>;

// Every query resolves to `result` (rows are always an empty list so "already listened" checks see nothing).
function respondWith(result: { data?: unknown; error?: unknown }) {
  from.mockImplementation(() => {
    const proxy: any = new Proxy({}, {
      get(_t, method: string) {
        if (method === "then") return (resolve: (v: unknown) => unknown) => resolve({ data: [], error: null, ...result });
        return () => proxy;
      },
    });
    return proxy;
  });
}

beforeEach(() => {
  from.mockReset();
  clear.mockClear();
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("recording a listen clears the item from Listen next", () => {
  it("marking a song listened", async () => {
    respondWith({});
    await addListenedSong("s1", "u1");
    expect(clear).toHaveBeenCalledWith("u1", "s1");
  });

  it("marking an album listened", async () => {
    respondWith({});
    await addListenedAlbum("a1", "u1");
    expect(clear).toHaveBeenCalledWith("u1", "a1");
  });

  it("rating a song", async () => {
    respondWith({});
    await addUpdateRatingSong("s1", "u1", 4);
    expect(clear).toHaveBeenCalledWith("u1", "s1");
  });

  it("rating an album", async () => {
    respondWith({});
    await addUpdateRatingAlbum("a1", "u1", 4);
    expect(clear).toHaveBeenCalledWith("u1", "a1");
  });

  it("reviewing a song", async () => {
    respondWith({ data: { review_id: "r1" } });
    await addReviewSong("s1", "u1", "great");
    expect(clear).toHaveBeenCalledWith("u1", "s1");
  });

  it("reviewing an album", async () => {
    respondWith({ data: { review_id: "r1" } });
    await addReviewAlbum("a1", "u1", "great");
    expect(clear).toHaveBeenCalledWith("u1", "a1");
  });
});

describe("a failed listen leaves the list alone", () => {
  it("does not clear when recording the listen fails", async () => {
    respondWith({ error: new Error("rls") });

    await addListenedSong("s1", "u1");
    await addListenedAlbum("a1", "u1");
    await addUpdateRatingSong("s1", "u1", 4);
    await addUpdateRatingAlbum("a1", "u1", 4);

    expect(clear).not.toHaveBeenCalled();
  });
});
