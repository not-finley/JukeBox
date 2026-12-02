import { createContext, useContext } from "react";
import { DEFAULT_PREFERENCE, type ResolvedTheme, type ThemePreference } from "@/lib/theme";

export interface ThemeContextValue {
    preference: ThemePreference;
    resolved: ResolvedTheme;
    setPreference: (preference: ThemePreference) => void;
}

export const ThemeContext = createContext<ThemeContextValue>({
    preference: DEFAULT_PREFERENCE,
    resolved: "dark",
    setPreference: () => {},
});

export const useTheme = () => useContext(ThemeContext);
