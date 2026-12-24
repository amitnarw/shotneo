/**
 * Motion for the landing "Sizes in the zip" bento, modelled on
 * howItWorksMotion.ts.
 *
 * A lazy-loaded GSAP effect runs a single looping spec-check scene while the
 * section is on screen:
 *   - mosaic: the tile lattice ripples and the four finished previews pop in
 *   - required iPhone: 1179×2556 then 1206×2622 take turns in focus
 *   - optional iPhone: the yellow tile wiggles and 1320×2868 pulses
 *   - Google Play: Android phone then Feature graphic chips pop in turn
 *   - coming soon: amber tiles ripple and the spec-check stamp lands
 *   - payoff: the previews bounce once and the "Check sizes" tile nudges
 * Between beats the previews drift gently; the loop repeats forever while
 * the section is visible and pauses off-screen or in a hidden tab.
 *
 * The DOM starts and ends every beat in its complete resting state, so SSR,
 * no-JS and prefers-reduced-motion all show the finished section. One-shot
 * heading/card entrances live in a separate ScrollTrigger pass so they never
 * fight the loop; only transforms and opacity are animated.
 */

import { useEffect, type RefObject } from "react";

type Gsap = typeof import("gsap").gsap;
type Timeline = ReturnType<Gsap["timeline"]>;

/* Desktop visual reading order for the one-shot card entrance. */
const CARD_ORDER = ["mosaic", "stat", "optional", "coming", "play"] as const;

const must = <T extends Element>(root: ParentNode, selector: string): T => {
  const el = root.querySelector(selector);
  if (!el) throw new Error(`Scaling motion: missing ${selector}`);
  return el as T;
};

const all = <T extends Element>(root: ParentNode, selector: string): T[] =>
  Array.from(root.querySelectorAll<T>(selector));

/** Cards get their one-shot entrance; the looping scene owns everything inside. */
function buildEntrance(gsap: Gsap, root: HTMLElement): () => void {
  const heading = must<HTMLElement>(root, "[data-scaling-heading]");
  const grid = must<HTMLElement>(root, "[data-scaling-grid]");
  const cards = new Map<string, HTMLElement>();
  for (const card of all<HTMLElement>(root, "[data-scaling-card]")) {
    const type = card.dataset.scalingCard;
    if (type) cards.set(type, card);
  }

  // Heading: the violet sticker settles, the title rises in, then the
  // italic "zip" gets a small editorial kick.
  const headingCtx = gsap.context(() => {
    const headingIcon = must<HTMLElement>(heading, "[data-scaling-heading-icon]");
    const headingCopy = must<HTMLElement>(heading, "[data-scaling-heading-copy]");
    const headingAccent = must<HTMLElement>(heading, "[data-scaling-heading-accent]");
    gsap
      .timeline({
        scrollTrigger: { trigger: heading, start: "top 88%", once: true },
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
      .from(
        headingCopy,
        { opacity: 0, y: 15, duration: 0.55, ease: "power3.out" },
        0.04,
      )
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
  }, root);

  // Desktop reveals the whole grid as one staggered composition; below
  // 981px each card enters when it reaches the viewport.
  const mm = gsap.matchMedia();
  mm.add(
    {
      desktop: "(min-width: 981px)",
      narrow: "(max-width: 980px)",
    },
    (mmContext) => {
      if (mmContext.conditions?.desktop === true) {
        const gridTl = gsap.timeline({
          scrollTrigger: { trigger: grid, start: "top 84%", once: true },
        });
        CARD_ORDER.forEach((type, index) => {
          const card = cards.get(type);
          if (!card) return;
          gridTl.from(
            card,
            {
              opacity: 0,
              y: 24,
              scale: 0.985,
              duration: 0.62,
              ease: "power3.out",
            },
            index * 0.075,
          );
        });
        return;
      }

      for (const type of CARD_ORDER) {
        const card = cards.get(type);
        if (!card) continue;
        gsap.from(card, {
          opacity: 0,
          y: 24,
          scale: 0.985,
          duration: 0.55,
          ease: "power3.out",
          scrollTrigger: { trigger: card, start: "top 88%", once: true },
        });
      }
    },
  );

  return () => {
    mm.revert();
    headingCtx.revert();
  };
}

/** The infinite scene. ~5.7s of beats plus a short breath before repeating. */
function buildLoop(gsap: Gsap, root: HTMLElement): Timeline {
  const mosaic = must<HTMLElement>(root, '[data-scaling-card="mosaic"]');
  const stat = must<HTMLElement>(root, '[data-scaling-card="stat"]');
  const optional = must<HTMLElement>(root, '[data-scaling-card="optional"]');
  const coming = must<HTMLElement>(root, '[data-scaling-card="coming"]');
  const play = must<HTMLElement>(root, '[data-scaling-card="play"]');

  const tiles = all<HTMLElement>(mosaic, "[data-scaling-tile]");
  const previews = all<HTMLElement>(mosaic, "[data-scaling-preview]");
  const ctaIcon = must<HTMLElement>(mosaic, "[data-scaling-cta-icon]");
  const ctaArrow = must<HTMLElement>(mosaic, "[data-scaling-cta-arrow]");

  const primary = must<HTMLElement>(stat, "[data-scaling-stat-primary]");
  const secondary = must<HTMLElement>(stat, "[data-scaling-stat-secondary]");
  const statLabel = must<HTMLElement>(stat, "[data-scaling-stat-label]");
  const statNote = must<HTMLElement>(stat, "[data-scaling-stat-note]");
  const statDeco = must<HTMLElement>(stat, "[data-scaling-stat-deco]");

  const optionalIcon = must<HTMLElement>(optional, "[data-scaling-optional-icon]");
  const optionalLabel = must<HTMLElement>(optional, "[data-scaling-optional-label]");
  const optionalValue = must<HTMLElement>(optional, "[data-scaling-optional-value]");

  const playLabel = must<HTMLElement>(play, "[data-scaling-play-label]");
  const chips = all<HTMLElement>(play, "[data-scaling-play-chip]");
  const icons = all<HTMLElement>(play, "[data-scaling-play-icon]");
  const androidChip = chips[0];
  const featureChip = chips[1];
  const androidIcon = icons[0];
  const featureIcon = icons[1];

  const comingTiles = all<HTMLElement>(coming, "[data-scaling-coming-tile]");
  const stamp = must<HTMLElement>(coming, "[data-scaling-stamp]");

  gsap.set([primary, secondary], { transformOrigin: "left center" });
  gsap.set(optionalValue, { transformOrigin: "right center" });
  gsap.set(statDeco, { transformOrigin: "100% 0%" });

  const tl = gsap.timeline({
    repeat: -1,
    repeatDelay: 0.35,
    defaults: { ease: "power2.out" },
  });

  // 0.00 — Mosaic: tiles breathe down then ripple back, previews dip and
  // pop in, then drift gently while the spec cards take their turns. Every
  // beat starts and ends at rest so the repeat is seamless.
  tl.to(
    tiles,
    {
      opacity: 0.32,
      scale: 0.92,
      duration: 0.2,
      ease: "power1.in",
      stagger: { each: 0.018, grid: [4, 4], from: "start" },
    },
    0,
  )
    .to(
      tiles,
      {
        opacity: 1,
        scale: 1,
        duration: 0.45,
        ease: "back.out(1.5)",
        stagger: { each: 0.018, grid: [4, 4], from: "start" },
      },
      0.2,
    )
    .to(
      previews,
      {
        opacity: 0.45,
        y: 7,
        scale: 0.86,
        duration: 0.18,
        ease: "power2.in",
        stagger: 0.06,
      },
      0,
    )
    .to(
      previews,
      {
        opacity: 1,
        y: 0,
        scale: 1,
        duration: 0.55,
        ease: "back.out(1.7)",
        stagger: 0.06,
      },
      0.18,
    )
    .to(
      previews,
      {
        y: -4,
        duration: 0.48,
        repeat: 2,
        yoyo: true,
        ease: "sine.inOut",
        stagger: 0.09,
      },
      0.95,
    );

  // 0.90 — Required iPhone: 1179×2556 focuses first, then 1206×2622.
  tl.to(statDeco, { opacity: 0.58, scale: 1.035, duration: 0.55, ease: "sine.inOut" }, 0.9)
    .to(secondary, { opacity: 0.4, duration: 0.24, ease: "power2.out" }, 0.9)
    .to(statLabel, { opacity: 0.45, duration: 0.24, ease: "power2.out" }, 0.9)
    .to(statNote, { opacity: 0.62, duration: 0.3, ease: "power2.out" }, 0.9)
    .to(
      primary,
      { y: -4, scale: 1.045, duration: 0.34, ease: "back.out(1.8)" },
      0.9,
    )
    .to(primary, { y: 0, scale: 1, duration: 0.28, ease: "power2.inOut" }, 1.3)
    .to(
      secondary,
      {
        opacity: 1,
        y: -4,
        scale: 1.04,
        duration: 0.34,
        ease: "back.out(1.8)",
      },
      1.34,
    )
    .to(statLabel, { opacity: 1, duration: 0.28, ease: "power2.out" }, 1.34)
    .to(statNote, { opacity: 1, duration: 0.32, ease: "power2.out" }, 1.56)
    .to(secondary, { y: 0, scale: 1, duration: 0.28, ease: "power2.inOut" }, 1.7)
    .to(statDeco, { opacity: 1, scale: 1, duration: 0.55, ease: "sine.inOut" }, 1.48);

  // 2.04 — Optional iPhone row: the yellow tile wiggles, the value pulses.
  tl.to(
    optionalIcon,
    { rotation: -10, scale: 1.08, y: -2, duration: 0.16, ease: "power2.out" },
    2.04,
  )
    .to(
      optionalIcon,
      { rotation: 6, scale: 1.05, y: 0, duration: 0.16, ease: "power2.inOut" },
      2.2,
    )
    .to(
      optionalIcon,
      { rotation: 0, scale: 1, y: 0, duration: 0.22, ease: "power2.out" },
      2.36,
    )
    .to(
      optionalValue,
      { scale: 1.06, y: -2, duration: 0.2, ease: "back.out(2)" },
      2.12,
    )
    .to(
      optionalValue,
      { scale: 1, y: 0, duration: 0.24, ease: "power2.inOut" },
      2.34,
    )
    .to(optionalLabel, { opacity: 0.7, duration: 0.18, ease: "power2.out" }, 2.12)
    .to(optionalLabel, { opacity: 1, duration: 0.22, ease: "power2.out" }, 2.34);

  // 2.60 — Google Play rail: Android phone, then Feature graphic.
  if (androidChip && featureChip && androidIcon && featureIcon) {
    tl.to(playLabel, { opacity: 0.6, duration: 0.2, ease: "power2.out" }, 2.6)
      .to(chips, { opacity: 0.58, duration: 0.18, ease: "power2.out" }, 2.6)
      .to(
        androidChip,
        {
          opacity: 1,
          y: -3,
          scale: 1.035,
          duration: 0.22,
          ease: "back.out(1.8)",
        },
        2.8,
      )
      .to(
        androidIcon,
        { scale: 1.12, rotation: -6, duration: 0.2, ease: "back.out(2)" },
        2.8,
      )
      .to(
        androidChip,
        { y: 0, scale: 1, duration: 0.22, ease: "power2.inOut" },
        3.06,
      )
      .to(
        androidIcon,
        { scale: 1, rotation: 0, duration: 0.2, ease: "power2.inOut" },
        3.06,
      )
      .to(
        featureChip,
        {
          opacity: 1,
          y: -3,
          scale: 1.035,
          duration: 0.22,
          ease: "back.out(1.8)",
        },
        3.14,
      )
      .to(
        featureIcon,
        { scale: 1.12, rotation: 6, duration: 0.2, ease: "back.out(2)" },
        3.14,
      )
      .to(
        featureChip,
        { y: 0, scale: 1, duration: 0.22, ease: "power2.inOut" },
        3.4,
      )
      .to(
        featureIcon,
        { scale: 1, rotation: 0, duration: 0.2, ease: "power2.inOut" },
        3.4,
      )
      .to(playLabel, { opacity: 1, duration: 0.24, ease: "power2.out" }, 3.2);
  }

  // 3.68 — Coming soon + verified stamp: amber tiles dip and ripple back
  // from the centre, then the stamp lands.
  tl.to(
    comingTiles,
    {
      opacity: 0.2,
      scale: 0.86,
      duration: 0.2,
      ease: "power2.in",
      stagger: { each: 0.028, grid: [4, 3], from: "center" },
    },
    3.68,
  )
    .to(
      comingTiles,
      {
        opacity: 1,
        scale: 1,
        duration: 0.42,
        ease: "back.out(1.6)",
        stagger: { each: 0.028, grid: [4, 3], from: "center" },
      },
      3.88,
    )
    .to(
      stamp,
      { scale: 1.07, y: -3, rotation: 1.5, duration: 0.22, ease: "back.out(2.2)" },
      3.9,
    )
    .to(
      stamp,
      { scale: 1, y: 0, rotation: 0, duration: 0.34, ease: "power2.inOut" },
      4.12,
    );

  // 4.50 — Payoff: previews bounce once, CTA tile + arrow nudge, then rest.
  tl.to(
    previews,
    {
      y: -8,
      scale: 1.05,
      duration: 0.22,
      ease: "power2.out",
      stagger: 0.05,
    },
    4.5,
  )
    .to(
      previews,
      {
        y: 0,
        scale: 1,
        duration: 0.34,
        ease: "back.out(1.8)",
        stagger: 0.05,
      },
      4.72,
    )
    .to(
      ctaIcon,
      { y: -2, rotation: -8, scale: 1.08, duration: 0.2, ease: "back.out(2)" },
      4.5,
    )
    .to(ctaArrow, { x: 3, y: -3, duration: 0.2, ease: "power2.out" }, 4.5)
    .to(
      ctaIcon,
      { y: 0, rotation: 0, scale: 1, duration: 0.28, ease: "power2.inOut" },
      4.7,
    )
    .to(ctaArrow, { x: 0, y: 0, duration: 0.28, ease: "power2.inOut" }, 4.7)
    // Breath before the next cycle (repeatDelay adds 0.35s more).
    .to({}, { duration: 0.45 }, 5.25);

  return tl;
}

function initScalingMotion(gsap: Gsap, root: HTMLElement): () => void {
  const cleanups: Array<() => void> = [];
  const revertEntrance = buildEntrance(gsap, root);

  const ctx = gsap.context(() => {
    const loop = buildLoop(gsap, root);
    loop.pause();

    let visible = false;
    const sync = () => {
      if (visible && !document.hidden) loop.play();
      else loop.pause();
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        visible = entry.isIntersecting;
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
    revertEntrance();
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
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger"),
      ]);
      if (cancelled || !rootRef.current) return;

      gsap.registerPlugin(ScrollTrigger);
      cleanup = initScalingMotion(gsap, rootRef.current);
    })();

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [rootRef]);
}
