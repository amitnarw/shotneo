/**
 * Motion for the landing "Pick a template." mosaic.
 *
 * A calm left-to-right tour over the static cards, in the same motion
 * language as How-it-works / Final-CTA (lazy GSAP, a looping beat timeline
 * plus a separate ambient layer, paused off-screen or in a hidden tab, full
 * cleanup, and a finished static DOM for SSR, no-JS and reduced motion) but
 * with its own choreography: a travelling wave across the columns rather
 * than per-card scenes or a raw-to-ready flight.
 *
 *   Loop (~7s + breath): a spotlight tour — each column lifts and grows
 *   from its baseline in turn while its art plays a bigger beat:
 *     col 1  stat pops, chevrons cascade, CTA arrow hops, sheen sweeps
 *     col 2  ghost phone swings out, CleanArt bars shimmer, sparkle bursts
 *     col 4  "Aa" hops, italic "a" bounces, spec rows spotlight down the list
 *     col 3  centre title lifts and its arrow hops
 *     col 5  sheets swing around the fan pivot, heart pops
 *     shield pops late in col 1, then everything rests at its start pose
 *
 *   Ambient (separate elements, sine yoyo): the columns themselves bob and
 *   sway from their baseline in a phase-offset travelling wave, plus main
 *   phone float, chevron and wave drift, stat-copy bob.
 *
 * Animation targets are nested so transforms never fight: LandingScreen
 * reveal (column) > ambient wave (column, delayed past the reveal) >
 * spotlight tour (spot wrapper) > card link hover (CSS) > art beats.
 * Every decorative extra (sheens) is pointer-events-none, aria-hidden and
 * opacity-0 in CSS until GSAP runs. `[data-show-*]` are the motion hooks.
 */

import { useEffect, type RefObject } from "react";

type Gsap = typeof import("gsap").gsap;
type Timeline = ReturnType<Gsap["timeline"]>;
type Tween = ReturnType<Gsap["to"]>;

const must = <T extends Element>(root: ParentNode, selector: string): T => {
  const el = root.querySelector(selector);
  if (!el) throw new Error(`Showcase motion: missing ${selector}`);
  return el as T;
};

const all = <T extends Element>(root: ParentNode, selector: string): T[] =>
  Array.from(root.querySelectorAll<T>(selector));

function initShowcase(gsap: Gsap, root: HTMLElement): () => void {
  const cleanups: Array<() => void> = [];
  let loop: Timeline | null = null;
  let ambient: Tween[] = [];
  let visible = false;

  const sync = () => {
    const run = visible && !document.hidden;
    loop?.paused(!run);
    for (const tween of ambient) tween.paused(!run);
  };

  const ctx = gsap.context(() => {
    const stat = must<HTMLElement>(root, "[data-show-stat]");
    const statCopy = must<HTMLElement>(root, ".showcase-stat-copy");
    const chevronSvg = must<SVGElement>(root, ".showcase-chevron");
    const chevrons = all<SVGPathElement>(root, "[data-show-chevron]");
    const shield = must<HTMLElement>(root, "[data-show-shield]");
    const ghost = must<SVGGElement>(root, "[data-show-clean-ghost]");
    const cleanMain = must<SVGGElement>(root, "[data-show-clean-main]");
    const cleanSpark = must<SVGGElement>(root, "[data-show-clean-spark]");
    const cleanBars = all<SVGElement>(root, "[data-show-clean-bar]");
    const centerTitle = must<HTMLElement>(root, "[data-show-center-title]");
    const aa = must<HTMLElement>(root, "[data-show-aa]");
    const aaAccent = must<HTMLElement>(root, "[data-show-aa-a]");
    const specRows = all<HTMLElement>(root, "[data-show-spec-row]");
    const sheets = all<SVGGElement>(root, "[data-show-sheet]");
    const waves = all<SVGPathElement>(root, "[data-show-wave]");
    const arrows = all<HTMLElement>(root, "[data-show-arrow]");
    const heart = must<HTMLElement>(root, "[data-show-heart]");
    const titleTile = must<HTMLElement>(root, "[data-show-title-tile]");
    const sheens = all<HTMLElement>(root, "[data-show-sheen]");
    const spots = all<HTMLElement>(root, "[data-show-spot]");
    const cols = all<HTMLElement>(root, ".showcase-col");

    const arrowFor = (index: number) => arrows[index] ?? null;

    // Pivot each SVG group around its illustrated centre / fan base. The
    // outer <g> keeps the static tilt; GSAP only ever drives these inners.
    gsap.set(ghost, { svgOrigin: "172 168" });
    gsap.set(cleanMain, { svgOrigin: "104 162" });
    gsap.set(cleanSpark, { svgOrigin: "196 127" });
    gsap.set(sheets, { svgOrigin: "110 214" });
    gsap.set([stat, aa, centerTitle, shield, heart, titleTile, ...arrows], {
      transformOrigin: "50% 50%",
    });
    // Spotlight columns grow from their shared baseline; the ambient wave
    // sways the columns around the same pivot. Origin only — no transform
    // values are written here, so the reveal tween is undisturbed.
    gsap.set(spots, { transformOrigin: "50% 100%" });
    gsap.set(cols, { transformOrigin: "50% 100%" });
    gsap.set(sheens, { xPercent: -180, opacity: 0 });

    const sheenSweep = (tl: Timeline, el: HTMLElement | undefined, at: number) => {
      if (!el) return;
      tl.fromTo(
        el,
        { xPercent: -180, opacity: 0 },
        { xPercent: 340, opacity: 1, duration: 0.95, ease: "power2.inOut", immediateRender: false },
        at,
      ).to(el, { opacity: 0, duration: 0.18, ease: "power1.out" }, at + 0.95);
    };

    const pop = (
      tl: Timeline,
      el: HTMLElement,
      at: number,
      scaleTo: number,
      up: Record<string, number>,
    ) => {
      tl.to(el, { ...up, scale: scaleTo, duration: 0.28, ease: "back.out(2)" }, at).to(
        el,
        { x: 0, y: 0, rotation: 0, scale: 1, duration: 0.65, ease: "elastic.out(1, 0.5)" },
        at + 0.44,
      );
    };

    // Whole-column spotlight: lift and grow from the baseline, hold a beat,
    // then settle back elastically into the row.
    const spotlight = (el: HTMLElement | undefined, at: number, rotation: number) => {
      if (!el) return;
      tl.to(el, { y: -14, scale: 1.03, rotation, duration: 0.38, ease: "back.out(1.5)" }, at).to(
        el,
        { y: 0, scale: 1, rotation: 0, duration: 0.8, ease: "elastic.out(1, 0.45)" },
        at + 0.52,
      );
    };

    const tl = gsap.timeline({ repeat: -1, repeatDelay: 0.65, defaults: { ease: "power3.out" } });
    loop = tl;

    // ---- opening: title tile bounce, then col 1 spotlight --------------------
    pop(tl, titleTile, 0.02, 1.3, { rotation: -8 });
    spotlight(spots[0], 0.08, -0.8);
    pop(tl, stat, 0.12, 1.24, {});
    chevrons.forEach((path, i) => {
      tl.to(path, { y: -9, duration: 0.24, ease: "power2.out" }, 0.16 + i * 0.1).to(
        path,
        { y: 0, duration: 0.45, ease: "power3.out" },
        0.42 + i * 0.1,
      );
    });
    const firstArrow = arrowFor(0);
    if (firstArrow) pop(tl, firstArrow, 0.6, 1.28, { x: 4, y: -4, rotation: 8 });
    sheenSweep(tl, sheens[0], 0.35);

    // ---- col 2: ghost swing, bar shimmer, sparkle burst ----------------------
    spotlight(spots[1], 1.35, 0.7);
    tl.to(ghost, { x: 12, y: -9, rotation: 3.2, duration: 0.5, ease: "back.out(1.6)" }, 1.42)
      .to(ghost, { x: 0, y: 0, rotation: 0, duration: 0.75, ease: "elastic.out(1, 0.5)" }, 2.0);
    cleanBars.forEach((bar, i) => {
      tl.to(bar, { opacity: 0.28, duration: 0.16, ease: "power1.out" }, 1.5 + i * 0.08).to(
        bar,
        { opacity: 1, duration: 0.35, ease: "power2.out" },
        1.68 + i * 0.08,
      );
    });
    tl.to(cleanSpark, { scale: 1.7, rotation: 70, duration: 0.24, ease: "back.out(2.2)" }, 2.15).to(
      cleanSpark,
      { scale: 1, rotation: 0, duration: 0.5, ease: "elastic.out(1, 0.5)" },
      2.5,
    );
    sheenSweep(tl, sheens[1], 1.95);

    // Shield payoff for col 1's short card, travelling back across the tour.
    pop(tl, shield, 2.6, 1.32, { rotation: -10 });

    // ---- col 4: "Aa" hop, rows spotlight down the list -----------------------
    spotlight(spots[3], 3.05, -0.7);
    pop(tl, aa, 3.12, 1.09, { y: -13, rotation: -3.5 });
    pop(tl, aaAccent, 3.22, 1.4, { rotation: 8 });
    specRows.forEach((row, i) => {
      const at = 3.3 + i * 0.17;
      const others = specRows.filter((_, j) => j !== i);
      tl.to(others, { opacity: 0.45, duration: 0.18, ease: "power1.out" }, at)
        .to(row, { x: 9, scale: 1.07, duration: 0.22, ease: "back.out(1.9)" }, at)
        .to(row, { x: 0, scale: 1, opacity: 1, duration: 0.5, ease: "elastic.out(1, 0.5)" }, at + 0.3)
        .to(others, { opacity: 1, duration: 0.35, ease: "power2.out" }, at + 0.32);
    });
    sheenSweep(tl, sheens[2], 3.35);

    // ---- col 3: centre title lift + arrow hop --------------------------------
    spotlight(spots[2], 4.35, 0.5);
    pop(tl, centerTitle, 4.42, 1.08, { y: -8 });
    const centerArrow = arrowFor(1);
    if (centerArrow) pop(tl, centerArrow, 4.58, 1.3, { x: 4, y: -4, rotation: 9 });

    // ---- col 5: sheet swing left-to-right, arrow, heart ----------------------
    spotlight(spots[4], 5.05, 0.8);
    // DOM draw order is outer sheets first; ripple in visual order instead.
    const visualSheets = [0, 2, 3, 1].flatMap((i) => sheets[i] ?? []);
    visualSheets.forEach((sheet, i) => {
      tl.to(sheet, { rotation: -6, y: -8, scale: 1.05, duration: 0.26, ease: "back.out(1.7)" }, 5.18 + i * 0.14).to(
        sheet,
        { rotation: 0, y: 0, scale: 1, duration: 0.65, ease: "elastic.out(1, 0.5)" },
        5.5 + i * 0.14,
      );
    });
    const lastArrow = arrowFor(2);
    if (lastArrow) pop(tl, lastArrow, 5.65, 1.28, { x: 4, y: -4, rotation: -8 });
    pop(tl, heart, 5.95, 1.32, { rotation: -9 });

    // Tail pad so the repeat joins on the resting pose.
    tl.to({}, { duration: 0.15 }, 6.95);

    // ---- ambient layer (separate elements from the loop beats) ---------------
    // Columns bob/sway from their baseline in a travelling wave. Delayed
    // past the LandingScreen reveal (~1s incl. stagger) so the two column
    // tweens never overlap; same duration + per-column delay = steady phase.
    ambient = [
      ...cols.map((col, i) =>
        gsap.to(col, {
          y: -6,
          rotation: i % 2 === 0 ? -0.55 : 0.55,
          duration: 3,
          delay: 1.8 + i * 0.45,
          ease: "sine.inOut",
          repeat: -1,
          yoyo: true,
        }),
      ),
      gsap.to(cleanMain, {
        y: -7,
        rotation: -1.8,
        duration: 3.1,
        ease: "sine.inOut",
        repeat: -1,
        yoyo: true,
      }),
      gsap.to(chevronSvg, {
        y: -5,
        duration: 2.9,
        ease: "sine.inOut",
        repeat: -1,
        yoyo: true,
      }),
      gsap.to(statCopy, {
        y: -4,
        duration: 3.4,
        delay: 0.6,
        ease: "sine.inOut",
        repeat: -1,
        yoyo: true,
      }),
      ...waves.map((wave, i) =>
        gsap.to(wave, {
          y: i % 2 === 0 ? -7 : 7,
          duration: 3.2 + i * 0.35,
          delay: i * 0.3,
          ease: "sine.inOut",
          repeat: -1,
          yoyo: true,
        }),
      ),
    ];

    // Nothing moves until the section is actually on screen.
    tl.pause();
    for (const tween of ambient) tween.pause();
  }, root);

  const observer = new IntersectionObserver(
    ([entry]) => {
      visible = entry?.isIntersecting ?? false;
      sync();
    },
    { threshold: 0.15 },
  );
  observer.observe(root);
  const onVisibility = () => sync();
  document.addEventListener("visibilitychange", onVisibility);
  cleanups.push(() => {
    observer.disconnect();
    document.removeEventListener("visibilitychange", onVisibility);
  });

  return () => {
    for (const fn of cleanups) fn();
    ctx.revert();
  };
}

export function useShowcaseMotion(rootRef: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let cancelled = false;
    let cleanup: (() => void) | undefined;

    void (async () => {
      const { gsap } = await import("gsap");
      if (cancelled || !rootRef.current) return;
      cleanup = initShowcase(gsap, rootRef.current);
    })();

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [rootRef]);
}
