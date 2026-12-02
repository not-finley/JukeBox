// The Search page remembers your last search so coming back to it is instant, but only for a short while:
// a search from yesterday is not something anyone wants to find waiting for them.

export type SearchCategory = "track" | "album" | "artist" | "user";

export interface LastSearch {
    query: string;
    category: SearchCategory;
    results: unknown[];
}

export const LAST_SEARCH_KEY = "last_search";
export const LAST_SEARCH_TTL_MS = 15 * 60 * 1000;

// Keys used before the expiry existed. They carry no timestamp, so they are removed rather than trusted.
const LEGACY_KEYS = ["last_search_results", "last_search_query", "last_search_category"];

const CATEGORIES: SearchCategory[] = ["track", "album", "artist", "user"];

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const defaultStore = (): Store | undefined => {
    try {
        return typeof localStorage === "undefined" ? undefined : localStorage;
    } catch {
        return undefined;
    }
};

export function saveLastSearch(search: LastSearch, now = Date.now(), store: Store | undefined = defaultStore()): void {
    try {
        store?.setItem(LAST_SEARCH_KEY, JSON.stringify({ ...search, savedAt: now }));
    } catch {
        // Storage can be full or blocked; the search still works, it just is not remembered.
    }
}

export function clearLastSearch(store: Store | undefined = defaultStore()): void {
    try {
        store?.removeItem(LAST_SEARCH_KEY);
        LEGACY_KEYS.forEach((key) => store?.removeItem(key));
    } catch {
        // Nothing to do.
    }
}

// Returns the remembered search, or null if there is none, it is older than the limit, or it is unreadable.
// Expired and unreadable entries are deleted so they do not sit in storage.
export function loadLastSearch(now = Date.now(), store: Store | undefined = defaultStore()): LastSearch | null {
    if (!store) return null;
    try {
        LEGACY_KEYS.forEach((key) => store.removeItem(key));
        const raw = store.getItem(LAST_SEARCH_KEY);
        if (!raw) return null;

        const parsed = JSON.parse(raw) as Partial<LastSearch> & { savedAt?: unknown };
        const age = typeof parsed.savedAt === "number" ? now - parsed.savedAt : Infinity;
        const valid =
            age >= 0 &&
            age < LAST_SEARCH_TTL_MS &&
            typeof parsed.query === "string" &&
            CATEGORIES.includes(parsed.category as SearchCategory) &&
            Array.isArray(parsed.results);

        if (!valid) {
            store.removeItem(LAST_SEARCH_KEY);
            return null;
        }
        return { query: parsed.query as string, category: parsed.category as SearchCategory, results: parsed.results as unknown[] };
    } catch {
        try {
            store.removeItem(LAST_SEARCH_KEY);
        } catch {
            // Nothing to do.
        }
        return null;
    }
}
