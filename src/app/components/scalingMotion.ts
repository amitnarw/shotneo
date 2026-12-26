/**
 * Motion for the landing "Sizes in the zip" bento.
 *
 * Modelled on finalCtaMotion.ts: a lazy GSAP effect (core + ScrollTrigger +
 * MotionPathPlugin) with a one-shot entrance, an endless scene that only runs
 * while the bento is on screen and the tab is visible, full cleanup, and a
 * static DOM for SSR, no-JS and prefers-reduced-motion.
 *
 *   Entrance (once): heading sticker + title settle; the five cards rise in
 *                    reading order, then the loop takes over.
 *
 *   Loop (~9.1s + breath) — "the spec-check run":
 *     0.08  Capture   tile lattice waves; top mosaic preview lifts, dashed
 *                     selection box + 8 handles snap on; scan bar sweeps the
 *                     screenshot; shutter flash
 *     1.10  Flight A  preview squashes; a mini screenshot + trailing spark
 *                     arc to the stat card behind a self-drawing trail
 *     1.74  Measure   stat card catches with squash + grid pulse + rings;
 *                     calipers draw around 1179×2556, a yellow marker paints
 *                     under it, then focus swaps to "or 1206×2622"; label
 *                     pops; green check seal stamps with ring + confetti
 *     2.98  Flight B  a yellow phone token arcs to the optional row
 *     3.42  Optional  row jolts, frame draws on, icon wiggles, marker paints
 *                     under 1320×2868, value + label pulse, green seal pops
 *     3.88  Coming    amber tiles ripple twice; the stamp lifts and slams
 *                     down (card jolt, rings, confetti, "On the way" ghost)
 *     4.96  Play      Android phone chip validates (lift, violet icon tilt,
 *                     dashed frame, violet check), then Feature graphic
 *     6.20  Flight C  a green check token arcs from the Play rail to the
 *                     "Check sizes" button
 *     6.76  Payoff    previews hop and take check badges; "All sizes checked"
 *                     ghost rises; marker swash draws under "zip"; cursor
 *                     glides to "Check sizes" and taps it (squash/spring +
 *                     ripple + burst + sheen + arrow nudge)
 *     8.58  Reset     seals, frames, marks, ghost chips, swash, cursor and
 *                     badges clear; everything is back at rest before repeat
 *
 *   Ambient (separate layers): mosaic preview float, sparkle twinkles, a
 *   sheen sweeping each card in turn and a lattice sheen across the mosaic.
 *   Pointer tilt on the mosaic previews is fine-pointer only.
 */

import { useEffect, type RefObject } from "react";

type Gsap = typeof import("gsap").gsap;
type Timeline = ReturnType<Gsap["timeline"]>;
type Tween = ReturnType<Gsap["to"]>;
type Anim = Tween | Timeline;
type Mode = "single" | "duo" | "tri";

/* Visual reading order for the one-shot entrance. */
const CARD_ORDER = ["mosaic", "stat", "optional", "coming", "play"] as const;

const must = <T extends Element>(root: ParentNode, selector: string): T => {
  const el = root.querySelector(selector);
  if (!el) throw new Error(`Scaling motion: missing ${selector}`);
  return el as T;
};

const all = <T extends Element>(root: ParentNode, selector: string): T[] =>
  Array.from(root.querySelectorAll<T>(selector));

interface Pt {
  x: number;
  y: number;
}

interface LayoutBox {
  left: number;
  top: number;
  width: number;
  height: number;
  cx: number;
  cy: number;
  right: number;
  bottom: number;
}

function initScalingMotion(gsap: Gsap, root: HTMLElement): () => void {
  /* ------------------------------------------------------------- hooks */
  const heading = must<HTMLElement>(root, "[data-scaling-heading]");
  const headingIcon = must<HTMLElement>(heading, "[data-scaling-heading-icon]");
  const headingCopy = must<HTMLElement>(heading, "[data-scaling-heading-copy]");
  const headingAccent = must<HTMLElement>(heading, "[data-scaling-heading-accent]");
  const iconRings = all<HTMLElement>(heading, ".sz-icon-ring");
  const swash = must<HTMLElement>(heading, "[data-sizes-swash]");
  const grid = must<HTMLElement>(root, "[data-scaling-grid]");

  const mosaic = must<HTMLElement>(root, '[data-scaling-card="mosaic"]');
  const stat = must<HTMLElement>(root, '[data-scaling-card="stat"]');
  const optional = must<HTMLElement>(root, '[data-scaling-card="optional"]');
  const coming = must<HTMLElement>(root, '[data-scaling-card="coming"]');
  const play = must<HTMLElement>(root, '[data-scaling-card="play"]');

  const mosaicStage = must<HTMLElement>(mosaic, "[data-sizes-mosaic]");
  const tiles = all<HTMLElement>(mosaic, "[data-scaling-tile]");
  const floats = all<HTMLElement>(mosaic, "[data-sizes-float]");
  const previews = all<HTMLElement>(mosaic, "[data-scaling-preview]");
  const scan = must<HTMLElement>(mosaic, "[data-sizes-scan]");
  const flash = must<HTMLElement>(mosaic, "[data-sizes-flash]");
  const selectbox = must<HTMLElement>(mosaic, "[data-sizes-selectbox]");
  const handles = all<HTMLElement>(selectbox, "[data-sizes-handle]");
  const shotChecks = all<HTMLElement>(mosaic, "[data-sizes-shot-check]");
  const latticeSheen = must<HTMLElement>(mosaic, "[data-sizes-lattice-sheen]");

  const cta = must<HTMLElement>(mosaic, "[data-sizes-cta]");
  const ctaIcon = must<HTMLElement>(mosaic, "[data-scaling-cta-icon]");
  const ctaArrow = must<HTMLElement>(mosaic, "[data-scaling-cta-arrow]");
  const ctaSheen = must<HTMLElement>(mosaic, "[data-sizes-cta-sheen]");
  const ripple = must<HTMLElement>(mosaic, "[data-sizes-ripple]");
  const cursor = must<HTMLElement>(mosaic, "[data-sizes-cursor]");
  const ctaBurst = must<HTMLElement>(mosaic, "[data-sizes-cta-burst]");

  const primary = must<HTMLElement>(stat, "[data-scaling-stat-primary]");
  const secondary = must<HTMLElement>(stat, "[data-scaling-stat-secondary]");
  const statLabel = must<HTMLElement>(stat, "[data-scaling-stat-label]");
  const statNote = must<HTMLElement>(stat, "[data-scaling-stat-note]");
  const statDeco = must<HTMLElement>(stat, "[data-scaling-stat-deco]");
  const primaryMark = must<HTMLElement>(primary, "[data-sizes-mark]");
  const secondaryMark = must<HTMLElement>(secondary, "[data-sizes-mark]");
  const caliper = must<HTMLElement>(primary, "[data-sizes-caliper]");
  const caliperX = must<HTMLElement>(caliper, ".sz-caliper-x");
  const caliperY = must<HTMLElement>(caliper, ".sz-caliper-y");
  const statSeal = must<HTMLElement>(stat, '[data-sizes-seal="stat"]');

  const optionalIcon = must<HTMLElement>(optional, "[data-scaling-optional-icon]");
  const optionalLabel = must<HTMLElement>(optional, "[data-scaling-optional-label]");
  const optionalValue = must<HTMLElement>(optional, "[data-scaling-optional-value]");
  const optionalMark = must<HTMLElement>(optionalValue, "[data-sizes-mark]");
  const optionalSeal = must<HTMLElement>(optional, '[data-sizes-seal="optional"]');
  const optionalFrame = must<HTMLElement>(optional, "[data-sizes-optional-frame]");

  const comingTiles = all<HTMLElement>(coming, "[data-scaling-coming-tile]");
  const stamp = must<HTMLElement>(coming, "[data-scaling-stamp]");

  const playLabel = must<HTMLElement>(play, "[data-scaling-play-label]");
  const chips = all<HTMLElement>(play, "[data-scaling-play-chip]");
  const icons = all<HTMLElement>(play, "[data-scaling-play-icon]");
  const playFrames = all<HTMLElement>(play, "[data-sizes-play-frame]");
  const playSeals = all<HTMLElement>(play, "[data-sizes-seal]");

  const sheens = all<HTMLElement>(root, "[data-sizes-sheen]");

  const fx = must<HTMLElement>(grid, "[data-sizes-fx]");
  const trailWrap = must<SVGSVGElement>(fx, ".sz-trail");
  const trailA = must<SVGPathElement>(fx, '[data-sizes-trail="a"]');
  const trailB = must<SVGPathElement>(fx, '[data-sizes-trail="b"]');
  const trailC = must<SVGPathElement>(fx, '[data-sizes-trail="c"]');
  const flightShot = must<HTMLElement>(fx, '[data-sizes-flight="shot"]');
  const flightToken = must<HTMLElement>(fx, '[data-sizes-flight="token"]');
  const flightCheck = must<HTMLElement>(fx, '[data-sizes-flight="check"]');
  const sparkA = must<HTMLElement>(fx, '[data-sizes-flight-spark="a"]');
  const sparkB = must<HTMLElement>(fx, '[data-sizes-flight-spark="b"]');
  const sparkC = must<HTMLElement>(fx, '[data-sizes-flight-spark="c"]');
  const rings = all<HTMLElement>(fx, ".sz-ring");
  const confetti = all<HTMLElement>(fx, ".sz-confetti i");
  const ghostDone = must<HTMLElement>(fx, '[data-sizes-ghost="done"]');
  const ghostSoon = must<HTMLElement>(fx, '[data-sizes-ghost="soon"]');
  const sparkles = all<HTMLElement>(fx, "[data-sizes-sparkle]");

  const cards = new Map<string, HTMLElement>();
  for (const card of all<HTMLElement>(root, "[data-scaling-card]")) {
    const type = card.dataset.scalingCard;
    if (type) cards.set(type, card);
  }

  const marks = [primaryMark, secondaryMark, optionalMark];
  const seals = [statSeal, optionalSeal, ...playSeals];
  const frames = [optionalFrame, ...playFrames];
  const flights = [flightShot, flightToken, flightCheck];
  const sparks = [sparkA, sparkB, sparkC];
  const trails = [trailA, trailB, trailC];

  /* ------------------------------------------------------------- state */
  let disposed = false;
  let mm: ReturnType<Gsap["matchMedia"]> | null = null;
  let observer: IntersectionObserver | null = null;
  let active: { loop: Timeline; ambient: Anim[] } | null = null;
  const state = { visible: false, ready: false };

  const sync = () => {
    if (!active) return;
    const run = state.visible && state.ready && !document.hidden;
    active.loop.paused(!run);
    for (const anim of active.ambient) anim.paused(!run);
  };

  /** Layout box relative to the grid. Walks offsetLeft/Top so live transforms
   *  (entrance, tilt, float, the loop itself) never skew the geometry. */
  const layoutBox = (el: HTMLElement, ancestor: HTMLElement): LayoutBox => {
    let x = 0;
    let y = 0;
    let node: HTMLElement | null = el;
    while (node && node !== ancestor) {
      x += node.offsetLeft;
      y += node.offsetTop;
      node = node.offsetParent as HTMLElement | null;
    }
    const width = el.offsetWidth;
    const height = el.offsetHeight;
    return {
      left: x,
      top: y,
      width,
      height,
      cx: x + width / 2,
      cy: y + height / 2,
      right: x + width,
      bottom: y + height,
    };
  };

  /** Builds the loop + ambient tweens for the current layout. Called from
   *  gsap.matchMedia, so crossing 640px / 980px re-measures and rebuilds. */
  const buildLoop = (mode: Mode): { loop: Timeline; ambient: Anim[] } => {
    const gridW = Math.max(1, grid.clientWidth);
    const gridH = Math.max(1, grid.clientHeight);
    trailWrap.setAttribute("viewBox", `0 0 ${gridW} ${gridH}`);

    const previewBoxes = previews.map((el) => layoutBox(el, grid));
    const primaryBox = layoutBox(primary, grid);
    const statSealBox = layoutBox(statSeal, grid);
    const optionalIconBox = layoutBox(optionalIcon, grid);
    const optionalValueBox = layoutBox(optionalValue, grid);
    const comingBox = layoutBox(coming, grid);
    const stampBox = layoutBox(stamp, grid);
    const playBoxes = chips.map((el) => layoutBox(el, grid));
    const ctaBox = layoutBox(cta, grid);

    const previewBox = previewBoxes[0];
    if (!previewBox || !playBoxes[0] || !playBoxes[1]) {
      // Should never happen: the markup always carries the previews and chips.
      return { loop: gsap.timeline({ paused: true }), ambient: [] };
    }
    const preview0 = previews[0]!;
    const secondChipBox = playBoxes[1]!;

    /* Flight sizing: mini screenshot from the captured preview, a yellow
     * phone token to the optional row and a green check token to the CTA. */
    const shotW = Math.round(Math.max(34, Math.min(48, previewBox.width * 0.62)));
    const shotH = Math.round((shotW * 66) / 64);
    const tokenSize = mode === "single" ? 24 : 27;
    const checkSize = mode === "single" ? 22 : 29;
    const sparkShot = Math.round(shotW * 0.7);
    const sparkSmall = 16;
    flightShot.style.width = `${shotW}px`;
    flightShot.style.height = `${shotH}px`;
    flightToken.style.width = `${tokenSize}px`;
    flightToken.style.height = `${tokenSize}px`;
    flightCheck.style.width = `${checkSize}px`;
    flightCheck.style.height = `${checkSize}px`;
    sparkA.style.width = `${sparkShot}px`;
    sparkA.style.height = `${sparkShot}px`;
    sparkB.style.width = `${sparkSmall}px`;
    sparkB.style.height = `${sparkSmall}px`;
    sparkC.style.width = `${sparkSmall}px`;
    sparkC.style.height = `${sparkSmall}px`;

    const curve = (from: Pt, to: Pt, w: number, h: number, lift: number): string => {
      const sx = from.x - w / 2;
      const sy = from.y - h / 2;
      const ex = to.x - w / 2;
      const ey = to.y - h / 2;
      const dx = ex - sx;
      const dy = ey - sy;
      const dist = Math.hypot(dx, dy) || 1;
      const bow = Math.max(14, Math.min(lift, dist * 0.3));
      const mx = (sx + ex) / 2 + (dy / dist) * bow;
      const my = (sy + ey) / 2 - (dx / dist) * bow;
      return `M ${sx.toFixed(2)} ${sy.toFixed(2)} Q ${mx.toFixed(2)} ${my.toFixed(2)} ${ex.toFixed(2)} ${ey.toFixed(2)}`;
    };

    /** Gutter route for the single-column layout: leave the Play chip to the
     *  right, run up the cards' right padding gutter, then turn in to the CTA.
     *  Keeps the long return flight off the stacked copy on phones. */
    const edgePath = (from: Pt, to: Pt, w: number, h: number): string => {
      const sx = from.x - w / 2;
      const sy = from.y - h / 2;
      const ex = to.x - w / 2;
      const ey = to.y - h / 2;
      const lane = gridW - 14;
      const r = Math.min(14, Math.max(6, Math.abs(lane - sx) * 0.5));
      const dir = ey >= sy ? 1 : -1;
      return [
        `M ${sx.toFixed(2)} ${sy.toFixed(2)}`,
        `L ${(lane - r).toFixed(2)} ${sy.toFixed(2)}`,
        `Q ${lane.toFixed(2)} ${sy.toFixed(2)} ${lane.toFixed(2)} ${(sy + dir * r).toFixed(2)}`,
        `L ${lane.toFixed(2)} ${(ey - dir * r).toFixed(2)}`,
        `Q ${lane.toFixed(2)} ${ey.toFixed(2)} ${(lane - r).toFixed(2)} ${ey.toFixed(2)}`,
        `L ${ex.toFixed(2)} ${ey.toFixed(2)}`,
      ].join(" ");
    };

    const liftA = mode === "single" ? 22 : 46;
    const liftB = mode === "single" ? 20 : 32;
    const liftC = mode === "single" ? 22 : 42;

    // A: captured mosaic preview → required-size stat value.
    const shotStart: Pt = { x: previewBox.cx, y: previewBox.cy };
    const shotEnd: Pt = {
      x: primaryBox.left + Math.min(42, primaryBox.width * 0.22),
      y: primaryBox.cy,
    };
    const pathA = curve(shotStart, shotEnd, shotW, shotH, liftA);
    const sparkPathA = curve(shotStart, shotEnd, sparkShot, sparkShot, liftA);

    // B: stat value → optional iPhone value. Phones take the right-gutter
    //    route so the trail never crosses the stat card's note; wider layouts
    //    hop straight across the grid.
    const tokenStart: Pt = { x: primaryBox.right - 10, y: primaryBox.cy };
    const tokenEnd: Pt =
      mode === "single"
        ? { x: optionalValueBox.right - 6, y: optionalValueBox.cy }
        : {
            x: optionalValueBox.left + Math.min(26, optionalValueBox.width * 0.25),
            y: optionalValueBox.cy,
          };
    const pathB =
      mode === "single"
        ? edgePath(tokenStart, tokenEnd, tokenSize, tokenSize)
        : curve(tokenStart, tokenEnd, tokenSize, tokenSize, liftB);
    const sparkPathB =
      mode === "single"
        ? edgePath(tokenStart, tokenEnd, sparkSmall, sparkSmall)
        : curve(tokenStart, tokenEnd, sparkSmall, sparkSmall, liftB);

    // C: Play rail (Feature graphic chip) → "Check sizes" button. Phones take
    //    the right-gutter route; wider layouts arc over the grid.
    const checkStart: Pt =
      mode === "single"
        ? { x: Math.min(secondChipBox.right - 10, gridW - 8), y: secondChipBox.top + 2 }
        : { x: secondChipBox.cx, y: secondChipBox.cy };
    const checkEnd: Pt = { x: ctaBox.cx, y: ctaBox.cy };
    const pathC =
      mode === "single"
        ? edgePath(checkStart, checkEnd, checkSize, checkSize)
        : curve(checkStart, checkEnd, checkSize, checkSize, liftC);
    const sparkPathC =
      mode === "single"
        ? edgePath(checkStart, checkEnd, sparkSmall, sparkSmall)
        : curve(checkStart, checkEnd, sparkSmall, sparkSmall, liftC);

    trailA.setAttribute("d", pathA);
    trailB.setAttribute("d", pathB);
    trailC.setAttribute("d", pathC);

    // Ghost chips: "All sizes checked" beside the CTA (or above it when the
    // row is too tight), "On the way" over the coming-soon tiles.
    let doneX = ctaBox.right + 8;
    let doneY = ctaBox.cy - ghostDone.offsetHeight / 2;
    if (doneX + ghostDone.offsetWidth > gridW - 4) {
      doneX = Math.max(4, ctaBox.left);
      doneY = ctaBox.top - ghostDone.offsetHeight - 5;
    }
    ghostDone.style.left = `${doneX}px`;
    ghostDone.style.top = `${doneY}px`;
    ghostSoon.style.left = `${Math.max(4, comingBox.right - ghostSoon.offsetWidth - 12)}px`;
    ghostSoon.style.top = `${comingBox.top + 12}px`;

    gsap.set([primary, secondary], { transformOrigin: "left center" });
    gsap.set(optionalValue, { transformOrigin: "right center" });
    gsap.set(statDeco, { transformOrigin: "100% 0%" });
    gsap.set(sparkles, { opacity: 0.55, scale: 0.9 });

    const tl = gsap.timeline({
      repeat: -1,
      repeatDelay: 0.55,
      defaults: { ease: "power2.out" },
    });

    let ringCursor = 0;
    const popRings = (cx: number, cy: number, at: number, count: number) => {
      for (let i = 0; i < count; i += 1) {
        const ring = rings[ringCursor % rings.length];
        ringCursor += 1;
        if (!ring) continue;
        tl.fromTo(
          ring,
          { x: cx - 19, y: cy - 19, scale: 0.3, opacity: 0.9 },
          {
            x: cx - 19,
            y: cy - 19,
            scale: 2.2 + i * 0.32,
            opacity: 0,
            duration: 0.72,
            ease: "power2.out",
            immediateRender: false,
          },
          at + i * 0.1,
        );
      }
    };

    let confettiCursor = 0;
    const burstConfetti = (cx: number, cy: number, at: number, count: number) => {
      const spread = mode === "single" ? 0.78 : 1;
      for (let i = 0; i < count; i += 1) {
        const piece = confetti[confettiCursor % confetti.length];
        confettiCursor += 1;
        if (!piece) continue;
        const angle = -Math.PI * 0.92 + (Math.PI * 1.84 * (i + 0.5)) / count;
        const dist = (44 + ((i * 37) % 40)) * spread;
        const dx = Math.cos(angle) * dist;
        const dy = Math.sin(angle) * dist;
        const rot = (((i * 83) % 280) + 60) * (i % 2 === 0 ? 1 : -1);
        const dur = 0.62 + ((i * 23) % 22) / 100;
        const scale = (0.6 + ((i * 13) % 7) / 10) * spread;
        tl.fromTo(
          piece,
          { x: cx, y: cy, scale, rotation: 0, opacity: 1 },
          {
            x: cx + dx,
            y: cy + dy,
            rotation: rot,
            duration: dur,
            ease: "power2.out",
            immediateRender: false,
          },
          at,
        ).to(
          piece,
          { y: cy + dy + 38 * spread, opacity: 0, duration: dur * 0.55, ease: "power1.in" },
          at + dur * 0.45,
        );
      }
    };

    /* Beat times (seconds). Everything is anchored so retuning the capture
     * or a flight carries the rest of the run with it. */
    const captureT = 0.08;
    const launchA = 1.1;
    const flyA = 0.64;
    const hitA = launchA + flyA; // 1.74
    const statSwap = hitA + 0.54; // 2.28
    const statSealAt = hitA + 0.86; // 2.60
    const statSealImpact = statSealAt + 0.26; // 2.86
    const launchB = hitA + 1.24; // 2.98
    const flyB = 0.44;
    const hitB = launchB + flyB; // 3.42
    const comingAt = hitB + 0.46; // 3.88
    const stampAt = comingAt + 0.4; // 4.28
    const stampImpact = stampAt + 0.34; // 4.62
    const playAt = stampImpact + 0.34; // 4.96
    const chip0At = playAt + 0.1; // 5.06
    const chip1At = chip0At + 0.46; // 5.52
    const launchC = playAt + 1.24; // 6.20
    const flyC = 0.56;
    const hitC = launchC + flyC; // 6.76
    const ctaAt = hitC + 0.22; // 6.98
    const tapAt = ctaAt + 0.68; // 7.66
    const swashAt = hitC + 0.84; // 7.60
    const outAt = tapAt + 0.92; // 8.58

    /* Cycle start: every FX layer back to its hidden rest state. */
    tl.set(
      [
        scan,
        flash,
        selectbox,
        caliper,
        statSeal,
        optionalSeal,
        optionalFrame,
        ...playSeals,
        ...playFrames,
        ...shotChecks,
        ...marks,
        ...trails,
        ...flights,
        ...sparks,
        ghostDone,
        ghostSoon,
        ripple,
        ctaBurst,
        cursor,
        ctaSheen,
        swash,
      ],
      { opacity: 0 },
      0,
    )
      .set(handles, { opacity: 0 }, 0)
      .set(seals, { scale: 1, rotation: 0, y: 0 }, 0)
      .set([...flights, ...sparks], { scale: 1, rotation: 0, x: 0, y: 0 }, 0)
      .set([...shotChecks, ...playSeals], { scale: 1, rotation: 0 }, 0)
      .set(frames, { scale: 1 }, 0)
      .set(cta, { scaleX: 1, scaleY: 1 }, 0)
      .set(ctaIcon, { rotation: 0, scale: 1, y: 0 }, 0)
      .set(ctaArrow, { x: 0, y: 0 }, 0)
      .set(stamp, { y: 0, scale: 1, rotation: 0 }, 0)
      .set(swash, { skewX: 0 }, 0);

    /* ---------------------------------------------------------- capture */
    tl.to(
      tiles,
      {
        opacity: 0.34,
        scale: 0.9,
        duration: 0.22,
        ease: "power1.in",
        stagger: { each: 0.016, grid: [4, 4], from: "start" },
      },
      0.02,
    )
      .to(
        tiles,
        {
          opacity: 1,
          scale: 1,
          duration: 0.46,
          ease: "back.out(1.5)",
          stagger: { each: 0.016, grid: [4, 4], from: "start" },
        },
        0.22,
      )
      .to(
        preview0,
        { y: -4, scale: 1.05, rotation: -1.5, duration: 0.26, ease: "back.out(1.9)" },
        captureT,
      )
      .to(
        preview0,
        { y: 0, scale: 1, rotation: 0, duration: 0.3, ease: "power2.inOut" },
        captureT + 0.58,
      )
      .fromTo(
        selectbox,
        { opacity: 0, scale: 1.28 },
        { opacity: 1, scale: 1, duration: 0.26, ease: "back.out(2.1)", immediateRender: false },
        captureT + 0.04,
      )
      .fromTo(
        handles,
        { opacity: 0, scale: 0 },
        {
          opacity: 1,
          scale: 1,
          duration: 0.22,
          stagger: 0.028,
          ease: "back.out(3)",
          immediateRender: false,
        },
        captureT + 0.12,
      )
      .to(selectbox, { opacity: 0, scale: 1.1, duration: 0.2, ease: "power2.in" }, launchA + 0.05)
      .to(
        handles,
        { opacity: 0, scale: 0, duration: 0.18, stagger: 0.02, ease: "power2.in" },
        launchA + 0.05,
      )
      .fromTo(
        scan,
        { y: -previewBox.height * 0.34, opacity: 0 },
        { y: previewBox.height * 0.34, duration: 0.52, ease: "power1.inOut", immediateRender: false },
        captureT + 0.18,
      )
      .to(scan, { opacity: 1, duration: 0.07, ease: "power1.in" }, captureT + 0.18)
      .to(scan, { opacity: 0, duration: 0.1, ease: "power1.out" }, captureT + 0.66)
      .fromTo(
        flash,
        { opacity: 0.95, scale: 0.88 },
        { opacity: 0, scale: 1.16, duration: 0.44, ease: "power2.out", immediateRender: false },
        captureT + 0.56,
      );

    /* --------------------------------------------------- flight A: shot */
    tl.set(flightShot, { opacity: 0, scale: 0.6, rotation: -12 }, launchA)
      .to(flightShot, { opacity: 1, duration: 0.1, ease: "power1.out" }, launchA)
      .to(
        flightShot,
        {
          motionPath: { path: pathA },
          rotation: 14,
          scale: 1.05,
          duration: flyA,
          ease: "power1.inOut",
        },
        launchA,
      )
      .to(flightShot, { opacity: 0, duration: 0.14, ease: "power1.in" }, hitA - 0.05)
      .set(sparkA, { opacity: 0, scale: 0.45, rotation: -30 }, launchA + 0.12)
      .to(sparkA, { opacity: 1, duration: 0.08, ease: "power1.out" }, launchA + 0.12)
      .to(
        sparkA,
        {
          motionPath: { path: sparkPathA },
          rotation: 150,
          scale: 1,
          duration: flyA * 0.76,
          ease: "power1.inOut",
        },
        launchA + 0.12,
      )
      .to(sparkA, { opacity: 0, duration: 0.12, ease: "power1.in" }, hitA - 0.04)
      .fromTo(
        trailA,
        { opacity: 1, strokeDashoffset: 1 },
        { strokeDashoffset: 0, duration: flyA * 0.9, ease: "power1.inOut", immediateRender: false },
        launchA,
      )
      .to(trailA, { opacity: 0, duration: 0.34, ease: "power1.in" }, hitA + 0.1)
      .to(
        preview0,
        { scaleX: 1.06, scaleY: 0.93, duration: 0.12, ease: "power2.in" },
        launchA - 0.12,
      )
      .to(
        preview0,
        { scaleX: 1, scaleY: 1, rotation: 0, duration: 0.7, ease: "elastic.out(1, 0.45)" },
        launchA + 0.1,
      );
    popRings(shotEnd.x, shotEnd.y, hitA + 0.02, 2);

    /* ---------------------------------------------------------- measure */
    tl.to(stat, { scaleX: 1.018, scaleY: 0.976, duration: 0.09, ease: "power3.in" }, hitA)
      .to(stat, { scaleX: 1, scaleY: 1, duration: 0.62, ease: "elastic.out(1, 0.45)" }, hitA + 0.09)
      .to(statDeco, { opacity: 0.68, scale: 1.045, duration: 0.5, ease: "sine.inOut" }, hitA + 0.04)
      .fromTo(
        caliper,
        { opacity: 0 },
        { opacity: 1, duration: 0.18, ease: "power1.out", immediateRender: false },
        hitA + 0.1,
      )
      .fromTo(
        caliperX,
        { scaleX: 0 },
        { scaleX: 1, duration: 0.34, ease: "power2.out", immediateRender: false },
        hitA + 0.1,
      )
      .fromTo(
        caliperY,
        { scaleY: 0 },
        { scaleY: 1, duration: 0.34, ease: "power2.out", immediateRender: false },
        hitA + 0.2,
      )
      .fromTo(
        primaryMark,
        { opacity: 0, clipPath: "inset(0 100% 0 0)" },
        {
          opacity: 0.92,
          clipPath: "inset(0 0% 0 0)",
          duration: 0.42,
          ease: "power2.inOut",
          immediateRender: false,
        },
        hitA + 0.16,
      )
      .to(primary, { y: -3, scale: 1.045, duration: 0.28, ease: "back.out(1.9)" }, hitA + 0.16)
      .to(primary, { y: 0, scale: 1, duration: 0.3, ease: "power2.inOut" }, hitA + 0.52)
      .to(caliper, { opacity: 0, duration: 0.22, ease: "power1.in" }, statSwap - 0.04)
      .to(primary, { opacity: 0.4, duration: 0.22, ease: "power2.out" }, statSwap)
      .to(primaryMark, { opacity: 0.3, duration: 0.22 }, statSwap)
      .to(statLabel, { opacity: 0.5, duration: 0.2 }, statSwap)
      .to(statNote, { opacity: 0.72, duration: 0.2 }, statSwap)
      .fromTo(
        secondaryMark,
        { opacity: 0, clipPath: "inset(0 100% 0 0)" },
        {
          opacity: 0.85,
          clipPath: "inset(0 0% 0 0)",
          duration: 0.34,
          ease: "power2.inOut",
          immediateRender: false,
        },
        statSwap + 0.08,
      )
      .to(secondary, { y: -3, scale: 1.05, duration: 0.28, ease: "back.out(1.9)" }, statSwap + 0.08)
      .to(secondary, { y: 0, scale: 1, duration: 0.3, ease: "power2.inOut" }, statSwap + 0.42)
      .to(statLabel, { opacity: 1, duration: 0.24, ease: "power2.out" }, statSwap + 0.18)
      .to(statNote, { opacity: 1, duration: 0.28, ease: "power2.out" }, statSwap + 0.2)
      .to(primary, { opacity: 1, duration: 0.3, ease: "power2.out" }, statSwap + 0.5)
      .to(primaryMark, { opacity: 0.92, duration: 0.3 }, statSwap + 0.5)
      .fromTo(
        statSeal,
        { opacity: 0 },
        { opacity: 1, duration: 0.07, ease: "none", immediateRender: false },
        statSealAt,
      )
      .fromTo(
        statSeal,
        { y: -22, scale: 1.7, rotation: -22 },
        { y: 0, scale: 1.1, rotation: 0, duration: 0.26, ease: "power4.in", immediateRender: false },
        statSealAt,
      )
      .to(statSeal, { scale: 0.96, duration: 0.1, ease: "power2.out" }, statSealImpact)
      .to(statSeal, { scale: 1, duration: 0.32, ease: "back.out(2.4)" }, statSealImpact + 0.1)
      .to(
        stat,
        { scaleX: 1.01, scaleY: 0.99, duration: 0.07, ease: "power2.in" },
        statSealImpact,
      )
      .to(
        stat,
        { scaleX: 1, scaleY: 1, duration: 0.5, ease: "elastic.out(1, 0.42)" },
        statSealImpact + 0.07,
      )
      .to(statDeco, { opacity: 1, scale: 1, duration: 0.6, ease: "sine.inOut" }, statSealImpact + 0.2);
    popRings(statSealBox.cx, statSealBox.cy, statSealImpact, 2);
    burstConfetti(statSealBox.cx, statSealBox.cy, statSealImpact + 0.01, 10);

    /* ------------------------------------------------ flight B: token */
    tl.set(flightToken, { opacity: 0, scale: 0.6, rotation: 10 }, launchB)
      .to(flightToken, { opacity: 1, duration: 0.1, ease: "power1.out" }, launchB)
      .to(
        flightToken,
        {
          motionPath: { path: pathB },
          rotation: -18,
          scale: 1.05,
          duration: flyB,
          ease: "power1.inOut",
        },
        launchB,
      )
      .to(flightToken, { opacity: 0, duration: 0.12, ease: "power1.in" }, hitB - 0.04)
      .set(sparkB, { opacity: 0, scale: 0.45, rotation: -30 }, launchB + 0.1)
      .to(sparkB, { opacity: 1, duration: 0.08, ease: "power1.out" }, launchB + 0.1)
      .to(
        sparkB,
        {
          motionPath: { path: sparkPathB },
          rotation: 140,
          scale: 1,
          duration: flyB * 0.76,
          ease: "power1.inOut",
        },
        launchB + 0.1,
      )
      .to(sparkB, { opacity: 0, duration: 0.1, ease: "power1.in" }, hitB - 0.03)
      .fromTo(
        trailB,
        { opacity: 1, strokeDashoffset: 1 },
        { strokeDashoffset: 0, duration: flyB * 0.9, ease: "power1.inOut", immediateRender: false },
        launchB,
      )
      .to(trailB, { opacity: 0, duration: 0.3, ease: "power1.in" }, hitB + 0.08);

    /* --------------------------------------------------------- optional */
    tl.to(optional, { scaleX: 1.012, scaleY: 0.982, duration: 0.08, ease: "power3.in" }, hitB)
      .to(
        optional,
        { scaleX: 1, scaleY: 1, duration: 0.56, ease: "elastic.out(1, 0.45)" },
        hitB + 0.08,
      )
      .to(
        optionalIcon,
        { rotation: 9, scale: 1.14, y: -2, duration: 0.2, ease: "back.out(2)" },
        hitB,
      )
      .to(
        optionalIcon,
        { rotation: 0, scale: 1, y: 0, duration: 0.46, ease: "elastic.out(1, 0.48)" },
        hitB + 0.2,
      )
      .fromTo(
        optionalFrame,
        { opacity: 0, scale: 0.94 },
        { opacity: 1, scale: 1, duration: 0.26, ease: "back.out(1.8)", immediateRender: false },
        hitB + 0.02,
      )
      .fromTo(
        optionalMark,
        { opacity: 0, clipPath: "inset(0 100% 0 0)" },
        {
          opacity: 0.9,
          clipPath: "inset(0 0% 0 0)",
          duration: 0.36,
          ease: "power2.inOut",
          immediateRender: false,
        },
        hitB + 0.1,
      )
      .to(optionalValue, { y: -2, scale: 1.06, duration: 0.22, ease: "back.out(2)" }, hitB + 0.1)
      .to(optionalValue, { y: 0, scale: 1, duration: 0.32, ease: "power2.inOut" }, hitB + 0.34)
      .to(optionalLabel, { x: 2, duration: 0.16, ease: "power2.out" }, hitB + 0.08)
      .to(optionalLabel, { x: 0, duration: 0.3, ease: "elastic.out(1, 0.5)" }, hitB + 0.24)
      .fromTo(
        optionalSeal,
        { opacity: 0, scale: 0, rotation: -30 },
        {
          opacity: 1,
          scale: 1,
          rotation: 8,
          duration: 0.32,
          ease: "back.out(2.8)",
          immediateRender: false,
        },
        hitB + 0.16,
      );
    popRings(optionalIconBox.cx, optionalIconBox.cy, hitB + 0.02, 2);
    popRings(optionalValueBox.cx, optionalValueBox.cy, hitB + 0.12, 1);

    /* ------------------------------------------------ coming soon + stamp */
    tl.to(
      comingTiles,
      {
        opacity: 0.28,
        scale: 0.86,
        duration: 0.2,
        ease: "power2.in",
        stagger: { each: 0.026, grid: [3, 4], from: "center" },
      },
      comingAt,
    )
      .to(
        comingTiles,
        {
          opacity: 1,
          scale: 1,
          duration: 0.46,
          ease: "back.out(1.7)",
          stagger: { each: 0.026, grid: [3, 4], from: "center" },
        },
        comingAt + 0.2,
      )
      .to(
        comingTiles,
        {
          scale: 1.06,
          duration: 0.18,
          ease: "sine.out",
          stagger: { each: 0.018, grid: [3, 4], from: "start" },
        },
        comingAt + 0.64,
      )
      .to(
        comingTiles,
        {
          scale: 1,
          duration: 0.3,
          ease: "sine.inOut",
          stagger: { each: 0.018, grid: [3, 4], from: "start" },
        },
        comingAt + 0.82,
      )
      .to(
        stamp,
        { y: -9, scale: 1.06, rotation: -2, duration: 0.2, ease: "power2.out" },
        stampAt,
      )
      .to(
        stamp,
        { y: 0, scale: 1.13, rotation: 0.8, duration: 0.14, ease: "power4.in" },
        stampAt + 0.2,
      )
      .to(stamp, { scale: 0.98, rotation: 0, duration: 0.1, ease: "power2.out" }, stampImpact)
      .to(stamp, { scale: 1, duration: 0.3, ease: "back.out(2.4)" }, stampImpact + 0.1)
      .to(
        coming,
        { scaleX: 1.014, scaleY: 0.985, duration: 0.07, ease: "power2.in" },
        stampImpact,
      )
      .to(
        coming,
        { scaleX: 1, scaleY: 1, duration: 0.5, ease: "elastic.out(1, 0.42)" },
        stampImpact + 0.07,
      )
      .fromTo(
        ghostSoon,
        { opacity: 0, y: 8, scale: 0.7, rotation: -4 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          rotation: 2,
          duration: 0.32,
          ease: "back.out(2.2)",
          immediateRender: false,
        },
        stampImpact + 0.04,
      )
      .to(
        ghostSoon,
        { y: -3, duration: 0.46, yoyo: true, repeat: 1, ease: "sine.inOut" },
        stampImpact + 0.42,
      );
    popRings(stampBox.cx, stampBox.cy, stampImpact, 2);
    burstConfetti(stampBox.cx, stampBox.cy, stampImpact + 0.01, 12);

    /* ------------------------------------------------------- Play chips */
    tl.to(playLabel, { opacity: 0.55, duration: 0.18, ease: "power2.out" }, playAt).to(
      playLabel,
      { opacity: 1, duration: 0.24, ease: "power2.out" },
      chip1At + 0.32,
    );
    chips.forEach((chip, index) => {
      const icon = icons[index];
      const frame = playFrames[index];
      const seal = playSeals[index];
      const box = playBoxes[index];
      if (!icon || !frame || !seal || !box) return;
      const chipAt = index === 0 ? chip0At : chip1At;
      tl.fromTo(
        frame,
        { opacity: 0, scale: 0.94 },
        { opacity: 1, scale: 1, duration: 0.22, ease: "back.out(1.9)", immediateRender: false },
        chipAt,
      )
        .to(chip, { y: -3, scale: 1.04, duration: 0.2, ease: "back.out(2)" }, chipAt)
        .to(chip, { y: 0, scale: 1, duration: 0.38, ease: "elastic.out(1, 0.5)" }, chipAt + 0.2)
        .to(
          icon,
          { scale: 1.15, rotation: index === 0 ? -8 : 8, duration: 0.2, ease: "back.out(2.2)" },
          chipAt,
        )
        .to(icon, { scale: 1, rotation: 0, duration: 0.32, ease: "power2.inOut" }, chipAt + 0.22)
        .fromTo(
          seal,
          { opacity: 0, scale: 0, rotation: -30 },
          {
            opacity: 1,
            scale: 1,
            rotation: index === 0 ? -10 : 8,
            duration: 0.3,
            ease: "back.out(2.8)",
            immediateRender: false,
          },
          chipAt + 0.12,
        );
      popRings(box.cx, box.cy, chipAt + 0.06, 1);
    });

    /* ------------------------------------------------ flight C: the check */
    tl.set(flightCheck, { opacity: 0, scale: 0.62, rotation: -14 }, launchC)
      .to(flightCheck, { opacity: 1, duration: 0.1, ease: "power1.out" }, launchC)
      .to(
        flightCheck,
        {
          motionPath: { path: pathC },
          rotation: 20,
          scale: 1.06,
          duration: flyC,
          ease: "power1.inOut",
        },
        launchC,
      )
      .to(flightCheck, { opacity: 0, duration: 0.14, ease: "power1.in" }, hitC - 0.04)
      .set(sparkC, { opacity: 0, scale: 0.45, rotation: -30 }, launchC + 0.12)
      .to(sparkC, { opacity: 1, duration: 0.08, ease: "power1.out" }, launchC + 0.12)
      .to(
        sparkC,
        {
          motionPath: { path: sparkPathC },
          rotation: 150,
          scale: 1,
          duration: flyC * 0.76,
          ease: "power1.inOut",
        },
        launchC + 0.12,
      )
      .to(sparkC, { opacity: 0, duration: 0.12, ease: "power1.in" }, hitC - 0.03)
      .fromTo(
        trailC,
        { opacity: 1, strokeDashoffset: 1 },
        { strokeDashoffset: 0, duration: flyC * 0.9, ease: "power1.inOut", immediateRender: false },
        launchC,
      )
      .to(trailC, { opacity: 0, duration: 0.34, ease: "power1.in" }, hitC + 0.08);
    popRings(checkEnd.x, checkEnd.y, hitC + 0.02, 2);

    /* ----------------------------------------------------------- payoff */
    previews.forEach((preview, index) => {
      const dir = index === 0 || index === 2 ? -1 : 1;
      const at = hitC + 0.04 + index * 0.06;
      tl.to(
        preview,
        { y: -5, scale: 1.05, rotation: dir * 3, duration: 0.16, ease: "power2.out" },
        at,
      ).to(
        preview,
        { y: 0, scale: 1, rotation: 0, duration: 0.56, ease: "elastic.out(1, 0.42)" },
        at + 0.16,
      );
      const check = shotChecks[index];
      if (!check) return;
      tl.fromTo(
        check,
        { opacity: 0, scale: 0, rotation: -30 },
        {
          opacity: 1,
          scale: 1,
          rotation: index % 2 === 0 ? -8 : 7,
          duration: 0.3,
          ease: "back.out(2.8)",
          immediateRender: false,
        },
        hitC + 0.2 + index * 0.07,
      );
    });

    tl.fromTo(
      ghostDone,
      { opacity: 0, y: 10, scale: 0.72, rotation: -4 },
      {
        opacity: 1,
        y: 0,
        scale: 1,
        rotation: 0,
        duration: 0.34,
        ease: "back.out(2.2)",
        immediateRender: false,
      },
      hitC + 0.16,
    )
      .to(
        ghostDone,
        { y: -3, duration: 0.5, yoyo: true, repeat: 1, ease: "sine.inOut" },
        hitC + 0.56,
      )
      .fromTo(
        swash,
        { opacity: 0, clipPath: "inset(0 100% 0 0)", skewX: -6 },
        {
          opacity: 1,
          clipPath: "inset(0 0% 0 0)",
          skewX: 0,
          duration: 0.48,
          ease: "power2.inOut",
          immediateRender: false,
        },
        swashAt,
      )
      .to(
        headingIcon,
        { rotation: -9, scale: 1.07, duration: 0.2, ease: "back.out(2.2)" },
        swashAt + 0.02,
      )
      .to(
        headingIcon,
        { rotation: 0, scale: 1, duration: 0.56, ease: "elastic.out(1, 0.45)" },
        swashAt + 0.22,
      );
    iconRings.forEach((ring, index) => {
      tl.fromTo(
        ring,
        { opacity: 0.85, scale: 0.6 },
        { opacity: 0, scale: 1.9, duration: 0.72, ease: "power2.out", immediateRender: false },
        swashAt + 0.04 + index * 0.12,
      );
    });

    /* --------------------------------------------------- cursor + tap */
    tl.fromTo(
      cursor,
      { x: 26, y: 24, opacity: 0, scale: 0.82 },
      { x: 0, y: 0, opacity: 1, scale: 1, duration: 0.44, ease: "power3.out", immediateRender: false },
      ctaAt,
    )
      .to(cursor, { x: -2.5, y: -2, duration: 0.14, ease: "power2.out" }, ctaAt + 0.46)
      .to(cursor, { scale: 0.84, duration: 0.08, ease: "power2.in" }, tapAt)
      .to(cursor, { scale: 1, duration: 0.28, ease: "back.out(2.4)" }, tapAt + 0.09)
      .fromTo(
        ripple,
        { opacity: 0.9, scale: 0.3 },
        { opacity: 0, scale: 2.1, duration: 0.55, ease: "power2.out", immediateRender: false },
        tapAt + 0.01,
      )
      .to(cta, { scaleX: 1.07, scaleY: 0.86, duration: 0.08, ease: "power3.in" }, tapAt)
      .to(cta, { scaleX: 1, scaleY: 1, duration: 0.62, ease: "elastic.out(1, 0.42)" }, tapAt + 0.09)
      .fromTo(
        ctaBurst,
        { opacity: 0, scale: 0.35, rotation: -24 },
        { opacity: 1, scale: 1, rotation: 0, duration: 0.24, ease: "back.out(2.2)", immediateRender: false },
        tapAt + 0.02,
      )
      .to(ctaBurst, { opacity: 0, scale: 0.78, rotation: 8, duration: 0.28, ease: "power1.in" }, tapAt + 0.3)
      .fromTo(
        ctaSheen,
        { xPercent: -220, opacity: 0, skewX: -18 },
        {
          xPercent: 320,
          opacity: 1,
          skewX: -18,
          duration: 0.6,
          ease: "power2.inOut",
          immediateRender: false,
        },
        tapAt + 0.16,
      )
      .set(ctaSheen, { opacity: 0 }, tapAt + 0.78)
      .to(
        ctaIcon,
        { rotation: -12, scale: 1.12, y: -1, duration: 0.18, ease: "back.out(2)" },
        tapAt + 0.03,
      )
      .to(
        ctaIcon,
        { rotation: 0, scale: 1, y: 0, duration: 0.4, ease: "elastic.out(1, 0.5)" },
        tapAt + 0.21,
      )
      .to(ctaArrow, { x: 3, y: -3, duration: 0.18, ease: "power2.out" }, tapAt + 0.03)
      .to(ctaArrow, { x: 0, y: 0, duration: 0.36, ease: "elastic.out(1, 0.5)" }, tapAt + 0.21);
    popRings(ctaBox.cx, ctaBox.cy, tapAt + 0.02, 2);
    burstConfetti(ctaBox.cx, ctaBox.cy, tapAt + 0.02, 14);

    /* ------------------------------------------------------------ reset */
    tl.to(
      statSeal,
      { y: -9, scale: 0.5, rotation: 14, opacity: 0, duration: 0.28, ease: "power2.in" },
      outAt,
    )
      .to(
        optionalSeal,
        { scale: 0.4, rotation: -18, opacity: 0, duration: 0.24, ease: "power2.in" },
        outAt,
      )
      .to(optionalFrame, { opacity: 0, scale: 0.94, duration: 0.24, ease: "power2.in" }, outAt)
      .to(
        playFrames,
        { opacity: 0, scale: 0.95, duration: 0.22, stagger: 0.04, ease: "power2.in" },
        outAt,
      )
      .to(
        playSeals,
        { scale: 0.4, rotation: 20, opacity: 0, duration: 0.22, stagger: 0.04, ease: "power2.in" },
        outAt,
      )
      .to(
        shotChecks,
        { opacity: 0, scale: 0.4, duration: 0.22, stagger: 0.03, ease: "power2.in" },
        outAt,
      )
      .to(marks, { opacity: 0, duration: 0.24, ease: "power1.in" }, outAt)
      .to(caliper, { opacity: 0, duration: 0.16, ease: "power1.in" }, outAt)
      .to(statDeco, { opacity: 1, scale: 1, duration: 0.3, ease: "power2.out" }, outAt)
      .to(
        ghostDone,
        { opacity: 0, y: 8, scale: 0.84, rotation: 3, duration: 0.26, ease: "power2.in" },
        outAt,
      )
      .to(
        ghostSoon,
        { opacity: 0, y: 6, scale: 0.84, rotation: -3, duration: 0.24, ease: "power2.in" },
        outAt,
      )
      .to(swash, { opacity: 0, duration: 0.22, ease: "power1.in" }, outAt)
      .to(cursor, { x: -10, y: 8, opacity: 0, duration: 0.3, ease: "power2.in" }, outAt - 0.04)
      .to({}, { duration: 0.16 }, outAt + 0.44);

    /* ---------------------------------------------------------- ambient */
    const ambient: Anim[] = [];

    floats.forEach((float, index) => {
      ambient.push(
        gsap.to(float, {
          yPercent: -4 - (index % 2) * 1.5,
          rotation: index % 2 === 0 ? -1.8 : 1.6,
          duration: 2.7 + index * 0.35,
          delay: index * 0.22,
          ease: "sine.inOut",
          repeat: -1,
          yoyo: true,
        }),
      );
    });

    sparkles.forEach((spark, index) => {
      ambient.push(
        gsap.to(spark, {
          opacity: 0.95,
          scale: 1.22,
          rotation: index % 2 === 0 ? 14 : -14,
          duration: 1.1 + (index % 3) * 0.4,
          delay: 0.2 * index,
          ease: "sine.inOut",
          repeat: -1,
          yoyo: true,
        }),
      );
    });

    const sheenTl = gsap.timeline({
      repeat: -1,
      repeatDelay: 4.2,
      defaults: { ease: "power2.inOut" },
    });
    sheens.forEach((sheen, index) => {
      sheenTl
        .fromTo(
          sheen,
          { xPercent: -180, skewX: -18, opacity: 0 },
          { xPercent: 320, skewX: -18, opacity: 1, duration: 0.85, immediateRender: false },
          index * 0.26,
        )
        .set(sheen, { opacity: 0 }, index * 0.26 + 0.85);
    });
    ambient.push(sheenTl);

    const latticeTl = gsap.timeline({
      repeat: -1,
      repeatDelay: 4.8,
      delay: 1.6,
    });
    latticeTl
      .fromTo(
        latticeSheen,
        { xPercent: -160, opacity: 0 },
        { xPercent: 160, opacity: 1, duration: 1.1, ease: "sine.inOut", immediateRender: false },
      )
      .set(latticeSheen, { opacity: 0 }, 1.1);
    ambient.push(latticeTl);

    return { loop: tl, ambient };
  };

  const startLoop = () => {
    if (disposed || mm) return;
    mm = gsap.matchMedia();
    mm.add(
      {
        single: "(max-width: 640px)",
        duo: "(min-width: 641px) and (max-width: 980px)",
        tri: "(min-width: 981px)",
      },
      (mmCtx) => {
        const mode: Mode =
          mmCtx.conditions?.single === true
            ? "single"
            : mmCtx.conditions?.duo === true
              ? "duo"
              : "tri";
        const built = buildLoop(mode);
        active = { loop: built.loop, ambient: built.ambient };
        sync();
        return () => {
          if (active?.loop === built.loop) active = null;
        };
      },
    );
  };

  /* Pointer tilt on the mosaic previews (fine pointers only; the loop and
   * entrance never touch rotationX/Y). */
  let onPointerMove: ((event: PointerEvent) => void) | undefined;
  let onPointerLeave: (() => void) | undefined;

  const ctx = gsap.context(() => {
    const tilts = previews.map((preview) => {
      gsap.set(preview, { transformPerspective: 900 });
      return {
        y: gsap.quickTo(preview, "rotationY", { duration: 0.6, ease: "power3.out" }),
        x: gsap.quickTo(preview, "rotationX", { duration: 0.6, ease: "power3.out" }),
      };
    });
    if (tilts.length > 0) {
      onPointerMove = (event: PointerEvent) => {
        if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
        const rect = mosaicStage.getBoundingClientRect();
        const nx = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width) * 2 - 1));
        const ny = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height) * 2 - 1));
        tilts.forEach((tilt, index) => {
          const depth = index === 0 || index === 3 ? 1 : 0.7;
          tilt.y(nx * 11 * depth);
          tilt.x(-ny * 9 * depth);
        });
      };
      onPointerLeave = () => {
        for (const tilt of tilts) {
          tilt.x(0);
          tilt.y(0);
        }
      };
      mosaicStage.addEventListener("pointermove", onPointerMove);
      mosaicStage.addEventListener("pointerleave", onPointerLeave);
    }

    // Heading: the violet sticker settles, the title rises in, then the
    // italic "zip" gets a small editorial kick.
    gsap
      .timeline({
        scrollTrigger: { trigger: heading, start: "top 88%", once: true },
        defaults: { ease: "power3.out" },
      })
      .from(
        headingIcon,
        {
          opacity: 0,
          y: 9,
          scale: 0.72,
          rotation: -12,
          duration: 0.62,
          ease: "back.out(1.8)",
        },
        0,
      )
      .from(headingCopy, { opacity: 0, y: 15, duration: 0.55 }, 0.04)
      .from(
        headingAccent,
        {
          yPercent: 28,
          scale: 0.94,
          transformOrigin: "50% 80%",
          duration: 0.5,
          ease: "back.out(1.7)",
        },
        0.12,
      );

    // Cards rise in reading order once the grid approaches; when the last
    // one lands, the loop takes over.
    const intro = gsap.timeline({
      scrollTrigger: { trigger: grid, start: "top 84%", once: true },
      defaults: { ease: "power3.out" },
      onComplete: () => {
        if (disposed) return;
        state.ready = true;
        startLoop();
        sync();
      },
    });
    CARD_ORDER.forEach((type, index) => {
      const card = cards.get(type);
      if (!card) return;
      intro.from(
        card,
        { opacity: 0, y: 26, scale: 0.985, duration: 0.62 },
        index * 0.075,
      );
    });
  }, root);

  observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry) return;
      state.visible = entry.isIntersecting;
      sync();
    },
    { threshold: 0.12 },
  );
  observer.observe(grid);

  const onVisibilityChange = () => sync();
  document.addEventListener("visibilitychange", onVisibilityChange);

  return () => {
    disposed = true;
    observer?.disconnect();
    document.removeEventListener("visibilitychange", onVisibilityChange);
    if (onPointerMove) mosaicStage.removeEventListener("pointermove", onPointerMove);
    if (onPointerLeave) mosaicStage.removeEventListener("pointerleave", onPointerLeave);
    mm?.revert();
    ctx.revert();
  };
}

export function useScalingMotion(rootRef: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let cancelled = false;
    let cleanup: (() => void) | undefined;

    void (async () => {
      const [{ gsap }, { ScrollTrigger }, { MotionPathPlugin }] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger"),
        import("gsap/MotionPathPlugin"),
      ]);
      if (cancelled || !rootRef.current) return;

      gsap.registerPlugin(ScrollTrigger, MotionPathPlugin);
      cleanup = initScalingMotion(gsap, rootRef.current);
    })();

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [rootRef]);
}
