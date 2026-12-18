import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import About from "@/_info/About";

const html = renderToString(createElement(MemoryRouter, null, createElement(About))).replace(/<!-- -->/g, "");

describe("landing page", () => {
    it("leads with the headline, word by word but still readable as one line", () => {
        const text = html.replace(/<[^>]+>/g, "");
        expect(text).toContain("Music has a memory. Catalog yours.");
    });

    it("sends people to sign up, sign in and trending", () => {
        expect(html.match(/href="\/sign-up"/g)?.length).toBe(2);
        expect(html).toContain('href="/sign-in"');
        expect(html).toContain('href="/trending"');
    });

    it("shows every chapter without JavaScript: content is only hidden once the reveal script runs", () => {
        for (const title of ["Every listen, on the record.", "Rate it. Say why.", "Your friends, on repeat.", "Find your next record."]) {
            expect(html).toContain(title);
        }
        expect(html).not.toContain("data-reveal-ready");
    });

    it("keeps the phone mock-ups out of the accessibility tree", () => {
        const phones = html.match(/class="landing-phone(?: [^"]*)?"[^>]*/g) ?? [];
        expect(phones.length).toBe(5);
        for (const phone of phones) expect(phone).toContain('aria-hidden="true"');
    });

    it("only promises what the app does", () => {
        expect(html.toLowerCase()).not.toContain("recommend");
        expect(html.toLowerCase()).not.toMatch(/build lists|create lists/);
    });
});
