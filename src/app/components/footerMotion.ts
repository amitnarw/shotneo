/**
 * Motion for the landing footer.
 *
 * Two infinite GSAP loops, scoped to the footer:
 *   - badge: the blue app-icon tile levitates and sways in perspective while
 *     its halo breathes, one glass sheen grazes the squircle and the lilac
 *     status dot blinks as a single ring dissolves outward.
 *   - watermark: a soft band of light travels across the giant ghost wordmark
 *     while the letters lift and settle in its wake.
 *
 * The DOM is complete at rest (SSR/no-JS/reduced motion): the badge leans at
 * its rest angle, the wordmark is the plain ghost word, and the sheen/ring
 * layers are hidden in CSS. GSAP only takes over once motion is allowed.
 * Loops run only while the footer is on screen and the tab is visible, and
 * everything is reverted on unmount.
 */

import { useEffect, type RefObject } from "react";

type Gsap = typeof import("gsap").gsap;
type Timeline = ReturnType<Gsap["timeline"]>;

/** One badge breath: rise and sway up, then settle back on the same values. */
const BADGE_CYCLE = 7.2;
/** One watermark pass: sweep + wave, then a long calm rest before repeating. */
const WATERMARK_CYCLE = 8.4;

function buildBadgeLoop(gsap: Gsap, root: HTMLElement): Timeline | null {
  const tile = root.querySelector<HTMLElement>(".lf-badge-tile");
  if (!tile) return null;
  const glow = root.querySelector<HTMLElement>(".lf-badge-glow");
  const sheen = root.querySelector<HTMLElement>(".lf-badge-sheen");
  const dot = root.querySelector<SVGElement>(".lf-badge-tile .lf-mark-dot");
  const pulse = root.querySelector<SVGElement>(".lf-badge-tile .lf-mark-pulse");

  gsap.set(tile, { transformPerspective: 700, rotation: 9, force3D: true });
  if (glow) gsap.set(glow, { transformOrigin: "55% 60%" });
  if (sheen) gsap.set(sheen, { xPercent: -170, skewX: -20, opacity: 0 });
  if (pulse) gsap.set(pulse, { autoAlpha: 0, scale: 0.6 });

  const tl = gsap.timeline({ repeat: -1 });

  // Levitation: a slow 3D sway up to the apex over the first half and back
  // down over the second. sine.inOut zeroes velocity at both ends, so the
  // turnaround and the loop seam both read as continuous weight.
  tl.to(
    tile,
    {
      y: -6,
      rotation: 10.8,
      rotationX: 3.2,
      rotationY: -4,
      scale: 1.015,
      duration: BADGE_CYCLE / 2,
      ease: "sine.inOut",
    },
    0,
  ).to(
    tile,
    {
      y: 0,
      rotation: 9,
      rotationX: 0,
      rotationY: 0,
      scale: 1,
      duration: BADGE_CYCLE / 2,
      ease: "sine.inOut",
    },
    BADGE_CYCLE / 2,
  );

  // The halo swells under the climbing tile and settles as it descends.
  // Opacity/scale only, so the blur is rasterised once and composited.
  if (glow) {
    tl.to(
      glow,
      {
        y: 3,
        scale: 1.06,
        opacity: 0.92,
        duration: BADGE_CYCLE / 2,
        ease: "sine.inOut",
      },
      0,
    ).to(
      glow,
      {
        y: 0,
        scale: 1,
        opacity: 0.75,
        duration: BADGE_CYCLE / 2,
        ease: "sine.inOut",
      },
      BADGE_CYCLE / 2,
    );
  }

  // One specular band grazes the glass as the tile climbs. fromTo re-arms
  // the sweep from the left edge on every repeat.
  if (sheen) {
    const start = 0.9;
    tl.fromTo(
      sheen,
      { xPercent: -170 },
      { xPercent: 260, duration: 1.55, ease: "power2.inOut" },
      start,
    )
      .fromTo(
        sheen,
        { opacity: 0 },
        { opacity: 0.9, duration: 0.32, ease: "sine.out" },
        start,
      )
      .to(sheen, { opacity: 0, duration: 0.42, ease: "sine.in" }, start + 1.13);
  }

  // Live-signal dot: a quick soft blink as the tile nears its apex, with one
  // ring dissolving outward from the lilac dot.
  if (dot) {
    tl.to(dot, { scale: 1.35, duration: 0.26, ease: "sine.out" }, 3.3).to(
      dot,
      { scale: 1, duration: 0.55, ease: "sine.inOut" },
      3.56,
    );
  }
  if (pulse) {
    tl.fromTo(
      pulse,
      { autoAlpha: 0.6, scale: 1 },
      { autoAlpha: 0, scale: 3.4, duration: 1.15, ease: "power2.out" },
      3.3,
    );
  }

  tl.pause();
  return tl;
}

function buildWatermarkLoop(gsap: Gsap, root: HTMLElement): Timeline | null {
  const word = root.querySelector<HTMLElement>(".lf-wm");
  const shine = root.querySelector<HTMLElement>(".lf-wm-shine");
  if (!word || !shine) return null;
  const letters = gsap.utils.toArray<HTMLElement>(word.querySelectorAll(".lf-wm-letter"));

  gsap.set(shine, { "--lf-wm-x": "-100%" });
  gsap.set(letters, { yPercent: 0, force3D: true });

  const tl = gsap.timeline({ repeat: -1 });

  // Soft light band travels left to right through the ghost letters. The
  // mask window is wider than the word and both ends sit fully outside it,
  // so the wrap from 200% back to -100% is invisible.
  tl.to(shine, { "--lf-wm-x": "200%", duration: 2.15, ease: "power2.inOut" }, 0.18);

  // Letters lift one after another in the band's wake, then settle in the
  // same order. Each glyph has finished lifting before its return starts.
  if (letters.length) {
    tl.to(
      letters,
      {
        yPercent: -3,
        duration: 0.42,
        ease: "sine.out",
        stagger: { each: 0.075, from: "start" },
      },
      0.3,
    ).to(
      letters,
      {
        yPercent: 0,
        duration: 0.9,
        ease: "sine.inOut",
        stagger: { each: 0.075, from: "start" },
      },
      0.74,
    );
  }

  // Calm rest (all values are home by 2.33s) until the next pass.
  tl.to({}, { duration: WATERMARK_CYCLE - 2.33 }, 2.33);

  tl.pause();
  return tl;
}

function initFooterMotion(gsap: Gsap, root: HTMLElement): () => void {
  const cleanups: Array<() => void> = [];

  const ctx = gsap.context(() => {
    const loops: Timeline[] = [];
    const badge = buildBadgeLoop(gsap, root);
    if (badge) loops.push(badge);
    const watermark = buildWatermarkLoop(gsap, root);
    if (watermark) loops.push(watermark);

    // Loops play only while the footer is in view and the tab is visible;
    // GSAP's ticker stays idle otherwise.
    let visible = false;
    const sync = () => {
      for (const loop of loops) {
        if (visible && !document.hidden) loop.play();
        else loop.pause();
      }
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = Boolean(entry?.isIntersecting);
        sync();
      },
      { threshold: 0.05 },
    );
    observer.observe(root);

    document.addEventListener("visibilitychange", sync);
    cleanups.push(() => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
    });
  }, root);

  return () => {
    for (const fn of cleanups) fn();
    ctx.revert();
  };
}

export function useFooterMotion(rootRef: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let cancelled = false;
    let cleanup: (() => void) | undefined;

    void (async () => {
      const { gsap } = await import("gsap");
      if (cancelled || !rootRef.current) return;
      cleanup = initFooterMotion(gsap, rootRef.current);
    })();

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [rootRef]);
}
