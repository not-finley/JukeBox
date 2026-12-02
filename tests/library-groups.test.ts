import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { groupLibraryItems } from "@/lib/libraryGroups";

// The viewer is in Toronto (UTC-5 in December). "Now" is 15:05 UTC = 10:05 on Dec 2 for them.
const NOW = new Date("2026-12-02T15:05:00Z");
const originalTZ = process.env.TZ;

beforeEach(() => {
  process.env.TZ = "America/Toronto";
});
afterEach(() => {
  if (originalTZ === undefined) delete process.env.TZ;
  else process.env.TZ = originalTZ;
});

const labelOf = (listen_date: string) => {
  const groups = groupLibraryItems([{ id: "a", listen_date }], "newest", "listens", NOW);
  return Object.keys(groups)[0];
};

describe("groupLibraryItems with stored timestamps that have no timezone", () => {
  it("puts an evening listen under yesterday, not today", () => {
    // 02:00 UTC on Dec 2 is 9pm on Dec 1 in Toronto.
    expect(labelOf("2026-12-02T02:00:00")).toBe("Yesterday");
  });

  it("keeps this morning's listen under today", () => {
    expect(labelOf("2026-12-02T14:00:00")).toBe("Today");
  });

  it("uses the viewer's month at a month boundary", () => {
    // 02:00 UTC on Nov 1 is 10pm on Oct 31 in Toronto.
    expect(labelOf("2026-11-01T02:00:00")).toBe("OCTOBER 2026");
  });

  it("gives the same group whether or not the value carries an offset", () => {
    for (const bare of ["2026-12-02T02:00:00", "2026-12-02T14:00:00", "2026-11-01T02:00:00", "2026-11-20T18:30:00"]) {
      expect(labelOf(bare)).toBe(labelOf(`${bare}+00:00`));
      expect(labelOf(bare)).toBe(labelOf(`${bare}Z`));
    }
  });
});

describe("groupLibraryItems behaviour that must not change", () => {
  it("buckets by age", () => {
    expect(labelOf("2026-11-29T18:00:00+00:00")).toBe("This Week");
    expect(labelOf("2026-11-15T18:00:00+00:00")).toBe("This Month");
  });

  it("shows an item dated slightly in the future as today", () => {
    expect(labelOf("2026-12-02T15:30:00Z")).toBe("Today");
  });

  it("returns nothing for an empty list", () => {
    expect(groupLibraryItems([], "newest", "listens", NOW)).toEqual({});
  });

  it("groups ratings by star when sorted by rating", () => {
    const items = [{ id: 1, rating: 4.5 }, { id: 2, rating: 5 }, { id: 3, rating: 4 }];
    const groups = groupLibraryItems(items, "rating", "ratings", NOW);
    expect(Object.keys(groups)).toEqual(["5 Stars", "4 Stars"]);
    expect(groups["4 Stars"].map((i) => i.id)).toEqual([1, 3]);
  });

  it("reads review, rating and listen dates", () => {
    const items = [{ createdAt: "2026-12-02T14:00:00" }, { rating_date: "2026-12-02T14:00:00" }, { listen_date: "2026-12-02T14:00:00" }];
    expect(groupLibraryItems(items, "newest", "reviews", NOW)).toEqual({ Today: items });
  });
});
