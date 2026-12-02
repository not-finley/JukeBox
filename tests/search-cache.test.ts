import { describe, expect, it } from "vitest";
import { LAST_SEARCH_KEY, LAST_SEARCH_TTL_MS, clearLastSearch, loadLastSearch, saveLastSearch } from "@/lib/searchCache";

const memoryStore = (initial: Record<string, string> = {}) => {
    const data = new Map(Object.entries(initial));
    return {
        getItem: (k: string) => data.get(k) ?? null,
        setItem: (k: string, v: string) => void data.set(k, v),
        removeItem: (k: string) => void data.delete(k),
        has: (k: string) => data.has(k),
    };
};

const search = { query: "radiohead", category: "album" as const, results: [{ id: "1" }] };
const T0 = 1_700_000_000_000;

describe("last search cache", () => {
    it("is 15 minutes", () => {
        expect(LAST_SEARCH_TTL_MS).toBe(15 * 60 * 1000);
    });

    it("restores a recent search", () => {
        const store = memoryStore();
        saveLastSearch(search, T0, store);
        expect(loadLastSearch(T0 + 14 * 60 * 1000, store)).toEqual(search);
    });

    it("drops a search older than 15 minutes, and deletes it", () => {
        const store = memoryStore();
        saveLastSearch(search, T0, store);
        expect(loadLastSearch(T0 + LAST_SEARCH_TTL_MS, store)).toBeNull();
        expect(store.has(LAST_SEARCH_KEY)).toBe(false);
    });

    it("drops yesterday's search", () => {
        const store = memoryStore();
        saveLastSearch(search, T0, store);
        expect(loadLastSearch(T0 + 24 * 60 * 60 * 1000, store)).toBeNull();
    });

    it("does not extend the time just by being read", () => {
        const store = memoryStore();
        saveLastSearch(search, T0, store);
        loadLastSearch(T0 + 10 * 60 * 1000, store);
        expect(loadLastSearch(T0 + 16 * 60 * 1000, store)).toBeNull();
    });

    it("removes the old un-timestamped keys instead of trusting them", () => {
        const store = memoryStore({ last_search_results: "[1]", last_search_query: "old", last_search_category: "track" });
        expect(loadLastSearch(T0, store)).toBeNull();
        expect(store.has("last_search_results")).toBe(false);
        expect(store.has("last_search_query")).toBe(false);
        expect(store.has("last_search_category")).toBe(false);
    });

    it("survives corrupt or malformed data", () => {
        expect(loadLastSearch(T0, memoryStore({ [LAST_SEARCH_KEY]: "{not json" }))).toBeNull();
        expect(loadLastSearch(T0, memoryStore({ [LAST_SEARCH_KEY]: JSON.stringify({ ...search, category: "podcast", savedAt: T0 }) }))).toBeNull();
        expect(loadLastSearch(T0, memoryStore({ [LAST_SEARCH_KEY]: JSON.stringify({ ...search, savedAt: T0 + 60_000 }) }))).toBeNull();
    });

    it("clears on request, and survives unavailable storage", () => {
        const store = memoryStore();
        saveLastSearch(search, T0, store);
        clearLastSearch(store);
        expect(loadLastSearch(T0, store)).toBeNull();
        expect(loadLastSearch(T0, undefined)).toBeNull();
        expect(() => saveLastSearch(search, T0, undefined)).not.toThrow();
    });
});
