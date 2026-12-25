"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type Theme = "deep-space" | "editorial";

export const THEME_STORAGE_KEY = "sajid-theme";

const LIGHT_QUERY = "(prefers-color-scheme: light)";

/* Keep in sync with the inline bootstrap script in index.html. */
function systemTheme(): Theme {
  if (typeof window === "undefined") return "deep-space";
  return window.matchMedia(LIGHT_QUERY).matches ? "editorial" : "deep-space";
}

function readStoredTheme(): Theme | null {
  if (typeof window === "undefined") return null;
  try {
    const value = window.localStorage.getItem(THEME_STORAGE_KEY);
    return value === "editorial" || value === "deep-space" ? value : null;
  } catch {
    return null;
  }
}

function themeFromDom(): Theme | null {
  if (typeof document === "undefined") return null;
  const value = document.documentElement.dataset.theme;
  return value === "editorial" || value === "deep-space" ? value : null;
}

function applyTheme(theme: Theme, persist = false) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.style.colorScheme = theme === "editorial" ? "light" : "dark";

  const meta = document.head.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute("content", theme === "editorial" ? "#f5f2ec" : "#000000");
  }

  if (persist) {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      /* Storage can be blocked (private mode / embedded webview); the toggle
         still works for the current page load. */
    }
  }
}

type ThemeContextValue = {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
};

const ThemeContext = createContext<ThemeContextValue>({
  theme: "deep-space",
  setTheme: () => {},
  toggleTheme: () => {},
});

/* useLayoutEffect on the client so the first state sync happens before paint;
   useEffect on the server to avoid React's SSR warning. */
const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

export function ThemeProvider({ children }: { children: ReactNode }) {
  /* Constant initial value keeps SSR prerender and client hydration identical;
     the layout effect then adopts the theme the inline script already set. */
  const [theme, setThemeState] = useState<Theme>("deep-space");

  useIsomorphicLayoutEffect(() => {
    const initial = themeFromDom() ?? readStoredTheme() ?? systemTheme();
    setThemeState(initial);
    applyTheme(initial);
  }, []);

  /* Follow OS changes only while the visitor has not made a manual choice. */
  useEffect(() => {
    const media = window.matchMedia(LIGHT_QUERY);
    const onChange = () => {
      if (readStoredTheme() !== null) return;
      const next: Theme = media.matches ? "editorial" : "deep-space";
      applyTheme(next);
      setThemeState(next);
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  const setTheme = useCallback((next: Theme) => {
    applyTheme(next, true);
    setThemeState(next);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === "deep-space" ? "editorial" : "deep-space");
  }, [setTheme, theme]);

  const value = useMemo(
    () => ({ theme, setTheme, toggleTheme }),
    [theme, setTheme, toggleTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
