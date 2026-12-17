/**
 * The landing page — shotneo's front door (Direction C, docs/19).
 *
 * Everything below is static: pre-rendered template images in /landing (made by
 * scripts/make-landing-assets.ts), no canvas work and no network calls, so first
 * paint is instant and the page reads correctly even before/without JavaScript
 * doing anything clever. Showcase cards link straight to the builder.
 */

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import {
  BadgeCheck,
  Gift,
  Layers,
  Moon,
  PackageCheck,
  Play,
  ShieldCheck,
  Smartphone,
  Sun,
} from "lucide-react";
import { Link } from "react-router";
import LandingFooter from "./components/LandingFooter";
import LandingHero from "./components/LandingHero";
import LandingScaling from "./components/LandingScaling";
import LandingShowcase, { SHOWCASE_TEMPLATE_COUNT } from "./components/LandingShowcase";
import LandingTransform from "./components/LandingTransform";

export const THEME_KEY = "shotneo.ui.theme";

/** Spiral-whirl halo for the launch band above the footer (after
 *  the Cosmos hero): small photographic tiles (public/launch, CC
 *  photos via scripts/make-launch-assets.mjs) distributed evenly
 *  by arc length along an inward spiral around the centred
 *  badge/headline/CTAs. Tiles enter at the outer edge, whirl
 *  clockwise inward while shrinking (size attenuation) and the
 *  inner ones fade out — the airy depth of the reference comes
 *  from that attenuation plus a radial centre mask, not from
 *  crisp full-size cards everywhere. The whirl is drawn on a
 *  canvas (see the effect in LandingScreen below); the DOM tiles
 *  in markup are the static fallback for no-JS and small screens,
 *  placed on the same spiral. Decorative only (aria-hidden). */
export const LAUNCH_PHOTOS: readonly string[] = [
  "/launch/neon-party.webp",
  "/launch/dj.webp",
  "/launch/food-spread.webp",
  "/launch/toast-friends.webp",
  "/launch/rooftop-party.webp",
  "/launch/festival-crowd.webp",
  "/launch/bar-night.webp",
  "/launch/balloons-party.webp",
  "/launch/dinner-table.webp",
  "/launch/venue-lights.webp",
  "/launch/concert.webp",
  "/launch/live-band.webp",
  "/launch/wine-glasses.webp",
  "/launch/restaurant.webp",
  "/launch/dessert.webp",
  "/launch/cocktails.webp",
  "/launch/picnic-spread.webp",
  "/launch/rooftop-sunset.webp",
  "/launch/chef-plating.webp",
  "/launch/market-food.webp",
  "/launch/cake-sparkler.webp",
  "/launch/singer-stage.webp",
  "/launch/wedding-dance.webp",
  "/launch/party-dance.webp",
  "/launch/wedding-bokeh.webp",
  "/launch/coffee-friends.webp",
];

/** Portrait tile aspect (width/height, 3:4). The launch photos
 *  are landscape; sprites cover-crop them into portrait tiles
 *  like the reference, and the fallback markup uses the same
 *  aspect so both layers compose identically. */
export const LAUNCH_TILE_ASPECT = 0.75;

/** Whirl tuning. `period` is seconds for a tile to travel the full
 *  spiral (outer edge to centre); `start` is the arc offset at
 *  rest, chosen so the first frame composes like the reference.
 *  Three turns = three visible circles; 26 slots = one per photo,
 *  so the live whirl and the static fallback carry the same tiles. */
export const LAUNCH_SPIRAL = {
  turns: 3,
  slots: 26,
  period: 158,
  start: 0.11,
  /** Fraction of the path over which tiles fade in/out at the ends. */
  fade: 0.08,
  /** Exponent shrinking tiles toward the centre. */
  attenuation: 0.35,
};

/** Focal point of the halo, in band-%: the centre of the
 *  badge/headline/button block. The canvas centre mask in
 *  styles.css is centred on the same point — keep the two in sync. */
export const LAUNCH_FOCAL = { x: 50, y: 46 };

function wrap01(value: number): number {
  return ((value % 1) + 1) % 1;
}

/** Arc-length tables for the unit spiral, built once. The spiral
 *  is Archimedean: radius shrinks linearly with the parameter u
 *  while the angle winds `turns` times (clockwise on screen,
 *  since y is down). Slots are spaced by arc length, not by u,
 *  so tiles keep an even pitch all the way in. */
const SPIRAL_SAMPLES = 1024;
let spiralTable: { params: number[]; cum: number[]; total: number } | null = null;

function spiralParamPoint(u: number): { x: number; y: number } {
  const r = 1 - u;
  const a = u * LAUNCH_SPIRAL.turns * Math.PI * 2;
  return { x: r * Math.cos(a), y: r * Math.sin(a) };
}

function getSpiralTable(): { params: number[]; cum: number[]; total: number } {
  if (spiralTable) return spiralTable;
  const params: number[] = [];
  const cum: number[] = [];
  let total = 0;
  let prev = spiralParamPoint(0);
  for (let i = 0; i <= SPIRAL_SAMPLES; i++) {
    const u = i / SPIRAL_SAMPLES;
    const p = spiralParamPoint(u);
    if (i > 0) total += Math.hypot(p.x - prev.x, p.y - prev.y);
    params.push(u);
    cum.push(total);
    prev = p;
  }
  spiralTable = { params, cum, total };
  return spiralTable;
}

export interface LaunchSpiralPoint {
  /** Unit-spiral coordinates (outer radius = 1), y down. */
  x: number;
  y: number;
  /** Unit tangent along the spiral (direction of travel). */
  tx: number;
  ty: number;
  /** Distance from centre in outer-radius units (1 at edge, 0 at centre). */
  radius: number;
}

/** Point on the spiral at arc-length fraction `frac` (0 = outer
 *  edge, 1 = centre; wraps). Pure, so tests/renderer share it. */
export function launchSpiralPoint(frac: number): LaunchSpiralPoint {
  const table = getSpiralTable();
  const target = wrap01(frac) * table.total;
  let lo = 0;
  let hi = table.cum.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if ((table.cum[mid] as number) <= target) lo = mid;
    else hi = mid - 1;
  }
  const i = Math.min(lo, table.cum.length - 2);
  const segStart = table.cum[i] as number;
  const segLen = (table.cum[i + 1] as number) - segStart;
  const t = segLen > 0 ? (target - segStart) / segLen : 0;
  const u =
    (table.params[i] as number) +
    ((table.params[i + 1] as number) - (table.params[i] as number)) * t;
  const p = spiralParamPoint(u);
  const omega = LAUNCH_SPIRAL.turns * Math.PI * 2;
  const r = 1 - u;
  const a = omega * u;
  const dx = -Math.cos(a) - r * Math.sin(a) * omega;
  const dy = -Math.sin(a) + r * Math.cos(a) * omega;
  const len = Math.hypot(dx, dy) || 1;
  return { x: p.x, y: p.y, tx: dx / len, ty: dy / len, radius: r };
}

/** Opacity of a tile at arc fraction `frac`: fades in over the
 *  outer `fade` of the path and out over the inner `fade`. */
export function launchSpiralAlpha(frac: number): number {
  const f = wrap01(frac);
  const { fade } = LAUNCH_SPIRAL;
  return Math.max(0, Math.min(1, f / fade, (1 - f) / fade));
}

/** Size multiplier for a tile at `radius` (outer units): outer
 *  tiles full size, shrinking toward the centre. */
export function launchSpiralScale(radius: number): number {
  const r = Math.max(0, Math.min(1, radius));
  return r ** LAUNCH_SPIRAL.attenuation;
}

/** Arc offset of the whirl after `elapsedSeconds` of motion. */
export function launchWhirlOffset(elapsedSeconds = 0): number {
  return wrap01(LAUNCH_SPIRAL.start + elapsedSeconds / LAUNCH_SPIRAL.period);
}

interface LaunchSprite {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
}

function traceRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Pre-rendered rounded tile for one photo at one area class:
 *  cover-cropped to the class area at the fixed portrait aspect
 *  (LAUNCH_TILE_ASPECT), with the reference's faint dark border.
 *  Sprites are drawn rotated/scaled per frame instead of
 *  clipping images live. */
function createLaunchSprite(
  img: HTMLImageElement,
  area: number,
  supersample: number,
): LaunchSprite | null {
  if (!img.naturalWidth || !img.naturalHeight) return null;
  const srcAspect = img.naturalWidth / img.naturalHeight;
  const w = Math.sqrt(area * LAUNCH_TILE_ASPECT);
  const h = w / LAUNCH_TILE_ASPECT;
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.ceil(w * supersample));
  canvas.height = Math.max(1, Math.ceil(h * supersample));
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.scale(supersample, supersample);
  const radius = Math.min(10, h * 0.18);
  traceRoundRect(ctx, 0, 0, w, h, radius);
  ctx.clip();
  let dw = w;
  let dh = h;
  if (srcAspect > LAUNCH_TILE_ASPECT) dw = h * srcAspect;
  else dh = w / srcAspect;
  ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
  traceRoundRect(ctx, 1, 1, w - 2, h - 2, Math.max(0, radius - 1));
  ctx.strokeStyle = "rgba(0,0,0,0.12)";
  ctx.lineWidth = 2;
  ctx.stroke();
  return { canvas, width: w, height: h };
}

/** Tile areas (CSS px² at desktop scale) for the three size
 *  classes, cycled across slots like the reference. */
const LAUNCH_TILE_AREAS = [4400, 6000, 3000];

/** Elliptical reach of the spiral in band-% from the focal point:
 *  x radius as % of band width, y radius as % of band height.
 *  The canvas renderer uses the same proportions in px, so the
 *  static fallback and the live whirl compose the same way. */
export const LAUNCH_REACH = { x: 52, y: 66 };

function initialTheme(): "light" | "dark" {
  if (typeof document === "undefined" || typeof window === "undefined") return "light";
  const attr = document.documentElement.getAttribute("data-theme");
  if (attr === "dark" || attr === "light") return attr;
  try {
    const saved = window.localStorage.getItem(THEME_KEY);
    if (saved === "dark" || saved === "light") return saved;
  } catch {
    /* storage blocked: follow the OS below */
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function ThemeToggle() {
  const [theme, setTheme] = useState<"light" | "dark">(initialTheme);

  function flip() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    try {
      window.localStorage.setItem(THEME_KEY, next);
    } catch {
      /* theme lasts for this tab only */
    }
  }

  return (
    <button
      type="button"
      className="theme-toggle inline-flex min-h-11 shrink-0 items-center gap-2 rounded-none border-0 bg-transparent px-1.5 py-2 text-sm font-semibold text-hero-fg transition-opacity duration-200 hover:opacity-70 [.nav-solid_&]:[text-shadow:0_0_14px_var(--hero-bg),0_0_8px_var(--hero-bg),0_0_3px_var(--hero-bg)]"
      aria-pressed={theme === "dark"}
      aria-label="Dark theme"
      onClick={flip}
    >
      {theme === "dark" ? (
        <Sun size={16} aria-hidden="true" />
      ) : (
        <Moon size={16} aria-hidden="true" />
      )}
      <span className="toggle-label">Dark theme</span>
    </button>
  );
}

const PROOF: Array<[string, string]> = [
  [
    "Free, with no account and no watermark",
    "No account needed, no watermark, and no limit on exports. It renders on your device, so there's no server cost to charge you for.",
  ],
  [
    "Your screenshots never leave this tab",
    "Your images are opened and drawn right here. Close the tab and they're gone. Nothing is stored anywhere else.",
  ],
  [
    "Exact pixels, no alpha channel",
    "Apple quietly rejects PNGs with transparency. We check every file before saving the ZIP, and the README says which folder goes in which slot.",
  ],
  [
    "Specs checked December 2026",
    "We checked these sizes against Apple's and Google's help pages in December 2026. The size checker covers the full list if you want to check your own files.",
  ],
];

const FAQ: Array<[string, string]> = [
  [
    "Which sizes do I get?",
    "The default ZIP has iPhone medium (required: 1179×2556 or 1206×2622) and iPhone large (optional: 1320×2868) for the App Store. For Google Play you get 1080×1920 screenshots and the 1024×500 feature graphic. Every PNG is the exact size, with no transparency. The README in the ZIP says which folder goes where. The checker covers the rest of Apple's list too, including landscape, iPad sizes, and iPhone Duo.",
  ],
  [
    "Is it really free?",
    "Yes. There is no account needed, no watermark and no export limit. Rendering happens on your device, so there is no server cost to pass on to you.",
  ],
  [
    "Are my screenshots uploaded anywhere?",
    "No. Your images stay in this browser tab and never leave it. If you use the optional AI headline button in dev builds, only text summaries are sent. Never images.",
  ],
  [
    "Does it work for iPad, tablets or Mac?",
    "Not yet. The builder only does iPhone and Android phone screenshots. The checker already handles iPad, tablet, and desktop sizes, and exports for those are next.",
  ],
  [
    "How do I publish the result?",
    "Download the ZIP and upload each folder to the matching slot in App Store Connect or Play Console. The README.txt inside the ZIP names every folder.",
  ],
];

/** App Store mark. Lucide has no brand logo (its `Apple` is a fruit
 *  outline), so the filled apple silhouette is drawn inline; it inherits
 *  the rail colour via currentColor in both themes. */
function AppleLogo() {
  return (
    <svg width="18" height="24" viewBox="0 0 384 512" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z"
      />
    </svg>
  );
}

/** The crossed-tape marquee under the hero: each entry is an icon chip
 *  plus its mono label on the front tape, and the label alone on the back
 *  tape. The screen-reader sentence below the hero says the same thing. */
const ICON_RAIL: Array<{ label: string; icon: ReactNode }> = [
  { label: "App Store", icon: <AppleLogo /> },
  {
    label: "Google Play",
    icon: <Play size={22} fill="currentColor" strokeWidth={1.25} aria-hidden="true" />,
  },
  {
    label: "Exact store sizes",
    icon: <Smartphone size={23} strokeWidth={1.8} aria-hidden="true" />,
  },
  {
    label: `${SHOWCASE_TEMPLATE_COUNT} templates`,
    icon: <Layers size={23} strokeWidth={1.8} aria-hidden="true" />,
  },
  {
    label: "Nothing uploaded",
    icon: <ShieldCheck size={23} strokeWidth={1.8} aria-hidden="true" />,
  },
  {
    label: "No watermark",
    icon: <BadgeCheck size={23} strokeWidth={1.8} aria-hidden="true" />,
  },
  { label: "Free forever", icon: <Gift size={23} strokeWidth={1.8} aria-hidden="true" /> },
  {
    label: "ZIP download",
    icon: <PackageCheck size={23} strokeWidth={1.8} aria-hidden="true" />,
  },
];

/** Repeats of ICON_RAIL inside each loop half. With labels, three keep a
 *  half (~4,500px) wider than the tilted tape on any common viewport, so
 *  the -50% loop never shows an empty stretch. */
const ICON_RAIL_REPEATS = 3;

/** Shared landing section heading + lede recipes. Kept as complete class
 *  strings so Tailwind scans every variant and the call sites stay readable. */
const LANDING_H2 =
  "m-0 mb-2.5 text-[44px] leading-[1.05] font-[820] tracking-[-0.015em] [font-stretch:110%] text-balance max-[900px]:text-[30px]";
const LANDING_LEDE = "m-0 mb-[38px] max-w-[54ch] text-[17px] leading-[1.55]";
const LANDING_NAV_LINK =
  "inline-flex min-h-10 items-center rounded-full px-5 text-[15px] font-semibold whitespace-nowrap text-hero-pill-fg no-underline hover:bg-hero-pill-hover hover:text-hero-fg max-[760px]:text-sm";

/** Landing nav shell: the sticky transparent header that expands to the full
 *  viewport width once `.nav-solid` is toggled on scroll, plus its frosted
 *  `::before` veil. `landing-nav` stays as the JS/test hook class. */
const LANDING_NAV =
  "landing-nav sticky top-0 z-40 mx-auto w-[min(1300px,calc(100%_-_48px))] bg-transparent pt-4 pb-3 text-hero-fg transition-[width] duration-[350ms] ease-[ease] before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:-bottom-14 before:-z-[1] before:opacity-0 before:transition-opacity before:duration-300 before:ease-[ease] before:content-[''] before:backdrop-blur-[16px] before:backdrop-saturate-[1.4] before:[-webkit-mask-image:linear-gradient(to_bottom,#000000_0%,#000000_40%,transparent_100%)] before:[mask-image:linear-gradient(to_bottom,#000000_0%,#000000_40%,transparent_100%)] [&.nav-solid]:w-full [&.nav-solid]:before:opacity-100";

/** Primary CTA in the landing nav: the same tokenised orange pressable recipe
 *  as components/Button (.btn/.btn-primary in styles.css) expressed as
 *  Tailwind utilities, with the inherited nav text-shadow cancelled while
 *  scrolled. */
const LANDING_NAV_CTA =
  "inline-flex h-8 min-h-8 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-[10px] border-0 bg-[image:var(--btn-primary-bg)] px-3 text-[13.5px] font-semibold tracking-[-0.01em] whitespace-nowrap text-[var(--btn-primary-fg)] no-underline shadow-[var(--btn-primary-shadow)] transition-[filter,scale,translate,box-shadow] duration-150 ease-out select-none outline-none [.nav-solid_&]:[text-shadow:none] hover:[filter:var(--btn-primary-hover-filter)] focus-visible:shadow-[var(--btn-primary-focus-shadow)] active:translate-y-[var(--btn-press-y)] active:scale-[var(--btn-press-scale)] active:shadow-[var(--btn-primary-active-shadow)] active:focus-visible:shadow-[var(--btn-primary-active-focus-shadow)] disabled:pointer-events-none disabled:opacity-60 motion-reduce:transition-none";

/** Full Tailwind recipes for the launch band's pill pair. Kept as complete
 *  class strings so utility scanning sees every variant and both themes
 *  stay readable at the call site. */
const LAUNCH_PRIMARY_BUTTON =
  "inline-flex min-h-[27px] items-center justify-center whitespace-nowrap rounded-full border border-ink bg-ink px-3.5 py-[5px] text-xs leading-normal font-medium text-white no-underline transition-colors hover:border-brand hover:bg-brand hover:text-white dark:border-white dark:bg-white dark:text-night dark:hover:border-brand dark:hover:bg-brand dark:hover:text-white";
const LAUNCH_SECONDARY_BUTTON =
  "inline-flex min-h-[27px] items-center justify-center whitespace-nowrap rounded-full border border-transparent bg-black/5 px-3.5 py-[5px] text-xs leading-normal font-medium text-ink no-underline transition-colors hover:border-black/20 dark:bg-white/10 dark:text-white dark:hover:border-white/25";

export default function LandingScreen() {
  const rootRef = useRef<HTMLElement | null>(null);
  const whirlRef = useRef<HTMLCanvasElement | null>(null);

  // Launch-band spiral whirl on canvas: tiles travel the inward
  // spiral (see launchSpiralPoint), rotated along the tangent and
  // shrinking/fading as they near the centre. Runs independently
  // of the GSAP intro below (no chunk wait) and of reduced motion:
  // under reduced motion it draws a single static spiral frame.
  // The DOM tiles in markup stay visible until every photo has
  // loaded and the canvas fades in over them (no-JS fallback).
  useEffect(() => {
    const canvas = whirlRef.current;
    if (!canvas) return;
    const band = canvas.closest<HTMLElement>(".launch-band");
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx || !band) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const supersample = Math.min(2, window.devicePixelRatio || 1);
    const sprites = new Map<string, LaunchSprite>();
    let cancelled = false;
    let viewW = 0;
    let viewH = 0;
    let dpr = 1;

    const sizeCanvas = () => {
      viewW = canvas.clientWidth;
      viewH = canvas.clientHeight;
      if (!viewW || !viewH) return;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(viewW * dpr);
      canvas.height = Math.round(viewH * dpr);
    };

    const draw = (elapsed: number) => {
      if (!viewW || !viewH) return;
      const scale = Math.max(0.45, Math.min(1.05, viewW / 1440));
      // Wide bands fit the spiral as an ellipse (LAUNCH_REACH);
      // tall bands keep it circular at a radius that pushes the
      // outer turns offscreen, so the visible arcs stay diagonal
      // instead of compressing into rows beside the headline.
      let rx = (LAUNCH_REACH.x / 100) * viewW;
      let ry = (LAUNCH_REACH.y / 100) * viewH;
      if (viewW < viewH) {
        rx = viewH * 0.62;
        ry = viewH * 0.62;
      }
      const cx = (LAUNCH_FOCAL.x / 100) * viewW;
      const cy = (LAUNCH_FOCAL.y / 100) * viewH;
      const offset = launchWhirlOffset(elapsed);
      const slots = LAUNCH_SPIRAL.slots;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, viewW, viewH);
      for (let i = 0; i < slots; i++) {
        const frac = (i / slots + offset) % 1;
        const alpha = launchSpiralAlpha(frac);
        if (alpha < 0.01) continue;
        const sprite = sprites.get(
          `${i % LAUNCH_PHOTOS.length}:${i % LAUNCH_TILE_AREAS.length}`,
        );
        if (!sprite) continue;
        const p = launchSpiralPoint(frac);
        const atten = launchSpiralScale(p.radius);
        const dw = sprite.width * scale * atten;
        const dh = sprite.height * scale * atten;
        const x = cx + p.x * rx;
        const y = cy + p.y * ry;
        const cull = Math.max(dw, dh) * 0.75;
        if (x + cull < 0 || x - cull > viewW || y + cull < 0 || y - cull > viewH) continue;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(Math.atan2(p.ty * ry, p.tx * rx));
        ctx.globalAlpha = alpha;
        ctx.drawImage(sprite.canvas, -dw / 2, -dh / 2, dw, dh);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    };

    let elapsed = 0;
    let lastTick = -1;
    let visible = false;
    let raf = 0;
    const tick = (now: number) => {
      if (cancelled) return;
      raf = requestAnimationFrame(tick);
      if (lastTick < 0) {
        lastTick = now;
        return;
      }
      const dt = Math.min((now - lastTick) / 1000, 0.1);
      lastTick = now;
      if (!visible || document.hidden) return;
      elapsed += dt;
      draw(elapsed);
    };

    sizeCanvas();
    const bandObserver = new IntersectionObserver(
      ([entry]) => {
        visible = entry?.isIntersecting ?? false;
      },
      { threshold: 0.02 },
    );
    bandObserver.observe(band);
    const resizeObserver = new ResizeObserver(() => {
      sizeCanvas();
      draw(elapsed);
    });
    resizeObserver.observe(canvas);

    let settled = 0;
    let live = false;
    const markLive = () => {
      if (live || cancelled) return;
      live = true;
      canvas.classList.add("launch-whirl-ready");
      band.classList.add("launch-whirl-live");
      draw(elapsed);
      if (!reduced) raf = requestAnimationFrame(tick);
    };
    LAUNCH_PHOTOS.forEach((src, photoIndex) => {
      const img = new Image();
      img.decoding = "async";
      img.src = src;
      let done = false;
      const settle = () => {
        if (done || cancelled) return;
        done = true;
        LAUNCH_TILE_AREAS.forEach((area, classIndex) => {
          const sprite = createLaunchSprite(img, area, supersample);
          if (sprite) sprites.set(`${photoIndex}:${classIndex}`, sprite);
        });
        settled += 1;
        draw(elapsed);
        if (settled === LAUNCH_PHOTOS.length) markLive();
      };
      img.addEventListener("load", settle, { once: true });
      img.addEventListener("error", settle, { once: true });
      if (img.complete) settle();
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      bandObserver.disconnect();
      resizeObserver.disconnect();
    };
  }, []);

  // Motion (docs/24): GSAP + ScrollTrigger + Lenis, loaded only here so the
  // builder never pays for it. Phones lead the intro, then type, then chrome.
  // Nothing is hidden in CSS: with no JS (or reduced motion) the page is
  // simply fully visible, which also keeps the future prerender honest.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    // The nav is transparent over the hero field; once the hero's bottom
    // scrolls past the viewport top it gains its frosted bar. Independent
    // of GSAP/reduced-motion: legibility must not depend on animation.
    const navEl = root.querySelector(".landing-nav");
    const heroEl = root.querySelector(".hero-ref");
    const navObserver =
      heroEl && navEl
        ? new IntersectionObserver(([entry]) => {
            if (entry) {
              navEl.classList.toggle("nav-solid", entry.boundingClientRect.bottom <= 0);
            }
          })
        : null;
    if (heroEl && navObserver) navObserver.observe(heroEl);

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return () => navObserver?.disconnect();
    }

    let cancelled = false;
    let cleanup: (() => void) | undefined;

    void (async () => {
      const [{ gsap }, { ScrollTrigger }, { default: Lenis }] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger"),
        import("lenis"),
      ]);
      if (cancelled || !rootRef.current) return;

      gsap.registerPlugin(ScrollTrigger);
      const lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
      const raf = (time: number) => lenis.raf(time * 1000);
      gsap.ticker.add(raf);
      gsap.ticker.lagSmoothing(0);
      const onScroll = () => ScrollTrigger.update();
      lenis.on("scroll", onScroll);

      const ctx = gsap.context(() => {
        // Intro: the card fan flies in first, then type, then small chrome.
        const intro = gsap.timeline({ defaults: { ease: "power3.out" } });

        // Hero cards: the left pair sweeps in from the left edge, the right
        // pair from the right, the centre card rises from below. Each card
        // travels stretched along its motion and leaning back against it,
        // then lands with a jelly wobble: squash/stretch and skew settle on
        // an elastic ease that overshoots 1 a few times before resting.
        // Driven through CSS variables (see .hero-fan figure in styles.css)
        // so the cards' responsive calc() transforms are never overwritten.
        // [selector, direction (-1 left, 1 right, 0 below), start time]
        const fanEntrances: Array<[string, -1 | 0 | 1, number]> = [
          [".fan-c0", 0, 0],
          [".fan-c1", -1, 0.1],
          [".fan-c2", 1, 0.1],
          [".fan-c3", -1, 0.2],
          [".fan-c4", 1, 0.2],
        ];
        for (const [selector, dir, at] of fanEntrances) {
          const card = root.querySelector<HTMLElement>(selector);
          if (!card) continue;
          gsap.set(card, {
            opacity: 0,
            "--in-x": `${dir * 70}vw`,
            "--in-y": dir === 0 ? "38vh" : "6vh",
            // Stretched along the travel direction (vertical for the riser).
            "--j-sx": dir === 0 ? 0.9 : 1.16,
            "--j-sy": dir === 0 ? 1.14 : 0.88,
            // Top trails the motion: a card moving right leans its top left.
            "--j-skew": `${dir * -11}deg`,
          });
          intro
            .to(card, { opacity: 1, duration: 0.35, ease: "power1.out" }, at)
            .to(card, { "--in-x": "0vw", "--in-y": "0vh", duration: 1.05, ease: "expo.out" }, at)
            .to(
              card,
              {
                "--j-sx": 1,
                "--j-sy": 1,
                "--j-skew": "0deg",
                duration: 1.5,
                ease: "elastic.out(1, 0.32)",
              },
              at + 0.32,
            );
        }
        // Cards are parked off-screen now: lift the pre-paint hide.
        document.documentElement.classList.remove("fan-intro");

        intro
          .from(".hero-ref h1", { y: 30, opacity: 0, duration: 0.7 }, 0.12)
          .from(".hero-eyebrow", { y: 14, opacity: 0, duration: 0.5 }, 0.24)
          .from(".hero-sub", { y: 20, opacity: 0, duration: 0.55 }, 0.34)
          .from(
            ".hero-sticker",
            { scale: 0.55, opacity: 0, duration: 0.45, ease: "back.out(1.7)", stagger: 0.12 },
            0.5,
          )
          .from(".fan-cta", { y: 10, opacity: 0, duration: 0.4 }, 0.62);

        // Cursor stickers wander like a person exploring the page: eased
        // moves between waypoints in their own side zone, with human
        // hesitations (empty tweens) between moves and a slight tilt that
        // trails each move. Paths/phases differ so they never move in sync.
        // Transform/rotation only; never created under reduced motion (the
        // effect returns early above), so the stickers then sit still.
        const wanderLeft = gsap.timeline({
          repeat: -1,
          repeatDelay: 1.4,
          delay: 1.7,
          defaults: { ease: "power2.inOut" },
        });
        wanderLeft
          .to(".sticker-left", { x: 52, y: -20, rotation: 3, duration: 1.6 })
          .to(".sticker-left", { duration: 0.9 })
          .to(".sticker-left", { x: 16, y: 14, rotation: -2, duration: 1.3 })
          .to(".sticker-left", { duration: 1.5 })
          .to(".sticker-left", { x: 48, y: 36, rotation: 4, duration: 1.8 })
          .to(".sticker-left", { duration: 0.7 })
          .to(".sticker-left", { x: 20, y: -8, rotation: -3, duration: 1.5 })
          .to(".sticker-left", { duration: 1.1 })
          .to(".sticker-left", { x: 0, y: 0, rotation: 0, duration: 1.4 });
        const wanderRight = gsap.timeline({
          repeat: -1,
          repeatDelay: 1.9,
          delay: 2.6,
          defaults: { ease: "power2.inOut" },
        });
        wanderRight
          .to(".sticker-right", { x: -58, y: -16, rotation: -3, duration: 1.9 })
          .to(".sticker-right", { duration: 1.2 })
          .to(".sticker-right", { x: -20, y: 18, rotation: 2, duration: 1.4 })
          .to(".sticker-right", { duration: 0.8 })
          .to(".sticker-right", { x: -66, y: 34, rotation: -4, duration: 1.7 })
          .to(".sticker-right", { duration: 1.6 })
          .to(".sticker-right", { x: -28, y: -6, rotation: 3, duration: 1.5 })
          .to(".sticker-right", { x: 0, y: 0, rotation: 0, duration: 1.6 });

        // Gentle parallax as the hero leaves the viewport.
        gsap.to(".hero-fan", {
          y: -24,
          ease: "none",
          scrollTrigger: { trigger: ".hero-ref", start: "top top", end: "bottom top", scrub: 1 },
        });

        // (The nav's frosted-bar toggle lives in the effect body above.)

        // Section reveals and staggered groups.
        gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) => {
          gsap.from(el, {
            y: 28,
            opacity: 0,
            duration: 0.7,
            ease: "power3.out",
            scrollTrigger: { trigger: el, start: "top 88%", once: true },
          });
        });
        gsap.utils.toArray<HTMLElement>("[data-reveal-group]").forEach((group) => {
          gsap.from(group.children, {
            y: 26,
            opacity: 0,
            duration: 0.6,
            ease: "power3.out",
            stagger: 0.08,
            scrollTrigger: { trigger: group, start: "top 86%", once: true },
          });
        });

      }, root);

      // In-page anchors (#templates etc.) glide via Lenis; route links are
      // real paths (/build), not #-anchors, so they never reach this handler.
      const onClick = (event: MouseEvent) => {
        const anchor = (event.target as HTMLElement).closest<HTMLAnchorElement>(
          'a[href^="#"]',
        );
        const href = anchor?.getAttribute("href") ?? "";
        if (!href || href === "#" || href.startsWith("#/")) return;
        const target = root.querySelector(href);
        if (!target) return;
        event.preventDefault();
        lenis.scrollTo(target as HTMLElement, { offset: -76, duration: 1.2 });
        window.history.replaceState(null, "", href);
      };
      root.addEventListener("click", onClick);

      cleanup = () => {
        root.removeEventListener("click", onClick);
        ctx.revert();
        lenis.off("scroll", onScroll);
        gsap.ticker.remove(raf);
        lenis.destroy();
      };
      if (cancelled) cleanup();
    })();

    return () => {
      cancelled = true;
      navObserver?.disconnect();
      cleanup?.();
    };
  }, []);

  return (
    <section className="landing relative block overflow-x-clip [&_section[id]]:scroll-mt-20" ref={rootRef}>
      <header className={LANDING_NAV}>
        <div className="grid min-h-[54px] max-w-none grid-cols-[1fr_auto_1fr] items-center gap-4 px-2 transition-[padding-inline] duration-[350ms] [.nav-solid_&]:px-[clamp(16px,2.5vw,32px)] [.nav-solid_&]:[text-shadow:0_0_14px_var(--hero-bg),0_0_8px_var(--hero-bg),0_0_3px_var(--hero-bg)] max-[900px]:grid-cols-[1fr_auto]">
          <Link
            className="wordmark inline-flex min-h-11 items-center justify-self-start text-xl font-extrabold tracking-[-0.02em] whitespace-nowrap text-hero-fg no-underline max-[640px]:text-[18px]"
            to="/"
            aria-label="shotneo home"
          >
            shotneo<span className="wordmark-dot text-accent-text" aria-hidden="true">.</span>
          </Link>
          <nav
            aria-label="Landing"
            className="flex justify-self-center gap-2.5 rounded-full bg-hero-pill-bg px-2.5 py-[5px] max-[760px]:gap-3.5 max-[900px]:hidden"
          >
            <a href="#templates" className={LANDING_NAV_LINK}>Templates</a>
            <a href="#sizes" className={LANDING_NAV_LINK}>Sizes</a>
            <a href="#faq" className={LANDING_NAV_LINK}>FAQ</a>
            <Link to="/build" className={LANDING_NAV_LINK}>Builder</Link>
          </nav>
          <div className="flex items-center justify-self-end gap-3 max-[900px]:col-start-2">
            <ThemeToggle />
            <Link to="/build" className={LANDING_NAV_CTA}>
              Make screenshots
            </Link>
          </div>
        </div>
      </header>

      {/* Reference hero: nav, eyebrow, two-line headline, subcopy, cursor
          stickers and the bottom-clipped template fan. */}
      <LandingHero />

      {/* Crossed-tape marquee under the hero: a bold brand-yellow tape
          (icon + mono label chips, ✦ separators) tilted one way and
          drifting left, over a quiet outline tape tilted the other way
          drifting right, like two strips of packing tape across the seam.
          The band's own padding is the breathing room before the next
          section. The sentence carries the same meaning for screen
          readers; both tapes are decorative. */}
      <div className="icon-rail group relative z-[3] grid items-center overflow-x-clip overflow-y-visible bg-hero-bg px-0 pt-0 pb-[clamp(20px,2.5vw,40px)] dark:bg-[linear-gradient(to_bottom,var(--hero-bg)_45%,#000)]">
        <span className="sr-only">
          App Store and Google Play: exact store sizes, {SHOWCASE_TEMPLATE_COUNT} templates,
          nothing uploaded, no watermark, free forever, ZIP download.
        </span>
        <div
          className="rail-tape rail-tape-back col-start-1 row-start-1 -ml-[6vw] w-[112vw] translate-y-[calc(var(--rail-tuck)*-1)] overflow-hidden border-y border-[color-mix(in_srgb,var(--hero-fg)_14%,transparent)] bg-[color-mix(in_srgb,var(--hero-fg)_5%,var(--hero-bg))] py-[11px] text-[color-mix(in_srgb,var(--hero-fg)_42%,transparent)] [rotate:2.6deg] [-webkit-mask-image:linear-gradient(to_right,transparent_4%,black_11%,black_89%,transparent_96%)] [mask-image:linear-gradient(to_right,transparent_4%,black_11%,black_89%,transparent_96%)]"
          aria-hidden="true"
        >
          <div className="icon-rail-track rail-track-reverse flex w-max [animation:icon-rail-scroll_70s_linear_infinite] [animation-direction:reverse] [animation-duration:90s] group-hover:[animation-play-state:paused] motion-reduce:[animation:none]">
            {[0, 1].map((copy) => (
              <div className="icon-rail-group flex items-center" key={copy}>
                {Array.from({ length: ICON_RAIL_REPEATS }).flatMap((_, seq) =>
                  ICON_RAIL.map((item) => (
                    <span
                      className="rail-word inline-flex items-center font-mono text-[12.5px] font-medium whitespace-nowrap uppercase tracking-[0.14em] max-[640px]:text-[11px]"
                      key={`${seq}-${item.label}`}
                    >
                      {item.label}
                      <span className="rail-sep mx-[26px] text-[0.85em] opacity-55 max-[640px]:mx-[18px]">✦</span>
                    </span>
                  )),
                )}
              </div>
            ))}
          </div>
        </div>
        <div
          className="rail-tape rail-tape-front relative z-[1] col-start-1 row-start-1 -ml-[6vw] w-[112vw] translate-y-[calc(var(--rail-tuck)*-1)] overflow-hidden bg-[#ffc700] py-[13px] text-ink shadow-[0_22px_44px_rgba(0,0,0,0.34),inset_0_1px_0_rgba(255,255,255,0.5),inset_0_-1px_0_rgba(0,0,0,0.14)] [rotate:-2.2deg] [-webkit-mask-image:linear-gradient(to_right,transparent_4%,black_11%,black_89%,transparent_96%)] [mask-image:linear-gradient(to_right,transparent_4%,black_11%,black_89%,transparent_96%)] max-[640px]:py-2.5"
          aria-hidden="true"
        >
          <div className="icon-rail-track flex w-max [animation:icon-rail-scroll_70s_linear_infinite] group-hover:[animation-play-state:paused] motion-reduce:[animation:none]">
            {[0, 1].map((copy) => (
              <div className="icon-rail-group flex items-center" key={copy}>
                {Array.from({ length: ICON_RAIL_REPEATS }).flatMap((_, seq) =>
                  ICON_RAIL.map((item) => (
                    <span
                      className="icon-rail-item inline-flex items-center gap-2.5 font-mono text-sm font-semibold whitespace-nowrap uppercase tracking-[0.05em] max-[640px]:text-xs"
                      key={`${seq}-${item.label}`}
                    >
                      <span className="rail-icon inline-flex size-[30px] flex-none items-center justify-center rounded-full bg-ink text-[#ffc700] max-[640px]:size-[26px] [&_svg]:block [&_svg]:size-[15px]">
                        {item.icon}
                      </span>
                      {item.label}
                      <span className="rail-sep mx-[26px] text-[0.85em] opacity-55 max-[640px]:mx-[18px]">✦</span>
                    </span>
                  )),
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Raw → Play Store transformation fan: plain phone screenshots on
          the left becoming finished Google Play renders on the right,
          under the reference-style headline + CTA. */}
      <LandingTransform />

      {/* Templates showcase: full-bleed mosaic (outside the shared landing
          column so the outer cards crop at the viewport edges like the
          reference). */}
      <LandingShowcase />

      {/* "Sizes in the ZIP" proof bento: the "Scaling Successful Companies"
          reference layout carrying the size data. Full-bleed band; exposes
          both id="sizes" and the #how-it-works compatibility anchor. */}
      <LandingScaling />

      <div className="landing-shell">
        <section className="section-pad" id="good-to-know" aria-labelledby="proof-heading">
          <h2 className={LANDING_H2} id="proof-heading" data-reveal>Good to know</h2>
          <p className={`${LANDING_LEDE} text-muted`} data-reveal>What it does, and what it doesn't.</p>
          <ul className="proof-rows m-0 list-none border-b border-line p-0" data-reveal-group>
            {PROOF.map(([title, body]) => (
              <li
                key={title}
                className="grid grid-cols-[1fr_1.4fr] gap-7 border-t border-line py-5 max-[900px]:grid-cols-1 max-[900px]:gap-1"
              >
                <strong className="text-[17px]">{title}</strong>
                <span className="text-[15px] leading-[1.55] text-muted">{body}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="section-pad" id="faq" aria-labelledby="faq-heading">
          <h2 className={LANDING_H2} id="faq-heading" data-reveal>Questions</h2>
          <p className={`${LANDING_LEDE} text-muted`} data-reveal>Short answers, no fine print.</p>
          <div className="landing-faq2 border-b border-line" data-reveal-group>
            {FAQ.map(([q, a]) => (
              <details key={q} className="group border-t border-line">
                <summary className="flex min-h-[54px] cursor-pointer list-none items-center py-1.5 text-[17px] font-bold after:ml-auto after:text-[13px] after:text-muted after:content-['▾'] [details[open]_&]:after:content-['▴'] [&::-webkit-details-marker]:hidden">
                  {q}
                </summary>
                <p className="m-0 mb-5 max-w-[64ch] text-[15px] leading-[1.6] text-muted group-open:animate-[faq-open_0.35s_ease_both]">{a}</p>
              </details>
            ))}
          </div>
        </section>
      </div>

      <div className="final-cta bg-tape px-0 py-20 text-tape-ink">
        <div className="landing-shell">
          <div className="final-cta-inner max-w-[640px]" data-reveal>
            <h2 className={`${LANDING_H2} max-w-[18ch] text-tape-ink`}>Your first set takes a minute.</h2>
            <Link
              to="/build"
              className="primary mt-3.5 inline-flex min-h-[52px] items-center justify-center gap-2 rounded-[10px] border border-tape-ink bg-tape-ink px-[26px] py-3 text-[17px] font-semibold text-page no-underline"
            >
              Make a set
            </Link>
            <p className="final-proof m-0 mt-[18px] text-[15px]">
              It&rsquo;s free. No account or watermark, and your screenshots stay in this tab.
            </p>
          </div>
        </div>
      </div>

      {/* Launch band: Tailwind-styled white/ink surface in light mode and
          near-black/white in dark mode, separated from the sections above
          and below by vertical margins. Around the centred badge, plain
          two-line headline and pill pair sits a Cosmos-style spiral whirl
          of photo tiles (canvas primary, static DOM fallback below on the
          same spiral, so the composition reads correctly before JS or
          without it). The canvas carries a radial centre mask keeping the
          text block clear, and both the canvas and fallback sit under
          vertical top/bottom fade masks in styles.css. Decorative tiles
          are the CC photos in public/launch (see
          scripts/make-launch-assets.mjs). */}
      <section
        className="launch-band relative isolate my-12 grid min-h-[620px] place-items-center overflow-hidden bg-white pt-[72px] pb-24 text-center text-ink sm:my-20 sm:min-h-[720px] sm:pt-24 sm:pb-[138px] dark:bg-night dark:text-white"
        aria-labelledby="launch-heading"
      >
        <div className="launch-fade-y pointer-events-none absolute inset-0 z-0" aria-hidden="true">
          <div className="launch-fade-center pointer-events-none absolute inset-0">
            <div className="pointer-events-none absolute inset-0">
              {LAUNCH_PHOTOS.map((src, index) => {
                const frac = (index + 0.5) / LAUNCH_PHOTOS.length;
                const p = launchSpiralPoint(frac + LAUNCH_SPIRAL.start);
                const baseW = [4.0, 4.7, 3.3][index % 3] as number;
                return (
                  <div
                    key={`${src}-${index}`}
                    className="launch-orbit"
                    style={
                      {
                        left: `${LAUNCH_FOCAL.x + p.x * LAUNCH_REACH.x}%`,
                        top: `${LAUNCH_FOCAL.y + p.y * LAUNCH_REACH.y}%`,
                        "--launch-w": `${baseW * launchSpiralScale(p.radius)}`,
                      } as CSSProperties
                    }
                  >
                    <figure
                      className="launch-card"
                      style={
                        {
                          opacity: launchSpiralAlpha(frac + LAUNCH_SPIRAL.start),
                          "--launch-r": `${(Math.atan2(p.ty, p.tx) * 180) / Math.PI}deg`,
                          "--launch-ar": `${LAUNCH_TILE_ASPECT}`,
                        } as CSSProperties
                      }
                    >
                      <img src={src} width={480} height={300} alt="" loading="lazy" decoding="async" />
                    </figure>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
        <div className="launch-whirl-fade pointer-events-none absolute inset-0 z-[1]" aria-hidden="true">
          <canvas
            ref={whirlRef}
            className="launch-whirl pointer-events-none absolute inset-0 h-full w-full"
            aria-hidden="true"
          />
        </div>
        <div className="landing-shell relative z-[2]" data-reveal>
          <span className="inline-flex items-center gap-[5px] rounded-full border border-black/10 bg-black/5 px-2.5 py-[3px] text-[11px] leading-[1.35] font-medium tracking-[0.005em] whitespace-nowrap text-ink/90 dark:border-white/10 dark:bg-white/10 dark:text-white/90">
            <svg width="9" height="9" viewBox="0 0 10 10" className="block shrink-0" aria-hidden="true">
              <rect x="0" y="0" width="4" height="4" rx="0.8" fill="currentColor" />
              <rect x="6" y="0" width="4" height="4" rx="0.8" fill="currentColor" />
              <rect x="0" y="6" width="4" height="4" rx="0.8" fill="currentColor" />
              <rect x="6" y="6" width="4" height="4" rx="0.8" fill="currentColor" />
            </svg>
            Announcing our Launch
          </span>
          <h2
            id="launch-heading"
            className="mx-auto mt-4 max-w-[780px] font-display text-4xl leading-[1.06] font-medium tracking-[-0.032em] text-ink sm:text-[clamp(36px,4.3vw,66px)] dark:text-white"
          >
            Connecting you to
            <br />
            experiences
          </h2>
          <div className="mt-[18px] flex flex-wrap items-center justify-center gap-1.5">
            <Link to="/build" className={LAUNCH_PRIMARY_BUTTON}>
              Browse Venues
            </Link>
            <a href="#faq" className={LAUNCH_SECONDARY_BUTTON}>
              Contact Us
            </a>
          </div>
        </div>
      </section>

      <LandingFooter />
    </section>
  );
}
