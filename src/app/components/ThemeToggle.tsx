/**
 * Shared light/dark theme switch.
 *
 * The button is icon-only: both glyphs live in the DOM and CSS cross-morphs
 * them from the root `data-theme` attribute, so the server HTML and the first
 * client render agree while the boot script's pre-paint theme still wins.
 *
 * Switching themes is enhanced with a circular View Transition anchored on
 * the press point (keyboard activation uses the button centre). Browsers
 * without View Transitions still get the icon/button motion; reduced-motion
 * users get an immediate switch.
 */

import { useRef, useSyncExternalStore, type MouseEvent as ReactMouseEvent } from "react";
import { flushSync } from "react-dom";

export const THEME_KEY = "shotneo.ui.theme";

export type Theme = "light" | "dark";

const listeners = new Set<() => void>();

function readStoredTheme(): Theme | null {
  try {
    const saved = window.localStorage.getItem(THEME_KEY);
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    /* storage blocked: fall back to the root attribute / OS below */
  }
  return null;
}

function readTheme(): Theme {
  if (typeof document === "undefined") return "light";
  const attr = document.documentElement.getAttribute("data-theme");
  if (attr === "light" || attr === "dark") return attr;
  if (typeof window === "undefined") return "light";
  const saved = readStoredTheme();
  if (saved) return saved;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyTheme(theme: Theme, persist: boolean): void {
  if (typeof document === "undefined") return;
  document.documentElement.setAttribute("data-theme", theme);
  if (!persist) return;
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    /* theme lasts for this tab only */
  }
}

function emit(): void {
  listeners.forEach((listener) => listener());
}

function subscribe(onStoreChange: () => void): () => void {
  listeners.add(onStoreChange);

  // Keep other open tabs on the same choice without animating them.
  const onStorage = (event: StorageEvent) => {
    if (event.key !== THEME_KEY) return;
    if (event.newValue !== "light" && event.newValue !== "dark") return;
    if (event.newValue === readTheme()) return;
    applyTheme(event.newValue, false);
    emit();
  };
  if (typeof window !== "undefined") window.addEventListener("storage", onStorage);

  return () => {
    listeners.delete(onStoreChange);
    if (typeof window !== "undefined") window.removeEventListener("storage", onStorage);
  };
}

const getServerTheme = (): Theme => "light";

export default function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, readTheme, getServerTheme);
  const activeTransition = useRef<ViewTransition | null>(null);
  const transitionToken = useRef(0);

  function flip(event: ReactMouseEvent<HTMLButtonElement>): void {
    const next: Theme = readTheme() === "dark" ? "light" : "dark";
    const commit = () => {
      applyTheme(next, true);
      flushSync(emit);
    };

    const root = document.documentElement;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const canReveal =
      !reducedMotion && typeof document.startViewTransition === "function";

    if (!canReveal) {
      commit();
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();
    const keyboard = event.detail === 0;
    const x = keyboard ? rect.left + rect.width / 2 : event.clientX;
    const y = keyboard ? rect.top + rect.height / 2 : event.clientY;
    const radius = Math.ceil(
      Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y)),
    );

    // A newer click supersedes an in-flight reveal; only the latest transition
    // owns cleanup of the transition-suppression class.
    activeTransition.current?.skipTransition();
    const token = ++transitionToken.current;
    root.classList.add("theme-vt");
    root.style.setProperty("--theme-origin-x", `${x}px`);
    root.style.setProperty("--theme-origin-y", `${y}px`);
    root.style.setProperty("--theme-reveal-radius", `${radius}px`);

    try {
      const transition = document.startViewTransition(commit);
      activeTransition.current = transition;
      void transition.finished
        .catch(() => undefined)
        .finally(() => {
          if (transitionToken.current !== token) return;
          activeTransition.current = null;
          root.classList.remove("theme-vt");
        });
    } catch {
      root.classList.remove("theme-vt");
      commit();
    }
  }

  const isDark = theme === "dark";

  return (
    <button
      type="button"
      className="theme-toggle"
      role="switch"
      aria-checked={isDark}
      aria-label="Dark theme"
      title={isDark ? "Switch to light theme" : "Switch to dark theme"}
      onClick={flip}
    >
      <svg
        className="theme-toggle-icon theme-toggle-sun"
        viewBox="0 0 24 24"
        aria-hidden="true"
        focusable="false"
      >
        <circle cx="12" cy="12" r="4.1" fill="currentColor" />
        <g stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none">
          <path d="M12 2.2v2.3M12 19.5v2.3M2.2 12h2.3M19.5 12h2.3" />
          <path d="m5.1 5.1 1.6 1.6M17.3 17.3l1.6 1.6M18.9 5.1l-1.6 1.6M6.7 17.3l-1.6 1.6" />
        </g>
      </svg>
      <svg
        className="theme-toggle-icon theme-toggle-moon"
        viewBox="0 0 24 24"
        aria-hidden="true"
        focusable="false"
      >
        <path
          d="M12 3a9 9 0 1 0 9 9c0-.46-.04-.92-.1-1.36a5.39 5.39 0 0 1-4.4 2.26 5.4 5.4 0 0 1-3.14-9.8A9.1 9.1 0 0 0 12 3Z"
          fill="currentColor"
        />
      </svg>
    </button>
  );
}
