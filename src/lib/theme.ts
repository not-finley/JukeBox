export type ThemePreference = "system" | "light" | "dark";
export type ResolvedTheme = "light" | "dark";

export const THEME_STORAGE_KEY = "jukebox_theme";

// Dark is how the app has always looked, so it stays the default until someone chooses otherwise.
// Change this to "system" to follow each person's device instead. (index.html has a matching default.)
export const DEFAULT_PREFERENCE: ThemePreference = "dark";

// Browser/status bar colour that matches each theme's page background.
export const THEME_COLORS: Record<ResolvedTheme, string> = { dark: "#000000", light: "#f4f4f5" };

export const isThemePreference = (value: unknown): value is ThemePreference =>
    value === "system" || value === "light" || value === "dark";

export function readStoredPreference(storage: Pick<Storage, "getItem"> | undefined = safeLocalStorage()): ThemePreference {
    try {
        const stored = storage?.getItem(THEME_STORAGE_KEY);
        return isThemePreference(stored) ? stored : DEFAULT_PREFERENCE;
    } catch {
        return DEFAULT_PREFERENCE;
    }
}

export function storePreference(preference: ThemePreference, storage: Pick<Storage, "setItem"> | undefined = safeLocalStorage()): void {
    try {
        storage?.setItem(THEME_STORAGE_KEY, preference);
    } catch {
        // Storage can be blocked (private mode); the choice still applies for this visit.
    }
}

// "System" follows the device, and falls back to dark when the device does not say.
export function systemPrefersDark(win: Pick<Window, "matchMedia"> | undefined = typeof window === "undefined" ? undefined : window): boolean {
    return !(win?.matchMedia?.("(prefers-color-scheme: light)").matches ?? false);
}

export function resolveTheme(preference: ThemePreference, prefersDark: boolean): ResolvedTheme {
    if (preference === "system") return prefersDark ? "dark" : "light";
    return preference;
}

export function applyTheme(theme: ResolvedTheme, doc: Document = document): void {
    doc.documentElement.setAttribute("data-theme", theme);
    doc.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_COLORS[theme]);
}

function safeLocalStorage(): Storage | undefined {
    try {
        return typeof localStorage === "undefined" ? undefined : localStorage;
    } catch {
        return undefined;
    }
}
