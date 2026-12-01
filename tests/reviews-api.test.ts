import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabaseClient", () => ({ supabase: { from: vi.fn() } }));
vi.mock("@/lib/supabase/api/users", () => ({ getProfileUrl: vi.fn() }));

import { supabase } from "@/lib/supabaseClient";
import {
  addCommentToReview,
  addLikeToReview,
  checkIfUserLikedReview,
  removeLikeFromReview,
} from "@/lib/supabase/api/reviews";

// Chainable stand-in for the Supabase query builder; awaiting it yields `result`.
function builder(result: { data?: unknown; error?: unknown }) {
  const b: any = {};
  for (const m of ["insert", "select", "delete", "eq", "single"]) b[m] = vi.fn(() => b);
  b.then = (resolve: (v: unknown) => unknown) => resolve({ data: null, error: null, ...result });
  return b;
}

const from = supabase.from as unknown as ReturnType<typeof vi.fn>;

beforeEach(() => {
  from.mockReset();
  vi.spyOn(console, "log").mockImplementation(() => {});
});

describe("addLikeToReview", () => {
  it("inserts a like row and returns true", async () => {
    const b = builder({});
    from.mockReturnValue(b);

    expect(await addLikeToReview("r1", "u1")).toBe(true);
    expect(from).toHaveBeenCalledWith("reviewlikes");
    expect(b.insert).toHaveBeenCalledWith(expect.objectContaining({ review_id: "r1", user_id: "u1" }));
  });

  it("returns false when Supabase reports an error", async () => {
    from.mockReturnValue(builder({ error: new Error("rls") }));
    expect(await addLikeToReview("r1", "u1")).toBe(false);
  });
});

describe("removeLikeFromReview", () => {
  it("deletes only the matching user's like", async () => {
    const b = builder({});
    from.mockReturnValue(b);

    expect(await removeLikeFromReview("r1", "u1")).toBe(true);
    expect(b.delete).toHaveBeenCalled();
    expect(b.eq).toHaveBeenCalledWith("review_id", "r1");
    expect(b.eq).toHaveBeenCalledWith("user_id", "u1");
  });

  it("returns false on error", async () => {
    from.mockReturnValue(builder({ error: new Error("x") }));
    expect(await removeLikeFromReview("r1", "u1")).toBe(false);
  });
});

describe("checkIfUserLikedReview", () => {
  it("is true when a like row exists", async () => {
    from.mockReturnValue(builder({ data: [{ review_id: "r1" }] }));
    expect(await checkIfUserLikedReview("r1", "u1")).toBe(true);
  });

  it("is false when there are no rows or the query fails", async () => {
    from.mockReturnValue(builder({ data: [] }));
    expect(await checkIfUserLikedReview("r1", "u1")).toBe(false);

    from.mockReturnValue(builder({ error: new Error("x") }));
    expect(await checkIfUserLikedReview("r1", "u1")).toBe(false);
  });
});

describe("addCommentToReview", () => {
  it("inserts a comment with a generated id and optional parent", async () => {
    const b = builder({});
    from.mockReturnValue(b);

    expect(await addCommentToReview("r1", "u1", "nice", "parent1")).toBe(true);
    expect(from).toHaveBeenCalledWith("reviewcomment");
    const row = b.insert.mock.calls[0][0];
    expect(row).toMatchObject({ review_id: "r1", user_id: "u1", content: "nice", parent_id: "parent1" });
    expect(row.comment_id).toEqual(expect.any(String));
  });

  it("returns false on error", async () => {
    from.mockReturnValue(builder({ error: new Error("x") }));
    expect(await addCommentToReview("r1", "u1", "hi")).toBe(false);
  });
});
