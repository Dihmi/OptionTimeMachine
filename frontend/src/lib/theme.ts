import { useEffect, useState } from "react";

export type Theme = "light" | "dark";

const STORAGE_KEY = "optiongame:theme";

function getInitialTheme(): Theme {
  if (typeof window === "undefined") return "dark";
  try {
    const stored = localStorage.getItem(STORAGE_KEY) as Theme | null;
    if (stored === "light" || stored === "dark") return stored;
  } catch { /* ignore */ }
  if (window.matchMedia?.("(prefers-color-scheme: light)").matches) return "light";
  return "dark";
}

function applyTheme(theme: Theme) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.classList.remove("light", "dark");
  root.classList.add(theme);
  root.style.colorScheme = theme;
}

let currentTheme: Theme = typeof window === "undefined" ? "dark" : getInitialTheme();
const listeners = new Set<(t: Theme) => void>();

function setThemeGlobal(t: Theme) {
  if (t === currentTheme) return;
  currentTheme = t;
  applyTheme(t);
  try { localStorage.setItem(STORAGE_KEY, t); } catch { /* ignore */ }
  listeners.forEach((fn) => fn(t));
}

if (typeof window !== "undefined") {
  applyTheme(currentTheme);
}

export function useTheme(): { theme: Theme; setTheme: (t: Theme) => void; toggle: () => void } {
  const [theme, setLocal] = useState<Theme>(currentTheme);

  useEffect(() => {
    listeners.add(setLocal);
    if (currentTheme !== theme) setLocal(currentTheme);
    return () => { listeners.delete(setLocal); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    theme,
    setTheme: setThemeGlobal,
    toggle: () => setThemeGlobal(currentTheme === "dark" ? "light" : "dark"),
  };
}

function cssVar(name: string): string {
  if (typeof window === "undefined") return "#000";
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || "#000";
}

export function useChartColors() {
  const { theme } = useTheme();
  void theme;
  return {
    theme,
    grid: cssVar("--chart-grid"),
    axis: cssVar("--chart-axis"),
    text: cssVar("--text"),
    up: cssVar("--up"),
    down: cssVar("--down"),
    violet: cssVar("--violet"),
    cyan: cssVar("--cyan"),
    pink: cssVar("--pink"),
    amber: cssVar("--amber"),
    surface: cssVar("--surface"),
    sma20: cssVar("--sma20"),
    sma50: cssVar("--sma50"),
  };
}
