import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { ThemeContext } from "./themeContext";
import {
    THEME_STORAGE_KEY,
    applyTheme,
    isThemePreference,
    readStoredPreference,
    resolveTheme,
    storePreference,
    systemPrefersDark,
    type ThemePreference,
} from "@/lib/theme";

const ThemeProvider = ({ children }: { children: ReactNode }) => {
    const [preference, setPreferenceState] = useState<ThemePreference>(() => readStoredPreference());
    const [prefersDark, setPrefersDark] = useState(() => systemPrefersDark());

    // Follow the device while "System" is chosen.
    useEffect(() => {
        const query = window.matchMedia?.("(prefers-color-scheme: light)");
        if (!query) return;
        const update = () => setPrefersDark(!query.matches);
        query.addEventListener("change", update);
        return () => query.removeEventListener("change", update);
    }, []);

    // Keep other open tabs in step.
    useEffect(() => {
        const onStorage = (event: StorageEvent) => {
            if (event.key === THEME_STORAGE_KEY && isThemePreference(event.newValue)) setPreferenceState(event.newValue);
        };
        window.addEventListener("storage", onStorage);
        return () => window.removeEventListener("storage", onStorage);
    }, []);

    const resolved = resolveTheme(preference, prefersDark);

    useEffect(() => {
        applyTheme(resolved);
    }, [resolved]);

    const setPreference = useCallback((next: ThemePreference) => {
        setPreferenceState(next);
        storePreference(next);
    }, []);

    const value = useMemo(() => ({ preference, resolved, setPreference }), [preference, resolved, setPreference]);

    return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export default ThemeProvider;
