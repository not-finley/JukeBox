import { describe, expect, it } from "vitest";
import { suggestionNote } from "@/lib/suggestions";

describe("suggestionNote", () => {
  it("prefers the reason we have for suggesting someone", () => {
    expect(suggestionNote({ reason: "Recently active", mutual_count: 3 })).toBe("Recently active");
  });

  it("counts mutual follows, with correct grammar", () => {
    expect(suggestionNote({ mutual_count: 1 })).toBe("1 mutual follow");
    expect(suggestionNote({ mutual_count: 2 })).toBe("2 mutual follows");
  });

  it("says nothing instead of '0 mutual follows'", () => {
    expect(suggestionNote({ mutual_count: 0 })).toBe("");
    expect(suggestionNote({})).toBe("");
  });
});
