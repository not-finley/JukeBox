import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { parseTimestamp, timeAgo } from "@/lib/supabase/api/utils/format";

// "Now" is 15:05 UTC. Everything below happened at 15:00 UTC, five minutes earlier.
const NOW = new Date("2026-12-02T15:05:00Z");
const originalTZ = process.env.TZ;

function inTimeZone(tz: string, run: () => void) {
  process.env.TZ = tz;
  run();
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});
afterEach(() => {
  vi.useRealTimers();
  if (originalTZ === undefined) delete process.env.TZ;
  else process.env.TZ = originalTZ;
});

describe("timeAgo with a timestamp that has no timezone marker (what a plain `timestamp` column returns)", () => {
  it.each(["America/Toronto", "Europe/Paris", "Asia/Tokyo", "UTC"])("reads it as UTC for a viewer in %s", (tz) => {
    inTimeZone(tz, () => {
      expect(timeAgo("2026-12-02T15:00:00")).toBe("5m ago");
      expect(timeAgo("2026-12-02 15:00:00")).toBe("5m ago");
      expect(timeAgo("2026-12-02T15:00:00.000000")).toBe("5m ago");
    });
  });
});

describe("timeAgo with an explicit timezone (what the home feed returns)", () => {
  it.each(["America/Toronto", "Europe/Paris", "Asia/Tokyo"])("is unchanged for a viewer in %s", (tz) => {
    inTimeZone(tz, () => {
      expect(timeAgo("2026-12-02T15:00:00Z")).toBe("5m ago");
      expect(timeAgo("2026-12-02T15:00:00+00:00")).toBe("5m ago");
      expect(timeAgo("2026-12-02T10:00:00-05:00")).toBe("5m ago");
    });
  });
});

describe("the same event gives the same answer from either source", () => {
  it("agrees for a viewer five hours behind UTC, where the bug showed up as 'just now'", () => {
    inTimeZone("America/Toronto", () => {
      expect(timeAgo("2026-12-02T15:00:00")).toBe(timeAgo("2026-12-02T15:00:00+00:00"));
    });
  });

  it("agrees for older events too", () => {
    inTimeZone("America/Toronto", () => {
      expect(timeAgo("2026-12-02T09:00:00")).toBe("6h ago");
      expect(timeAgo("2026-12-02T09:00:00+00:00")).toBe("6h ago");
    });
  });
});

describe("timeAgo edge cases", () => {
  it("handles empty and invalid values", () => {
    expect(timeAgo("")).toBe("");
    expect(timeAgo("not a date")).toBe("");
  });

  it("uses the usual buckets", () => {
    expect(timeAgo("2026-12-02T15:04:40Z")).toBe("just now");
    expect(timeAgo("2026-12-02T13:05:00Z")).toBe("2h ago");
    expect(timeAgo("2026-11-30T15:05:00Z")).toBe("2d ago");
  });
});

describe("parseTimestamp", () => {
  it("only adds UTC to values that lack a timezone", () => {
    expect(parseTimestamp("2026-12-02T15:00:00").toISOString()).toBe("2026-12-02T15:00:00.000Z");
    expect(parseTimestamp("2026-12-02T15:00:00Z").toISOString()).toBe("2026-12-02T15:00:00.000Z");
    expect(parseTimestamp("2026-12-02T10:00:00-05:00").toISOString()).toBe("2026-12-02T15:00:00.000Z");
    expect(parseTimestamp("2026-12-02").toISOString()).toBe("2026-12-02T00:00:00.000Z");
  });

  it("passes numbers and Dates through untouched, since they are already absolute", () => {
    const instant = Date.parse("2026-12-02T15:00:00Z");
    expect(parseTimestamp(instant).getTime()).toBe(instant);
    expect(parseTimestamp(new Date(instant)).getTime()).toBe(instant);
  });
});
