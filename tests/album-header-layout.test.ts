import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// On a phone the header is a centred column, so a long unwrapped title makes the whole column (and its buttons)
// as wide as the title and pushes them off screen. The column must be capped to the card, and the title must wrap.
describe("album header on phones", () => {
    const source = readFileSync("src/_root/pages/Album.tsx", "utf8");

    it("caps the title column to the card width", () => {
        expect(source).toMatch(/flex flex-col text-center sm:text-left w-full sm:w-auto flex-1 min-w-0/);
    });

    it("lets a long title wrap on phones instead of truncating in a nowrap line", () => {
        expect(source).toMatch(/<h1 className="[^"]*break-words sm:truncate/);
    });
});
