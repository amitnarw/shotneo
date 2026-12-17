/**
 * Dotted glow background — a dependency-free port of the Aceternity effect.
 *
 * A canvas dot grid where each dot pulses its alpha and a small seeded
 * subset of dots carry a soft glow (`shadowBlur`). Adapted to this repo:
 * no Tailwind/`cn`, colours come from CSS custom properties read off the
 * wrapper (so a fixed-dark card works in either page theme), and nothing
 * runs outside `useEffect` — the landing is pre-rendered to static HTML,
 * so SSR emits an inert, decorative layer.
 *
 * Motion budget: rAF runs only while the layer is on screen and the tab is
 * visible; under `prefers-reduced-motion` a single static frame is painted.
 * The dot count is capped so the component stays cheap even if it is ever
 * dropped into a large box.
 */

import { useEffect, useRef } from "react";

export interface DottedGlowBackgroundProps {
  className?: string;
  /** Distance between dot centres in CSS pixels. */
  gap?: number;
  /** Base radius of each dot in CSS pixels. */
  radius?: number;
  /** Global opacity of the whole layer (0–1). */
  opacity?: number;
  /** Radial background-fade opacity (0 = transparent background). */
  backgroundOpacity?: number;
  /** CSS custom property (read from this element) for the dot colour. */
  colorVar?: string;
  /** CSS custom property (read from this element) for the glow colour. */
  glowColorVar?: string;
  /** Literal dot colour, used when `colorVar` is unset or unresolved. */
  color?: string;
  /** Literal glow colour, used when `glowColorVar` is unset or unresolved. */
  glowColor?: string;
  /** Minimum per-dot pulse speed in rad/s. */
  speedMin?: number;
  /** Maximum per-dot pulse speed in rad/s. */
  speedMax?: number;
  /** Global speed multiplier for all dots. */
  speedScale?: number;
}

/** Hard cap on dots per frame; the gap widens past this instead. */
export const MAX_DOTS = 4000;

/** Fraction of dots that glow. `shadowBlur` is the expensive part, so only
 *  this seeded minority pays for it — visually the same scattered sparkle. */
const GLOW_FRACTION = 0.08;

export interface DotPoint {
  x: number;
  y: number;
}

/** Gap actually used for a box: widened (×1.15 steps) until the grid fits
 *  under MAX_DOTS. Pure, so tests can pin the budget without a canvas. */
export function effectiveGap(width: number, height: number, gap: number): number {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return gap;
  }
  let step = gap > 0 ? gap : 12;
  while (Math.floor(width / step) * Math.floor(height / step) > MAX_DOTS) {
    step *= 1.15;
  }
  return step;
}

/** Centered dot positions for a box. Pure: same input, same grid. */
export function dotGrid(width: number, height: number, gap: number): DotPoint[] {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return [];
  }
  const step = effectiveGap(width, height, gap);
  const cols = Math.floor(width / step);
  const rows = Math.floor(height / step);
  if (cols <= 0 || rows <= 0) return [];
  const startX = (width - (cols - 1) * step) / 2;
  const startY = (height - (rows - 1) * step) / 2;
  const points: DotPoint[] = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      points.push({ x: startX + col * step, y: startY + row * step });
    }
  }
  return points;
}

/** Deterministic PRNG (mulberry32): per-dot speed/phase/glow survive
 *  resizes instead of reshuffling. */
function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface DotState {
  speed: number;
  phase: number;
  glow: boolean;
}

function readVar(el: HTMLElement, name: string | undefined, fallback: string): string {
  if (!name) return fallback;
  const value = getComputedStyle(el).getPropertyValue(name).trim();
  return value || fallback;
}

export default function DottedGlowBackground({
  className,
  gap = 12,
  radius = 2,
  opacity = 0.6,
  backgroundOpacity = 0,
  colorVar,
  glowColorVar,
  color = "rgba(0, 0, 0, 0.7)",
  glowColor = "rgba(0, 170, 255, 0.85)",
  speedMin = 0.4,
  speedMax = 1.3,
  speedScale = 1,
}: DottedGlowBackgroundProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    let dots: DotPoint[] = [];
    let states: DotState[] = [];
    let cssW = 0;
    let cssH = 0;
    let dotColor = color;
    let glowPaint = glowColor;
    let rafId = 0;
    let running = false;
    let visible = false;
    let elapsed = 0;
    let lastTick = -1;

    const resolveColors = () => {
      dotColor = readVar(wrap, colorVar, color);
      glowPaint = readVar(wrap, glowColorVar, glowColor);
    };

    const rebuild = () => {
      cssW = wrap.clientWidth;
      cssH = wrap.clientHeight;
      if (cssW <= 0 || cssH <= 0) {
        dots = [];
        states = [];
        return;
      }
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      dots = dotGrid(cssW, cssH, gap);
      const rand = mulberry32(0x9e3779b9);
      const lo = Math.min(speedMin, speedMax);
      const hi = Math.max(speedMin, speedMax);
      states = dots.map(() => ({
        speed: (lo + rand() * (hi - lo)) * speedScale,
        phase: rand() * Math.PI * 2,
        glow: rand() < GLOW_FRACTION,
      }));
    };

    const paint = (t: number) => {
      if (cssW <= 0 || cssH <= 0) return;
      ctx.clearRect(0, 0, cssW, cssH);
      ctx.shadowBlur = 0;

      if (backgroundOpacity > 0) {
        const grad = ctx.createRadialGradient(
          cssW / 2,
          cssH / 2,
          0,
          cssW / 2,
          cssH / 2,
          Math.max(cssW, cssH) * 0.7,
        );
        grad.addColorStop(0, "rgba(0, 0, 0, 0)");
        grad.addColorStop(1, glowPaint);
        ctx.save();
        ctx.globalAlpha = backgroundOpacity;
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, cssW, cssH);
        ctx.restore();
      }

      ctx.fillStyle = dotColor;
      for (let i = 0; i < dots.length; i++) {
        const dot = dots[i];
        const state = states[i];
        if (!dot || !state) continue;
        const pulse = 0.5 + 0.5 * Math.sin(state.phase + t * state.speed);
        ctx.globalAlpha = opacity * (0.25 + 0.75 * pulse);
        if (state.glow) {
          ctx.shadowColor = glowPaint;
          ctx.shadowBlur = radius * 6;
        } else {
          ctx.shadowBlur = 0;
        }
        ctx.beginPath();
        ctx.arc(dot.x, dot.y, radius * (0.85 + 0.3 * pulse), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
    };

    const tick = (now: number) => {
      if (!running) return;
      rafId = requestAnimationFrame(tick);
      if (lastTick < 0) {
        lastTick = now;
        return;
      }
      const dt = Math.min((now - lastTick) / 1000, 0.1);
      lastTick = now;
      if (!visible || document.hidden) return;
      elapsed += dt;
      paint(elapsed);
    };

    const start = () => {
      if (running || reduced) return;
      running = true;
      lastTick = -1;
      rafId = requestAnimationFrame(tick);
    };

    const stop = () => {
      running = false;
      cancelAnimationFrame(rafId);
      lastTick = -1;
    };

    resolveColors();
    rebuild();

    let stopVisibility: (() => void) | undefined;
    if (reduced) {
      // One static frame sampled mid-pulse; no rAF, ever.
      paint(1.25);
    } else {
      paint(0);
      const visibility = new IntersectionObserver(
        ([entry]) => {
          visible = entry?.isIntersecting ?? false;
          if (visible) start();
          else stop();
        },
        { threshold: 0.02 },
      );
      visibility.observe(wrap);
      stopVisibility = () => visibility.disconnect();
    }

    const resize = new ResizeObserver(() => {
      rebuild();
      resolveColors();
      paint(reduced ? 1.25 : elapsed);
    });
    resize.observe(wrap);

    // Re-read colours when the page theme flips (data-theme on <html>).
    const themeWatch = new MutationObserver(() => {
      resolveColors();
      paint(reduced ? 1.25 : elapsed);
    });
    themeWatch.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    return () => {
      stop();
      stopVisibility?.();
      resize.disconnect();
      themeWatch.disconnect();
    };
    // Props are treated as mount-time config: the layer is decorative, and
    // re-running the effect per prop change would reshuffle the dots.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={wrapRef}
      className={
        className
          ? `dot-glow pointer-events-none absolute inset-0 overflow-hidden ${className}`
          : "dot-glow pointer-events-none absolute inset-0 overflow-hidden"
      }
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="dot-glow-canvas block h-full w-full" />
    </div>
  );
}
