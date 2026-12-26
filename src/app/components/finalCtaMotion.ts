/**
 * Motion for the closing "Your first set takes a minute." banner.
 *
 * Follows the How-it-works / Sizes-in-the-zip pattern (lazy GSAP, a one-shot
 * ScrollTrigger entrance, an endless timeline that only runs while the card is
 * on screen and the tab is visible, full cleanup, and a static DOM for SSR,
 * no-JS and reduced motion) but borrows the HeroTags FX vocabulary:
 *
 *   Entrance (once):  card rises → avatar pops → headline/accent/copy/button
 *                     settle → tiles land, then the loop takes over.
 *
 *   Loop (~6.9s + breath):
 *     0.00  Capture  raw tile lifts; brackets snap on; a scan bar sweeps the
 *                    frame; shutter flash + glyph pop
 *     1.36  Launch   raw tile squashes; a mini raw capture + trailing spark
 *                    fly a quadratic arc to the dark tile (MotionPath) behind
 *                    a self-drawing trail; the size bars wipe out
 *     2.08  Build    dark tile catches with a squash + stage shake + rings;
 *                    cards bounce in sequence and bars retype; a dashed
 *                    selectbox + handles snaps on; the check seal slams down
 *     3.70  Impact   seal rings, 16-piece confetti burst, tiles jolt, and a
 *                    "Store-ready" ghost chip rises under the pair
 *     4.32  Payoff   tiles hop; avatar pops with rings + emote; marker swash
 *                    draws under "minute."; a cursor glides to "Make a set",
 *                    taps it (squash/spring + ripple + burst + sheen) and exits
 *     6.32  Reset    seal, selectbox, ghost, emote, swash and cursor clear;
 *                    everything is back at rest before the repeat
 *
 *   Ambient (continuous, separate layers): tile float, avatar bob, sparkle
 *   twinkles and a highlight band sweeping the scallop silhouette. Pointer
 *   tilt on the tile pair is fine-pointer only.
 */

import { useEffect, type RefObject } from "react";

type Gsap = typeof import("gsap").gsap;
type Timeline = ReturnType<Gsap["timeline"]>;
type Tween = ReturnType<Gsap["to"]>;

const must = <T extends Element>(root: ParentNode, selector: string): T => {
  const el = root.querySelector(selector);
  if (!el) throw new Error(`FinalCta motion: missing ${selector}`);
  return el as T;
};

const all = <T extends Element>(root: ParentNode, selector: string): T[] =>
  Array.from(root.querySelectorAll<T>(selector));

interface LayoutBox {
  left: number;
  top: number;
  width: number;
  height: number;
  cx: number;
  cy: number;
}

function initFinalCta(gsap: Gsap, card: HTMLElement): () => void {
  const avatar = must<HTMLElement>(card, "[data-final-avatar]");
  const avatarPic = must<HTMLElement>(card, "[data-final-avatar-pic]");
  const avatarRings = all<HTMLElement>(avatar, ".fc-avatar-ring");
  const emote = must<HTMLElement>(avatar, "[data-final-emote]");
  const heading = must<HTMLElement>(card, "[data-final-heading]");
  const accent = must<HTMLElement>(card, "[data-final-accent]");
  const swash = must<HTMLElement>(card, "[data-final-swash]");
  const copy = must<HTMLElement>(card, "[data-final-copy]");
  const ctaWrap = must<HTMLElement>(card, "[data-final-cta-wrap]");
  const cta = must<HTMLElement>(card, "[data-final-cta]");
  const ctaSheen = must<HTMLElement>(card, "[data-final-cta-sheen]");
  const ripple = must<HTMLElement>(card, "[data-final-ripple]");
  const cursor = must<HTMLElement>(card, "[data-final-cursor]");
  const ctaBurst = must<HTMLElement>(card, "[data-final-cta-burst]");
  const icons = must<HTMLElement>(card, "[data-final-icons]");
  const pair = must<HTMLElement>(card, "[data-final-pair]");
  const floatRaw = must<HTMLElement>(pair, '[data-final-float="raw"]');
  const floatReady = must<HTMLElement>(pair, '[data-final-float="ready"]');
  const raw = must<HTMLElement>(pair, "[data-final-raw]");
  const ready = must<HTMLElement>(pair, "[data-final-ready]");
  const rawGlyph = must<SVGElement>(raw, "[data-final-raw-glyph]");
  const scan = must<HTMLElement>(raw, "[data-final-scan]");
  const flash = must<HTMLElement>(raw, "[data-final-flash]");
  const brackets = all<HTMLElement>(raw, "[data-final-bracket]");
  const glyphCards = ["pink", "violet", "lime"].map((name) =>
    must<SVGGElement>(ready, `[data-final-glyph="${name}"]`),
  );
  const bars = all<SVGRectElement>(ready, "[data-final-bar]");
  const selectbox = must<HTMLElement>(ready, "[data-final-selectbox]");
  const handles = all<HTMLElement>(selectbox, "[data-final-handle]");
  const seal = must<HTMLElement>(ready, "[data-final-seal]");
  const trail = must<SVGPathElement>(pair, "[data-final-trail]");
  const flight = must<HTMLElement>(pair, "[data-final-flight]");
  const flightSpark = must<HTMLElement>(pair, "[data-final-flight-spark]");
  const ghost = must<HTMLElement>(pair, "[data-final-ghost]");
  const rings = all<HTMLElement>(pair, ".fc-ring");
  const confetti = all<HTMLElement>(pair, ".fc-confetti i");
  const sparkles = all<HTMLElement>(card, "[data-final-sparkle]");
  const sheen = must<SVGGElement>(card, "[data-final-sheen]");

  let disposed = false;
  let mm: ReturnType<Gsap["matchMedia"]> | null = null;
  let observer: IntersectionObserver | null = null;
  let active: { loop: Timeline; ambient: Tween[] } | null = null;
  const state = { visible: false, ready: false };

  const sync = () => {
    if (!active) return;
    const run = state.visible && state.ready && !document.hidden;
    active.loop.paused(!run);
    for (const tween of active.ambient) tween.paused(!run);
  };

  /** Layout box relative to the tile pair. Walks offsetLeft/Top so live
   *  transforms (entrance, pointer tilt, float) never skew the geometry. */
  const layoutBox = (el: HTMLElement): LayoutBox => {
    let x = 0;
    let y = 0;
    let node: HTMLElement | null = el;
    while (node && node !== pair) {
      x += node.offsetLeft;
      y += node.offsetTop;
      node = node.offsetParent as HTMLElement | null;
    }
    const width = el.offsetWidth;
    const height = el.offsetHeight;
    return { left: x, top: y, width, height, cx: x + width / 2, cy: y + height / 2 };
  };

  /** Builds the loop + ambient tweens for the current breakpoint. Called from
   *  gsap.matchMedia, so crossing 820px / 1060px re-measures and rebuilds. */
  const buildLoop = (compact: boolean): { loop: Timeline; ambient: Tween[] } => {
    const tile = raw.offsetWidth || 78;
    const u = tile / 100;
    const rawBox = layoutBox(raw);
    const readyBox = layoutBox(ready);
    const sealBox = layoutBox(seal);

    // Flight card + trailing spark scale with the tile so the arc reads at
    // every breakpoint (78px on phones, 100px at 820px, 118px at 1060px).
    const flightW = Math.round(tile * 0.3);
    const flightH = Math.round(flightW * 1.6);
    const sparkSize = Math.round(tile * 0.24);
    flight.style.width = `${flightW}px`;
    flight.style.height = `${flightH}px`;
    flightSpark.style.width = `${sparkSize}px`;
    flightSpark.style.height = `${sparkSize}px`;

    // Arc height: a gentle hop over the tiles on phones (so it never climbs
    // into the button), a generous banner-spanning sweep on desktop.
    const lift = compact ? tile * 0.42 : tile * 0.84;
    const refY = Math.min(rawBox.cy, readyBox.cy);
    const trailPath = `M ${rawBox.cx} ${rawBox.cy} C ${rawBox.cx + (readyBox.cx - rawBox.cx) * 0.24} ${refY - lift} ${readyBox.cx - (readyBox.cx - rawBox.cx) * 0.26} ${refY - lift} ${readyBox.cx} ${readyBox.cy}`;

    const sx = rawBox.cx - flightW / 2;
    const sy = rawBox.cy - flightH / 2;
    const ex = readyBox.cx - flightW / 2;
    const ey = readyBox.cy - flightH / 2;
    const flightLift = lift * 1.15;
    const flightPath = `M ${sx} ${sy} C ${sx + (ex - sx) * 0.24} ${Math.min(sy, ey) - flightLift} ${ex - (ex - sx) * 0.26} ${Math.min(sy, ey) - flightLift} ${ex} ${ey}`;

    const spx = rawBox.cx - sparkSize / 2;
    const spy = rawBox.cy - sparkSize / 2;
    const spex = readyBox.cx - sparkSize / 2;
    const spey = readyBox.cy - sparkSize / 2;
    const sparkLift = lift * 1.28;
    const sparkPath = `M ${spx} ${spy} C ${spx + (spex - spx) * 0.24} ${Math.min(spy, spey) - sparkLift} ${spex - (spex - spx) * 0.26} ${Math.min(spy, spey) - sparkLift} ${spex} ${spey}`;

    trail.setAttribute("d", trailPath);
    ghost.style.left = `${readyBox.cx - ghost.offsetWidth / 2}px`;
    ghost.style.top = `${tile + 4 * u}px`;

    gsap.set(glyphCards, { transformOrigin: "50% 50%" });
    gsap.set(bars, { transformOrigin: "left center" });

    const ringPop = (tl: Timeline, cx: number, cy: number, at: number, offset: number, count: number) => {
      for (let i = 0; i < count; i += 1) {
        const ring = rings[(offset + i) % rings.length];
        if (!ring) continue;
        const start = at + i * 0.12;
        tl.fromTo(
          ring,
          { x: cx - 21, y: cy - 21, scale: 0.3, opacity: 0.9 },
          {
            x: cx - 21,
            y: cy - 21,
            scale: 2.4 + i * 0.35,
            opacity: 0,
            duration: 0.72,
            ease: "power2.out",
            immediateRender: false,
          },
          start,
        );
      }
    };

    const confettiBurst = (
      tl: Timeline,
      cx: number,
      cy: number,
      at: number,
      offset: number,
      count: number,
    ) => {
      const spread = compact ? 0.8 : 1;
      for (let i = 0; i < count; i += 1) {
        const piece = confetti[(offset + i) % confetti.length];
        if (!piece) continue;
        const angle = -Math.PI * 0.92 + (Math.PI * 1.84 * (i + 0.5)) / count;
        const dist = (52 + ((i * 37) % 44)) * spread;
        const dx = Math.cos(angle) * dist;
        const dy = Math.sin(angle) * dist;
        const rot = (((i * 83) % 280) + 60) * (i % 2 === 0 ? 1 : -1);
        const dur = 0.66 + ((i * 23) % 22) / 100;
        const scale = (0.62 + ((i * 13) % 7) / 10) * spread;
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
          { y: cy + dy + 46 * spread, opacity: 0, duration: dur * 0.55, ease: "power1.in" },
          at + dur * 0.45,
        );
      }
    };

    const tl = gsap.timeline({
      repeat: -1,
      repeatDelay: 0.55,
      defaults: { ease: "power2.out" },
    });

    const launchAt = 1.36;
    const flyDur = 0.72;
    const hitAt = launchAt + flyDur; // 2.08
    const sealAt = hitAt + 1.32; // 3.40
    const impactAt = sealAt + 0.3; // 3.70
    const payAt = hitAt + 2.24; // 4.32
    const ctaAt = payAt + 0.5; // 4.82
    const tapAt = ctaAt + 0.72; // 5.54
    const outAt = payAt + 2.0; // 6.32

    // ---------------------------------------------------------------- capture
    tl.set(
      [scan, flash, trail, flight, flightSpark, ghost, selectbox, seal, emote, swash, ripple, ctaBurst, cursor, ctaSheen],
      { opacity: 0 },
      0,
    )
      .set(brackets, { opacity: 0 }, 0)
      .to(raw, { y: -5 * u, scale: 1.05, rotation: -3, duration: 0.26, ease: "back.out(1.9)" }, 0.06)
      .to(raw, { y: 0, scale: 1, rotation: 0, duration: 0.34, ease: "power2.inOut" }, 0.86)
      .fromTo(
        brackets,
        { opacity: 0, scale: 1.32 },
        {
          opacity: 1,
          scale: 1,
          duration: 0.24,
          stagger: 0.045,
          ease: "back.out(2.2)",
          immediateRender: false,
        },
        0.1,
      )
      .to(brackets, { opacity: 0, scale: 1.14, duration: 0.22, stagger: 0.04, ease: "power2.in" }, 0.84)
      .fromTo(
        scan,
        { y: -tile * 0.34, opacity: 0 },
        { y: tile * 0.34, duration: 0.58, ease: "power1.inOut", immediateRender: false },
        0.2,
      )
      .to(scan, { opacity: 1, duration: 0.07, ease: "power1.in" }, 0.2)
      .to(scan, { opacity: 0, duration: 0.1, ease: "power1.out" }, 0.72)
      .to(rawGlyph, { scale: 1.09, duration: 0.14, ease: "back.out(2.2)" }, 0.44)
      .to(rawGlyph, { scale: 1, duration: 0.32, ease: "power2.out" }, 0.62)
      .fromTo(
        flash,
        { opacity: 0.95, scale: 0.9 },
        { opacity: 0, scale: 1.18, duration: 0.48, ease: "power2.out", immediateRender: false },
        0.42,
      )
      .to(raw, { scaleX: 1.08, scaleY: 0.92, duration: 0.14, ease: "power2.in" }, launchAt - 0.14)
      // Size bars wipe out behind the flight, ready to retype on landing.
      .to(bars, { scaleX: 0, duration: 0.2, stagger: 0.035, ease: "power2.in" }, launchAt + 0.02);

    // ----------------------------------------------------------------- launch
    tl.set(flight, { opacity: 0, scale: 0.62, rotation: -14 }, launchAt)
      .to(flight, { opacity: 1, duration: 0.1, ease: "power1.out" }, launchAt)
      .to(
        flight,
        {
          motionPath: { path: flightPath },
          rotation: 16,
          scale: 1.06,
          duration: flyDur,
          ease: "power1.inOut",
        },
        launchAt,
      )
      .to(flight, { opacity: 0, duration: 0.14, ease: "power1.in" }, hitAt - 0.04)
      .set(flightSpark, { opacity: 0, scale: 0.45, rotation: -30 }, launchAt + 0.14)
      .to(flightSpark, { opacity: 1, duration: 0.08, ease: "power1.out" }, launchAt + 0.14)
      .to(
        flightSpark,
        {
          motionPath: { path: sparkPath },
          rotation: 150,
          scale: 1,
          duration: flyDur * 0.76,
          ease: "power1.inOut",
        },
        launchAt + 0.14,
      )
      .to(flightSpark, { opacity: 0, duration: 0.12, ease: "power1.in" }, hitAt - 0.02)
      .fromTo(
        trail,
        { opacity: 1, strokeDashoffset: 1 },
        { strokeDashoffset: 0, duration: flyDur * 0.9, ease: "power1.inOut", immediateRender: false },
        launchAt,
      )
      .to(trail, { opacity: 0, duration: 0.34, ease: "power1.in" }, hitAt + 0.12)
      .to(raw, { scaleX: 1.09, scaleY: 0.9, rotation: 2.5, duration: 0.12, ease: "power2.out" }, launchAt)
      .to(
        raw,
        { scaleX: 1, scaleY: 1, rotation: 0, duration: 0.75, ease: "elastic.out(1, 0.45)" },
        launchAt + 0.12,
      );

    // ------------------------------------------------------------------ build
    tl.to(ready, { scaleX: 1.1, scaleY: 0.89, duration: 0.09, ease: "power3.in" }, hitAt)
      .to(ready, { scaleX: 1, scaleY: 1, duration: 0.62, ease: "elastic.out(1, 0.45)" }, hitAt + 0.09)
      .to(
        icons,
        {
          keyframes: [
            { x: -3.5, duration: 0.06 },
            { x: 3, duration: 0.07 },
            { x: -1.6, duration: 0.07 },
            { x: 0, duration: 0.12 },
          ],
          ease: "power1.out",
        },
        hitAt + 0.02,
      );
    ringPop(tl, readyBox.cx, readyBox.cy, hitAt + 0.02, 0, 2);

    glyphCards.forEach((cardEl, i) => {
      const dir = i === 0 ? -1 : i === 2 ? 1 : 0;
      const at = hitAt + 0.1 + i * 0.12;
      tl.to(
        cardEl,
        { y: -3.2, rotation: dir * 8, scale: 1.1 - i * 0.02, duration: 0.18, ease: "back.out(2)" },
        at,
      ).to(cardEl, { y: 0, rotation: 0, scale: 1, duration: 0.6, ease: "elastic.out(1, 0.5)" }, at + 0.18);
    });

    tl.to(bars, { scaleX: 1, duration: 0.34, stagger: 0.06, ease: "power2.out" }, hitAt + 0.46)
      .fromTo(
        selectbox,
        { opacity: 0, scale: 1.16 },
        { opacity: 1, scale: 1, duration: 0.3, ease: "back.out(1.9)", immediateRender: false },
        hitAt + 0.98,
      )
      .fromTo(
        handles,
        { opacity: 0, scale: 0 },
        {
          opacity: 1,
          scale: 1,
          duration: 0.24,
          stagger: 0.045,
          ease: "back.out(3)",
          immediateRender: false,
        },
        hitAt + 1.08,
      )
      // ------------------------------------------------------------------ seal
      .fromTo(
        seal,
        { y: -tile * 0.95, scale: 1.75, rotation: -24 },
        { y: 0, scale: 1.12, rotation: 0, duration: 0.3, ease: "power4.in", immediateRender: false },
        sealAt,
      )
      .fromTo(
        seal,
        { opacity: 0 },
        { opacity: 1, duration: 0.07, ease: "none", immediateRender: false },
        sealAt,
      )
      .to(seal, { scale: 0.96, duration: 0.1, ease: "power2.out" }, impactAt)
      .to(seal, { scale: 1, duration: 0.32, ease: "back.out(2.4)" }, impactAt + 0.1)
      // ---------------------------------------------------------------- impact
      .to(ready, { scaleX: 1.05, scaleY: 0.95, duration: 0.07, ease: "power2.in" }, impactAt)
      .to(ready, { scaleX: 1, scaleY: 1, duration: 0.56, ease: "elastic.out(1, 0.42)" }, impactAt + 0.07)
      .to(raw, { y: -4 * u, duration: 0.12, ease: "power2.out" }, impactAt)
      .to(raw, { y: 0, duration: 0.56, ease: "elastic.out(1, 0.45)" }, impactAt + 0.12)
      .fromTo(
        ghost,
        { opacity: 0, y: 12, scale: 0.72, rotation: -5 },
        { opacity: 1, y: 0, scale: 1, rotation: -2, duration: 0.36, ease: "back.out(2.2)", immediateRender: false },
        impactAt + 0.06,
      )
      .to(ghost, { y: -3 * u, duration: 0.62, yoyo: true, repeat: 1, ease: "sine.inOut" }, impactAt + 0.52);

    ringPop(tl, sealBox.cx, sealBox.cy, impactAt, 2, 1);
    ringPop(tl, readyBox.cx, readyBox.cy, impactAt + 0.04, 3, 2);
    confettiBurst(tl, readyBox.cx, readyBox.cy, impactAt + 0.02, 0, 16);

    // ----------------------------------------------------------------- payoff
    tl.to(raw, { y: -7 * u, rotation: -5, duration: 0.17, ease: "power2.out" }, payAt)
      .to(raw, { y: 0, rotation: 0, duration: 0.62, ease: "elastic.out(1, 0.42)" }, payAt + 0.17)
      .to(ready, { y: -7 * u, rotation: 5, duration: 0.17, ease: "power2.out" }, payAt + 0.07)
      .to(ready, { y: 0, rotation: 0, duration: 0.62, ease: "elastic.out(1, 0.42)" }, payAt + 0.24)
      .to(avatarPic, { scale: 1.1, rotation: -7, duration: 0.16, ease: "back.out(2)" }, payAt + 0.05)
      .to(avatarPic, { scale: 1, rotation: 0, duration: 0.55, ease: "elastic.out(1, 0.45)" }, payAt + 0.21)
      .fromTo(
        emote,
        { opacity: 0, scale: 0, rotation: -30 },
        { opacity: 1, scale: 1, rotation: 6, duration: 0.34, ease: "back.out(2.8)", immediateRender: false },
        payAt + 0.16,
      )
      .to(emote, { rotation: -5, duration: 0.22, yoyo: true, repeat: 2, ease: "sine.inOut" }, payAt + 0.5)
      .fromTo(
        swash,
        { opacity: 0, clipPath: "inset(0 100% 0 0)", skewX: -5 },
        {
          opacity: 1,
          clipPath: "inset(0 0% 0 0)",
          skewX: 0,
          duration: 0.52,
          ease: "power2.inOut",
          immediateRender: false,
        },
        payAt + 0.14,
      )
      // -------------------------------------------------------------- CTA tap
      .fromTo(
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
      .set(ctaSheen, { opacity: 0 }, tapAt + 0.78);

    avatarRings.forEach((ring, i) => {
      tl.fromTo(
        ring,
        { opacity: 0.85, scale: 0.55 },
        { opacity: 0, scale: 1.95, duration: 0.72, ease: "power2.out", immediateRender: false },
        payAt + 0.08 + i * 0.15,
      );
    });

    // ------------------------------------------------------------------ reset
    tl.to(seal, { y: -tile * 0.35, scale: 0.62, rotation: 14, opacity: 0, duration: 0.32, ease: "power2.in" }, outAt)
      .to(selectbox, { opacity: 0, scale: 0.92, duration: 0.26, ease: "power2.in" }, outAt)
      .to(handles, { opacity: 0, scale: 0, duration: 0.2, ease: "power2.in" }, outAt)
      .to(ghost, { opacity: 0, y: 8, scale: 0.84, rotation: 4, duration: 0.28, ease: "power2.in" }, outAt)
      .to(swash, { opacity: 0, duration: 0.22, ease: "power1.in" }, outAt)
      .to(emote, { opacity: 0, scale: 0.5, rotation: 20, duration: 0.24, ease: "power2.in" }, outAt)
      .to(cursor, { x: -12, y: 8, opacity: 0, duration: 0.32, ease: "power2.in" }, outAt - 0.04)
      .to({}, { duration: 0.12 }, outAt + 0.42);

    // ---------------------------------------------------------------- ambient
    const ambient: Tween[] = [
      gsap.to(floatRaw, {
        y: -3.2 * u,
        rotation: -1.1,
        duration: 2.9,
        ease: "sine.inOut",
        repeat: -1,
        yoyo: true,
      }),
      gsap.to(floatReady, {
        y: 3.4 * u,
        rotation: 1.2,
        duration: 3.3,
        delay: 0.5,
        ease: "sine.inOut",
        repeat: -1,
        yoyo: true,
      }),
      gsap.to(avatar, {
        y: -2.6,
        rotation: 2.4,
        duration: 2.7,
        ease: "sine.inOut",
        repeat: -1,
        yoyo: true,
      }),
    ];

    sparkles.forEach((spark, i) => {
      ambient.push(
        gsap.to(spark, {
          opacity: 0.96,
          scale: 1.22,
          rotation: i % 2 === 0 ? 14 : -14,
          duration: 1.15 + (i % 3) * 0.4,
          delay: 0.2 * i,
          ease: "sine.inOut",
          repeat: -1,
          yoyo: true,
        }),
      );
    });

    const sweep = { p: -0.32 };
    gsap.set(sheen, { x: sweep.p * card.clientWidth, opacity: 1 });
    ambient.push(
      gsap.to(sweep, {
        p: 1.28,
        duration: 1.2,
        ease: "power2.inOut",
        repeat: -1,
        repeatDelay: 5.6,
        onUpdate: () => {
          gsap.set(sheen, { x: sweep.p * card.clientWidth });
        },
      }),
    );

    return { loop: tl, ambient };
  };

  const startLoop = () => {
    if (disposed || mm) return;
    mm = gsap.matchMedia();
    mm.add(
      {
        compact: "(max-width: 819px)",
        mid: "(min-width: 820px) and (max-width: 1059px)",
        wide: "(min-width: 1060px)",
      },
      (mmCtx) => {
        const built = buildLoop(mmCtx.conditions?.compact === true);
        active = { loop: built.loop, ambient: built.ambient };
        sync();
        return () => {
          if (active?.loop === built.loop) active = null;
        };
      },
    );
  };

  // Pointer tilt on the tile pair (fine pointers only; the loop and entrance
  // never touch this wrapper's rotationX/Y).
  let onPointerMove: ((event: PointerEvent) => void) | undefined;
  let onPointerLeave: (() => void) | undefined;

  const ctx = gsap.context(() => {
    gsap.set(pair, { transformPerspective: 900 });
    const tiltY = gsap.quickTo(pair, "rotationY", { duration: 0.6, ease: "power3.out" });
    const tiltX = gsap.quickTo(pair, "rotationX", { duration: 0.6, ease: "power3.out" });
    onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
      const rect = card.getBoundingClientRect();
      const nx = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width) * 2 - 1));
      const ny = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height) * 2 - 1));
      tiltY(nx * 6);
      tiltX(-ny * 4);
    };
    onPointerLeave = () => {
      tiltX(0);
      tiltY(0);
    };
    card.addEventListener("pointermove", onPointerMove);
    card.addEventListener("pointerleave", onPointerLeave);

    // One-shot entrance. Starts once the banner scrolls into view, then hands
    // over to the endless loop.
    const intro = gsap.timeline({
      scrollTrigger: { trigger: card, start: "top 86%", once: true },
      defaults: { ease: "power3.out" },
      onComplete: () => {
        if (disposed) return;
        state.ready = true;
        startLoop();
        sync();
      },
    });

    intro
      .from(card, { y: 30, opacity: 0, scale: 0.985, duration: 0.65 }, 0)
      .from(avatar, { opacity: 0, scale: 0.55, rotation: -12, duration: 0.55, ease: "back.out(2)" }, 0.1)
      .from(heading, { opacity: 0, y: 18, duration: 0.55 }, 0.16)
      .from(accent, { yPercent: 22, scale: 0.92, rotation: -3, duration: 0.5, ease: "back.out(1.8)" }, 0.3)
      .from(copy, { opacity: 0, y: 14, duration: 0.5 }, 0.34)
      .from(ctaWrap, { opacity: 0, y: 16, scale: 0.94, duration: 0.5, ease: "back.out(1.7)" }, 0.42)
      .from(icons, { opacity: 0, y: 26, scale: 0.9, rotation: -5, duration: 0.6, ease: "back.out(1.5)" }, 0.46);

    avatarRings.forEach((ring, i) => {
      intro.fromTo(
        ring,
        { opacity: 0.8 - i * 0.1, scale: 0.6 },
        { opacity: 0, scale: 1.85 - i * 0.2, duration: 0.7, ease: "power2.out", immediateRender: false },
        0.2 + i * 0.12,
      );
    });
  }, card);

  observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry) return;
      state.visible = entry.isIntersecting;
      sync();
    },
    { threshold: 0.2 },
  );
  observer.observe(card);

  const onVisibilityChange = () => sync();
  document.addEventListener("visibilitychange", onVisibilityChange);

  return () => {
    disposed = true;
    observer?.disconnect();
    document.removeEventListener("visibilitychange", onVisibilityChange);
    if (onPointerMove) card.removeEventListener("pointermove", onPointerMove);
    if (onPointerLeave) card.removeEventListener("pointerleave", onPointerLeave);
    mm?.revert();
    ctx.revert();
  };
}

export function useFinalCtaMotion(rootRef: RefObject<HTMLElement | null>): void {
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
      cleanup = initFinalCta(gsap, rootRef.current);
    })();

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [rootRef]);
}
