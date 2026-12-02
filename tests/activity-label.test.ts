import { describe, expect, it } from "vitest";
import { MIN_VISIBLE_COUNT, hasEnoughActivity, isEarlyDays, listenersLabel, playsLabel } from "@/lib/activityLabel";

describe("hasEnoughActivity", () => {
  it("starts showing counts at the threshold", () => {
    expect(hasEnoughActivity(MIN_VISIBLE_COUNT - 1)).toBe(false);
    expect(hasEnoughActivity(MIN_VISIBLE_COUNT)).toBe(true);
  });

  it("treats missing counts as no activity", () => {
    expect(hasEnoughActivity(null)).toBe(false);
    expect(hasEnoughActivity(undefined)).toBe(false);
  });
});

describe("playsLabel", () => {
  it("hides small counts that would make the app look empty", () => {
    expect(playsLabel(3, 3)).toBeNull();
    expect(playsLabel(1, 0)).toBeNull();
  });

  it("shows recent plays alongside the total when there are some", () => {
    expect(playsLabel(40, 12)).toBe("12 recent · 40 plays");
  });

  it("shows only the total when nothing is recent", () => {
    expect(playsLabel(40, 0)).toBe("40 plays");
    expect(playsLabel(40, null)).toBe("40 plays");
  });
});

describe("listenersLabel", () => {
  it("hides small counts and shows large ones", () => {
    expect(listenersLabel(2)).toBeNull();
    expect(listenersLabel(25)).toBe("25 listeners");
  });
});

describe("isEarlyDays", () => {
  it("is true while every count is below the threshold, including with no data", () => {
    expect(isEarlyDays([])).toBe(true);
    expect(isEarlyDays([1, 4, 9])).toBe(true);
  });

  it("turns off as soon as one item has enough activity", () => {
    expect(isEarlyDays([1, 4, MIN_VISIBLE_COUNT])).toBe(false);
  });
});
