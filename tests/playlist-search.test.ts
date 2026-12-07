import { describe, expect, it } from "vitest";
import { arrangeResults, countResults, releaseYear } from "@/lib/playlistSearch";

const r = (type: string, id: string) => ({ type, id });
const mixed = [r("track", "t1"), r("track", "t2"), r("track", "t3"), r("album", "a1"), r("album", "a2"), r("artist", "x")];

describe("arranging add-to-playlist results", () => {
    it("takes turns between albums and songs, keeping each list's order, and drops artists", () => {
        expect(arrangeResults(mixed, "all").map((x) => x.id)).toEqual(["a1", "t1", "a2", "t2", "t3"]);
    });
    it("filters to one kind", () => {
        expect(arrangeResults(mixed, "album").map((x) => x.id)).toEqual(["a1", "a2"]);
        expect(arrangeResults(mixed, "song").map((x) => x.id)).toEqual(["t1", "t2", "t3"]);
    });
    it("counts each kind", () => {
        expect(countResults(mixed)).toEqual({ all: 5, album: 2, song: 3 });
    });
    it("reads the year from a release date", () => {
        expect(releaseYear("2019-05-03")).toBe("2019");
        expect(releaseYear("1999")).toBe("1999");
        expect(releaseYear("")).toBe("");
        expect(releaseYear(undefined)).toBe("");
    });
});
