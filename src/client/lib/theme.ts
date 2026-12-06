/**
 * Theme — auto-detect prefers-color-scheme + manual toggle in TopNav,
 * persisted in localStorage key `chargeshield-theme`, defaulting to
 * system. The no-flash snippet in index.html applies the same key before
 * first paint; this module keeps React state in sync with it.
 */

export type Theme = "light" | "dark";

export const THEME_STORAGE_KEY = "chargeshield-theme";

export function getStoredTheme(): Theme {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === "light" || stored === "dark") return stored;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  } catch {
    return "dark";
  }
}

export function getCurrentTheme(): Theme {
  const attr = document.documentElement.getAttribute("data-theme");
  return attr === "light" ? "light" : "dark";
}

export function applyTheme(theme: Theme): void {
  document.documentElement.setAttribute("data-theme", theme);
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Private mode etc. — theme still applies for this session.
  }
}

export function toggleTheme(): Theme {
  const next: Theme = getCurrentTheme() === "dark" ? "light" : "dark";
  applyTheme(next);
  return next;
}
