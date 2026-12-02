import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import colors from "tailwindcss/colors";
import { describe, expect, it, vi } from "vitest";
// @ts-expect-error the palette is plain JS shared with tailwind.config.js
import { SCALES, SHADES, TOKENS, variablesFor } from "../tailwind.palette.js";
import {
    DEFAULT_PREFERENCE,
    THEME_COLORS,
    THEME_STORAGE_KEY,
    applyTheme,
    readStoredPreference,
    resolveTheme,
    storePreference,
    systemPrefersDark,
} from "@/lib/theme";

const triplet = (hex: string) => {
    const n = parseInt(hex.slice(1), 16);
    return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
};
const luminance = (hex: string) => {
    const n = parseInt(hex.slice(1), 16);
    const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
        const s = c / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
};

describe("theme preference", () => {
    it("defaults to dark, which is how the app has always looked", () => {
        expect(DEFAULT_PREFERENCE).toBe("dark");
        expect(readStoredPreference({ getItem: () => null })).toBe("dark");
    });

    it("reads a stored choice and ignores junk", () => {
        expect(readStoredPreference({ getItem: () => "light" })).toBe("light");
        expect(readStoredPreference({ getItem: () => "system" })).toBe("system");
        expect(readStoredPreference({ getItem: () => "purple" })).toBe(DEFAULT_PREFERENCE);
    });

    it("survives blocked storage", () => {
        const blocked = { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("blocked"); } };
        expect(readStoredPreference(blocked)).toBe(DEFAULT_PREFERENCE);
        expect(() => storePreference("light", blocked)).not.toThrow();
    });

    it("stores under the key the pre-paint script in index.html reads", () => {
        const setItem = vi.fn();
        storePreference("light", { setItem });
        expect(setItem).toHaveBeenCalledWith(THEME_STORAGE_KEY, "light");
        expect(readFileSync("index.html", "utf8")).toContain(THEME_STORAGE_KEY);
    });
});

describe("theme resolution", () => {
    it("follows the device only for 'system'", () => {
        expect(resolveTheme("system", true)).toBe("dark");
        expect(resolveTheme("system", false)).toBe("light");
        expect(resolveTheme("light", true)).toBe("light");
        expect(resolveTheme("dark", false)).toBe("dark");
    });

    it("treats a device that does not say as dark", () => {
        expect(systemPrefersDark({ matchMedia: () => ({ matches: false }) } as unknown as Window)).toBe(true);
        expect(systemPrefersDark({ matchMedia: () => ({ matches: true }) } as unknown as Window)).toBe(false);
        expect(systemPrefersDark({} as Window)).toBe(true);
    });

    it("sets data-theme and the browser bar colour", () => {
        const attrs: Record<string, string> = {};
        const meta = { setAttribute: (k: string, v: string) => (attrs[`meta.${k}`] = v) };
        const doc = {
            documentElement: { setAttribute: (k: string, v: string) => (attrs[k] = v) },
            querySelector: () => meta,
        } as unknown as Document;
        applyTheme("light", doc);
        expect(attrs["data-theme"]).toBe("light");
        expect(attrs["meta.content"]).toBe(THEME_COLORS.light);
    });
});

describe("palette", () => {
    it("keeps dark mode identical: dark gray and zinc are Tailwind's own values", () => {
        const dark = variablesFor("dark");
        for (const name of ["gray", "zinc"] as const) {
            for (const shade of SHADES) {
                expect(dark[`--${name}-${shade}`]).toBe(triplet((colors as Record<string, Record<string, string>>)[name][shade]));
            }
        }
    });

    it("defines every variable in both themes", () => {
        expect(Object.keys(variablesFor("light")).sort()).toEqual(Object.keys(variablesFor("dark")).sort());
        expect(Object.keys(SCALES.gray.light)).toHaveLength(SHADES.length);
    });

    it("keeps coloured text readable on a light page", () => {
        const surfaces = [TOKENS.page[1], "#ffffff"];
        for (const name of ["accent-300", "accent-400", "accent-500", "danger-300", "danger-400", "danger-500", "success-400"]) {
            for (const surface of surfaces) expect(contrast(TOKENS[name][1], surface), `${name} on ${surface}`).toBeGreaterThanOrEqual(4.5);
        }
    });

    it("keeps body and muted text readable on a light page", () => {
        for (const text of [TOKENS.white[1], SCALES.gray.light[400], SCALES.zinc.light[400]]) {
            expect(contrast(text, TOKENS.page[1])).toBeGreaterThanOrEqual(4.5);
        }
    });
});

// Colours that only work on a dark page. New code should use the theme tokens instead.
// (text-black is fine: the black token flips to white in light mode, so it pairs with bg-white.)
describe("source guard", () => {
    const forbidden = [/\btext-emerald-[345]00\b/, /\btext-red-[345]00\b/, /\bbg-\[#050505\]/];
    const walk = (dir: string): string[] =>
        readdirSync(dir).flatMap((entry) => {
            const full = path.join(dir, entry);
            return statSync(full).isDirectory() ? walk(full) : /\.(tsx|ts)$/.test(full) ? [full] : [];
        });

    it("does not reintroduce dark-only text colours", () => {
        const offenders = walk("src")
            .flatMap((file) => {
                const text = readFileSync(file, "utf8");
                return forbidden.filter((re) => re.test(text)).map((re) => `${file}: ${re}`);
            });
        expect(offenders).toEqual([]);
    });
});
