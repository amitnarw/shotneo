/**
 * Shared light/dark theme switch.
 *
 * The control is a pill scene switch (Pinterest day/night pin): a sun/moon
 * orb thumb slides over a clipped sky track whose day/night scenes crossfade
 * from the root `data-theme` attribute, so the server HTML and the first
 * client render agree while the boot script's pre-paint theme still wins.
 *
 * The switch is choreographed in CSS + a phased View Transition:
 *  1. the orb morphs sun <-> moon (crossfade + scale/rotate) and starts
 *     sliding, driven by a temporary `tt-anim-to-*` class on the toggle,
 *     while the page still shows the old theme;
 *  2. ~160ms in, a circular View Transition anchored on the toggle flips
 *     the root theme and expands the new page from the toggle — the new
 *     snapshot captures the orb at its final state, so the orb's remaining
 *     travel coincides with the circle firing instead of being seen
 *     (a snapshot is a static image; it cannot animate the orb inside it).
 * The sky crossfades just behind the orb, stars twinkle at night, clouds
 * drift left->right constantly by day and drift off as night falls, sun
 * rays rotate by day, and a `theme-switching` window runs the landing
 * squash. Page colours are never transitioned page-wide (that repainted
 * everything per frame and janked). Browsers without View Transitions
 * just get the orb morph over the snapped page; reduced-motion users get
 * an immediate switch with no animation.
 */

import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type MouseEvent as ReactMouseEvent,
} from "react";
import { flushSync } from "react-dom";

type AnimPhase = "to-dark" | "to-light";

type ViewTransitionLike = { finished: Promise<void> };
type StartViewTransition = (update: () => void) => ViewTransitionLike;

function getStartViewTransition(): StartViewTransition | null {
  if (typeof document === "undefined") return null;
  const candidate = (
    document as unknown as { startViewTransition?: StartViewTransition }
  ).startViewTransition;
  return typeof candidate === "function" ? candidate.bind(document) : null;
}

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
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const [phase, setPhase] = useState<AnimPhase | null>(null);
  const switchingTimer = useRef<number | null>(null);
  const revealTimer = useRef<number | null>(null);
  const busyRef = useRef(false);

  useEffect(
    () => () => {
      if (switchingTimer.current !== null) window.clearTimeout(switchingTimer.current);
      if (revealTimer.current !== null) window.clearTimeout(revealTimer.current);
    },
    [],
  );

  function flip(event: ReactMouseEvent<HTMLButtonElement>): void {
    // A sequence is already running (~780ms); ignore re-clicks rather than
    // stack timers or flip mid-transition. The button stays enabled so
    // keyboard focus is never dropped.
    if (busyRef.current) return;

    const next: Theme = readTheme() === "dark" ? "light" : "dark";
    const root = document.documentElement;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const startViewTransition = getStartViewTransition();

    const applyNow = (): void => {
      applyTheme(next, true);
      flushSync(emit);
    };

    // Reduced motion, or no View Transitions: flip immediately. Motion
    // users without VT still get the orb morph over the snapped page;
    // reduced-motion users get neither (CSS kills the animations).
    if (reducedMotion || !startViewTransition) {
      if (!reducedMotion) {
        root.classList.add("theme-switching");
        if (switchingTimer.current !== null) window.clearTimeout(switchingTimer.current);
        switchingTimer.current = window.setTimeout(() => {
          root.classList.remove("theme-switching");
          switchingTimer.current = null;
        }, 600);
      }
      applyNow();
      return;
    }

    busyRef.current = true;

    // Capture the reveal origin now: React clears event.currentTarget
    // after the handler returns, so reading it inside the timer below
    // would throw and abort the flip mid-sequence.
    const rect = event.currentTarget.getBoundingClientRect();
    const originX = rect.left + rect.width / 2;
    const originY = rect.top + rect.height / 2;

    // Phase 1: the local animating class drives the orb morph/slide and
    // the scene crossfade while the page keeps the old theme.
    flushSync(() => setPhase(next === "dark" ? "to-dark" : "to-light"));

    revealTimer.current = window.setTimeout(() => {
      revealTimer.current = null;

      // Phase 2: flip the root theme inside the View Transition. The new
      // snapshot captures the finished toggle (anim class removed, root
      // attribute already at its target — same computed values, so the
      // live orb transition continues underneath uninterrupted).
      const cx = originX;
      const cy = originY;
      const radius = Math.hypot(
        Math.max(cx, window.innerWidth - cx),
        Math.max(cy, window.innerHeight - cy),
      );
      root.style.setProperty("--theme-origin-x", `${cx}px`);
      root.style.setProperty("--theme-origin-y", `${cy}px`);
      root.style.setProperty("--theme-reveal-radius", `${radius}px`);
      root.classList.add("theme-switching");

      const cleanup = (): void => {
        root.style.removeProperty("--theme-origin-x");
        root.style.removeProperty("--theme-origin-y");
        root.style.removeProperty("--theme-reveal-radius");
        busyRef.current = false;
      };

      try {
        const transition = startViewTransition(() => {
          flushSync(() => {
            applyTheme(next, true);
            emit();
            setPhase(null);
          });
        });
        transition.finished.then(cleanup, cleanup);
      } catch {
        // VT refused to start: land the flip directly.
        flushSync(() => {
          applyTheme(next, true);
          emit();
          setPhase(null);
        });
        cleanup();
      }

      if (switchingTimer.current !== null) window.clearTimeout(switchingTimer.current);
      switchingTimer.current = window.setTimeout(() => {
        root.classList.remove("theme-switching");
        switchingTimer.current = null;
      }, 650);
    }, 160);
  }

  const isDark = theme === "dark";

  const starField = (
    <g fill="#ffffff">
      <circle className="tt-star" cx="7" cy="7" r="0.8" />
      <circle className="tt-star" cx="14" cy="4" r="0.6" style={{ animationDelay: "-0.5s" }} />
      <circle className="tt-star" cx="22" cy="9" r="0.9" style={{ animationDelay: "-1.1s" }} />
      <circle className="tt-star" cx="31" cy="5" r="0.7" style={{ animationDelay: "-1.7s" }} />
      <circle className="tt-star" cx="39" cy="10" r="0.6" style={{ animationDelay: "-0.3s" }} />
      <circle className="tt-star" cx="47" cy="6" r="0.8" style={{ animationDelay: "-2.2s" }} />
      <circle className="tt-star" cx="55" cy="12" r="0.7" style={{ animationDelay: "-0.9s" }} />
      <circle className="tt-star" cx="12" cy="13" r="0.5" style={{ animationDelay: "-1.9s" }} />
      <circle className="tt-star" cx="43" cy="14" r="0.5" style={{ animationDelay: "-0.6s" }} />
      <path className="tt-star" d="M27 11v6M24 14h6" stroke="#ffffff" strokeWidth="1.1" strokeLinecap="round" fill="none" />
      <path className="tt-star" d="M52 3v4M50 5h4" stroke="#ffffff" strokeWidth="1" strokeLinecap="round" fill="none" />
    </g>
  );

  // Cloud puffs as [cx, cy, rx, ry] ellipse clusters spread across the
  // full 64-unit track width. Each drift layer renders its puffs twice —
  // once at base position and once shifted +64 units — while translating
  // -64 -> 0, so the loop point is pixel-identical and the left->right
  // drift never jumps (see .tt-cloud-drift in styles.css).
  const backPuffs: ReadonlyArray<readonly [number, number, number, number]> = [
    [6, 7.5, 5, 1.9],
    [10.5, 9, 3.8, 1.6],
    [30, 9.5, 5.5, 2],
    [34.5, 11, 4, 1.7],
    [52, 8, 5, 1.9],
    [56, 9.5, 3.8, 1.6],
  ];
  const frontPuffs: ReadonlyArray<readonly [number, number, number, number]> = [
    [16, 14, 4.6, 1.8],
    [20, 15.5, 3.4, 1.5],
    [40, 12, 5, 1.9],
    [44.5, 13.5, 3.6, 1.5],
    [60, 15.5, 4.2, 1.6],
  ];
  const renderPuffs = (
    puffs: ReadonlyArray<readonly [number, number, number, number]>,
  ) =>
    puffs.map(([cx, cy, rx, ry], i) => (
      <ellipse key={i} cx={cx} cy={cy} rx={rx} ry={ry} />
    ));

  return (
    <button
      type="button"
      className={`theme-toggle${phase ? ` tt-anim-${phase}` : ""}`}
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      title={isDark ? "Switch to light theme" : "Switch to dark theme"}
      onClick={flip}
    >
      <span className="tt-track" aria-hidden="true">
        <svg className="tt-scene tt-scene-day" viewBox="0 0 64 32" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
          <defs>
            <linearGradient id={`${uid}-day`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#4fb2f5" />
              <stop offset="0.55" stopColor="#8fd4ff" />
              <stop offset="1" stopColor="#dff4ff" />
            </linearGradient>
          </defs>
          <rect width="64" height="32" fill={`url(#${uid}-day)`} />
          <circle cx="15" cy="12" r="8" fill="#ffedb0" opacity="0.55" />
          <path className="tt-hill" d="M0 27 Q14 21 30 25 T64 23 V32 H0 Z" fill="#3fae7c" opacity="0.55" />
          <g className="tt-clouds" fill="#ffffff" opacity="0.92">
            <g className="tt-cloud-drift tt-cloud-drift-back">
              {renderPuffs(backPuffs)}
              <g transform="translate(64 0)">{renderPuffs(backPuffs)}</g>
            </g>
            <g className="tt-cloud-drift tt-cloud-drift-front">
              {renderPuffs(frontPuffs)}
              <g transform="translate(64 0)">{renderPuffs(frontPuffs)}</g>
            </g>
          </g>
        </svg>
        <svg className="tt-scene tt-scene-night" viewBox="0 0 64 32" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
          <defs>
            <linearGradient id={`${uid}-night`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#120e2e" />
              <stop offset="0.55" stopColor="#2e2a63" />
              <stop offset="1" stopColor="#171236" />
            </linearGradient>
          </defs>
          <rect width="64" height="32" fill={`url(#${uid}-night)`} />
          {starField}
        </svg>
        <span className="tt-thumb">
          <span className="tt-orb tt-orb-sun" />
          <span className="tt-orb tt-orb-moon">
            <span className="tt-crater tt-crater-1" />
            <span className="tt-crater tt-crater-2" />
            <span className="tt-crater tt-crater-3" />
          </span>
        </span>
      </span>
    </button>
  );
}
