import { useState } from "react";
import { Moon, Play, Sun } from "lucide-react";
import { navigate } from "../App";
import { PULSEKEEP_SUITE_LINE, PULSEKEEP_URL } from "../lib/api";
import { getCurrentTheme, toggleTheme, type Theme } from "../lib/theme";

export function ShieldMark({ size = 22 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="text-ink"
    >
      <path
        d="M12 2.5 20 5.5v6c0 5-3.4 8.6-8 10-4.6-1.4-8-5-8-10v-6l8-3Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="11" r="2.4" fill="#10B981" />
      <path d="M12 13.4v3.1" stroke="#10B981" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(() => getCurrentTheme());
  return (
    <button
      type="button"
      onClick={() => setTheme(toggleTheme())}
      className="flex items-center gap-1.5 rounded-md border border-hairline px-2 py-1.5 text-sm text-muted transition-colors hover:text-ink"
      aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
      title={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
    >
      {theme === "dark" ? <Sun size={14} aria-hidden="true" /> : <Moon size={14} aria-hidden="true" />}
      <span className="hidden sm:inline">{theme === "dark" ? "Light" : "Dark"}</span>
    </button>
  );
}

const LINKS = [
  { href: "/", label: "Product" },
  { href: "/demo", label: "Live demo", icon: Play },
];

export default function TopNav({ current = "/" }: { current?: string }) {
  return (
    <header className="no-print sticky top-0 z-40 border-b border-hairline bg-canvas/90 backdrop-blur">
      <div className="mx-auto flex h-12 max-w-6xl items-center gap-4 px-4">
        <button
          type="button"
          onClick={() => navigate("/")}
          className="flex shrink-0 items-center gap-2 font-semibold tracking-tight text-ink"
          aria-label="ChargeShield home"
        >
          <ShieldMark />
          <span className="text-[15px]">ChargeShield</span>
        </button>
        <nav className="hidden items-center gap-1 sm:flex" aria-label="Main">
          {LINKS.map((l) => (
            <button
              key={l.href}
              type="button"
              onClick={() => navigate(l.href)}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm transition-colors ${
                current === l.href ? "bg-surface text-ink" : "text-muted hover:text-ink"
              }`}
              aria-current={current === l.href ? "page" : undefined}
            >
              {l.icon ? <l.icon size={14} aria-hidden="true" /> : null}
              {l.label}
            </button>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <a
            href={PULSEKEEP_URL}
            className="hidden rounded-md px-2 py-1.5 text-sm text-muted transition-colors hover:text-ink lg:block"
            title={PULSEKEEP_SUITE_LINE}
          >
            PulseKeep
          </a>
          <ThemeToggle />
          <button
            type="button"
            onClick={() => navigate("/demo")}
            className="rounded-md bg-emerald px-3 py-1.5 text-sm font-semibold text-[#09090B] transition-opacity hover:opacity-90"
          >
            Try the demo
          </button>
        </div>
      </div>
    </header>
  );
}
