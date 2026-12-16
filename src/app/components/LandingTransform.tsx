/**
 * Raw → Play Store conveyor band — between the icon rail and the templates
 * showcase, matched to the owner-supplied reference: a full-bleed field in
 * both themes, huge light-weight two-line headline, narrow sub, outlined
 * pill, and a curved fan of portrait cards standing on one baseline around
 * a fixed x-ray beam. The outer cards crop at the true screen edges.
 *
 * Seven matched pairs (public/landing/transform, made by
 * `scripts/make-landing-assets.ts --transform`): each card carries a raw
 * phone screenshot and the finished Play render built from that same
 * screen. The fan drifts continuously to the right, forever — no stepping,
 * no hover pause. Left of the beam a card shows its raw screenshot; right
 * of the beam it shows the finished render. The play image is clipped at
 * the exact local x where the card crosses the beam (see
 * transformSplitPercent), so the seam sits on the line and each side's
 * width changes continuously as the card passes through. Figures wrap
 * off-screen (the count is sized to the viewport), so the loop is
 * infinite with no pop. Dust motes drift around the beam. Both themes
 * share the composition; only the field/light tokens change. Static
 * under reduced motion or without JS (SSR renders the settled frame).
 */

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router";

export interface TransformPair {
  id: string;
  rawSrc: string;
  playSrc: string;
  rawAlt: string;
  playAlt: string;
}

/** The seven matched pairs, in fan order (left neighbour of centre first
 *  on the raw side is editorial-01; bold-01 sits at the beam). */
export const TRANSFORM_PAIRS: TransformPair[] = [
  {
    id: "dark-01",
    rawSrc: "/landing/transform/raw-budget.webp",
    playSrc: "/landing/transform/play-dark-01.webp",
    rawAlt: "Raw phone screenshot of the Northstar Budget screen: June spending by category.",
    playAlt: "Finished Google Play screenshot: dark template with the headline “Money, made clear” over the Budget screen.",
  },
  {
    id: "editorial-01",
    rawSrc: "/landing/transform/raw-card.webp",
    playSrc: "/landing/transform/play-editorial-01.webp",
    rawAlt: "Raw phone screenshot of the Northstar Card screen: available balance and card settings.",
    playAlt: "Finished Google Play screenshot: cream editorial template with the headline “Your money, front and centre” over the Card screen.",
  },
  {
    id: "tint-01",
    rawSrc: "/landing/transform/raw-goals.webp",
    playSrc: "/landing/transform/play-tint-01.webp",
    rawAlt: "Raw phone screenshot of the Northstar Goals screen: $1,240 saved of $2,000 for a Trip to Kyoto.",
    playAlt: "Finished Google Play screenshot: green template with the headline “Every dollar, accounted for” over the Goals screen.",
  },
  {
    id: "bold-01",
    rawSrc: "/landing/transform/raw-today.webp",
    playSrc: "/landing/transform/play-bold-01.webp",
    rawAlt: "Raw phone screenshot of the Northstar home screen: total balance and recent activity.",
    playAlt: "Finished Google Play screenshot: teal template with the headline “Spend less, save more” over the home screen.",
  },
  {
    id: "signal-01",
    rawSrc: "/landing/transform/raw-insights.webp",
    playSrc: "/landing/transform/play-signal-01.webp",
    rawAlt: "Raw phone screenshot of the Northstar Insights screen: $2,184 spent in June.",
    playAlt: "Finished Google Play screenshot: blue template with the headline “Your whole wallet, in one view.” over the Insights screen.",
  },
  {
    id: "pop-01",
    rawSrc: "/landing/transform/raw-profile.webp",
    playSrc: "/landing/transform/play-pop-01.webp",
    rawAlt: "Raw phone screenshot of the Northstar Account screen for Alex Morgan.",
    playAlt: "Finished Google Play screenshot: violet template with the headline “Every spend, sorted.” over the Account screen.",
  },
  {
    id: "bubble-01",
    rawSrc: "/landing/transform/raw-activity.webp",
    playSrc: "/landing/transform/play-bubble-01.webp",
    rawAlt: "Raw phone screenshot of the Northstar Activity screen: $486.20 spent this week.",
    playAlt: "Finished Google Play screenshot: pink template with the headline “Goals you will actually hit” over the Activity screen.",
  },
];

const PAIR_BY_ID = new Map(TRANSFORM_PAIRS.map((p) => [p.id, p]));
/** Index of the pair that sits on the beam in the settled frame. */
const CENTRE_PAIR_INDEX = TRANSFORM_PAIRS.findIndex((p) => p.id === "bold-01");

/**
 * Continuous fan geometry. Loop coordinate u is measured in steps
 * (one step = TRANSFORM_STEP loop units, one neighbour card). Anchor
 * table is indexed by |u| / STEP (0 = centre card … 4 = the figure
 * wrapping off the far edge); everything between anchors is linearly
 * interpolated, which is what makes the drift continuous instead of
 * stepped.
 */
export const TRANSFORM_STEP = 1.075;
/** Loop units per second: one neighbour step every ~4.6 s. */
const DRIFT_SPEED = TRANSFORM_STEP / 4.6;
/** Assumed base card width for the SSR/no-JS settled frame (1440×900). */
const SSR_CARD_W = 202;

/* Reference fan: the centre card is the smallest and farthest away, the
   outer pair is largest, nearest and turned hardest — the ramp is steep
   at the ends so the cropped outer cards visibly tower. Every card
   stands on one baseline (see the arc below), so the tops form the arc
   rather than the whole row sinking. */
const ANCHOR_SCALE = [0.62, 0.7, 0.8, 0.93, 1.12];
const ANCHOR_ROTATE_Y = [0, 6, 11, 16, 22];
/** translateZ per anchor: outer cards come toward the viewer. */
const ANCHOR_DEPTH = [0, 20, 45, 75, 110];
/** Black gap between neighbouring cards, as a fraction of card width. */
const ANCHOR_GAP = 0.055;
/** Height ÷ width of a 9:16 card. */
const CARD_ASPECT = 16 / 9;

/** Centre offsets (px from the beam) for anchors 0…4 at a given base
 *  card width: each step adds the two apparent half-widths (foreshortened
 *  by rotateY) plus the reference's small black gap. */
export function transformAnchorOffsets(cardW: number): number[] {
  const offsets = [0];
  for (let k = 1; k <= 4; k++) {
    const half = (i: number) =>
      (ANCHOR_SCALE[i]! * cardW * Math.cos((ANCHOR_ROTATE_Y[i]! * Math.PI) / 180)) / 2;
    offsets.push(offsets[k - 1]! + half(k - 1) + half(k) + ANCHOR_GAP * cardW);
  }
  return offsets;
}

function interp(a: number, values: number[]): number {
  const clamped = Math.max(0, Math.min(values.length - 1, a));
  const lo = Math.floor(clamped);
  const hi = Math.min(lo + 1, values.length - 1);
  return values[lo]! + (values[hi]! - values[lo]!) * (clamped - lo);
}

/** Weight of the beam's dim green zone: full inside ±1.6 steps of the
 *  beam (the centre card and its two neighbours), gone by ±2.6 steps. */
function greenWeight(signedSteps: number): number {
  const a = Math.abs(signedSteps);
  if (a <= 1.6) return 1;
  if (a >= 2.6) return 0;
  return 1 - (a - 1.6) / 1.0;
}

interface FilterParams {
  grayscale: number;
  sepia: number;
  hueRotate: number;
  saturate: number;
  brightness: number;
  contrast: number;
}

const FILTER_RAW: FilterParams = {
  grayscale: 1, sepia: 0, hueRotate: 0, saturate: 0, brightness: 1.18, contrast: 1.04,
};
const FILTER_PLAY: FilterParams = {
  grayscale: 0, sepia: 0, hueRotate: 0, saturate: 1.12, brightness: 1, contrast: 1.02,
};
const FILTER_GREEN: FilterParams = {
  grayscale: 1, sepia: 1, hueRotate: 58, saturate: 1.7, brightness: 0.56, contrast: 1.04,
};

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function filterString(base: FilterParams, w: number): string {
  const p: FilterParams = {
    grayscale: lerp(base.grayscale, FILTER_GREEN.grayscale, w),
    sepia: lerp(base.sepia, FILTER_GREEN.sepia, w),
    hueRotate: lerp(base.hueRotate, FILTER_GREEN.hueRotate, w),
    saturate: lerp(base.saturate, FILTER_GREEN.saturate, w),
    brightness: lerp(base.brightness, FILTER_GREEN.brightness, w),
    contrast: lerp(base.contrast, FILTER_GREEN.contrast, w),
  };
  return (
    `grayscale(${p.grayscale.toFixed(2)}) sepia(${p.sepia.toFixed(2)}) ` +
    `hue-rotate(${p.hueRotate.toFixed(1)}deg) saturate(${p.saturate.toFixed(2)}) ` +
    `brightness(${p.brightness.toFixed(2)}) contrast(${p.contrast.toFixed(2)})`
  );
}

/**
 * Where the beam crosses a card, as a clip percentage: the play image is
 * clipped with `inset(0 0 0 P%)`, so P is the "% of card width from the
 * left edge at which the raw screenshot becomes the finished render".
 *
 * The beam is a vertical line through the stage's horizontal centre,
 * which is also the perspective origin. The card is translated to Xoff
 * from the beam, then scaled and rotateY'd about its own centre. A local
 * point x (px from the card centre, unscaled) lands at screen offset
 * Xoff + scale·x·cos(rotateY) before perspective division — and the
 * perspective denominator never matters at the beam, because the beam is
 * exactly where the numerator is zero. So the crossing solves to
 * x = -Xoff / (scale·cos(rotateY)), exact for every card at every
 * instant: the seam is always on the beam.
 */
export function transformSplitPercent(
  x: number,
  scale: number,
  rotateYDeg: number,
  cardW: number,
): number {
  const cos = Math.cos((rotateYDeg * Math.PI) / 180);
  if (!Number.isFinite(x) || scale <= 0 || cos <= 0.01 || cardW <= 0) return 0;
  const local = -x / (scale * cos);
  const pct = 50 + (100 * local) / cardW;
  return Math.max(0, Math.min(100, pct));
}

export interface FanGeometry {
  x: number;
  scale: number;
  rotateY: number;
  depth: number;
  arcY: number;
  zIndex: number;
  filter: string;
  /** Beam crossing on the card, % of card width (see above). */
  split: number;
}

/** Position/appearance of a card at loop coordinate u for a base card
 *  width. Pure — used for the SSR frame and every animation frame. */
export function transformFanGeometry(u: number, cardW: number): FanGeometry {
  const signedSteps = u / TRANSFORM_STEP;
  const a = Math.abs(signedSteps);
  const offsets = transformAnchorOffsets(cardW);
  const anchored = Math.min(a, 4);
  const scale = interp(anchored, ANCHOR_SCALE);
  // Past the last anchor the row keeps travelling outward at the same
  // pace, which carries the wrapping card clear of the viewport edge.
  const overshoot = a > 4 ? (a - 4) * (offsets[4]! - offsets[3]!) : 0;
  const x = Math.sign(u) * (interp(anchored, offsets) + overshoot) || 0;
  // Inner edges recede: the fan opens away from the viewer, so a left
  // card turns so its inner (right) edge goes back — positive rotateY —
  // and the right side mirrors with a negative one.
  const rotateY = -Math.sign(u) * interp(anchored, ANCHOR_ROTATE_Y);
  return {
    x,
    scale,
    rotateY,
    depth: interp(anchored, ANCHOR_DEPTH),
    // Bottom-aligned: the centre card's extra room is taken above it, so
    // the whole row stands on the beam's floor and the tops form the arc.
    arcY: ((1 - scale) * cardW * CARD_ASPECT) / 2,
    zIndex: 100 - Math.round(a * 10),
    filter: filterString(u >= 0 ? FILTER_PLAY : FILTER_RAW, greenWeight(signedSteps)),
    split: transformSplitPercent(x, scale, rotateY, cardW),
  };
}

/** Wrap a loop coordinate into [-halfLoop, halfLoop). */
export function transformWrapU(u: number, halfLoop: number): number {
  const loop = halfLoop * 2;
  return ((((u + halfLoop) % loop) + loop) % loop) - halfLoop;
}

/**
 * Figures needed so the wrap always happens off-screen: the outermost
 * figure's centre must sit beyond the viewport edge plus a full card, so
 * a wrapping card is never visible. Always odd (a figure on the beam in
 * the settled frame), clamped 9…17. The centre pitch is the tightest
 * (0.72 of a card width), which is what the count is sized against.
 */
export function transformFigureCount(viewportW: number, cardW: number): number {
  if (viewportW <= 0 || cardW <= 0) return 9;
  const pitch = 0.72 * cardW;
  const perSide = Math.ceil((viewportW / 2 + cardW) / pitch);
  return Math.max(9, Math.min(17, perSide * 2 + 1));
}

/** Settled-frame loop coordinate of figure i of `count` (centre = 0). */
export function transformFigureU(i: number, count: number): number {
  return (i - (count - 1) / 2) * TRANSFORM_STEP;
}

/** Pair id per figure: the pairs cycle left→right with the beam pair
 *  (bold-01) at the centre figure. */
export function transformFigurePairIds(count: number): string[] {
  const centre = (count - 1) / 2;
  return Array.from({ length: count }, (_, i) => {
    const idx =
      (((i - centre + CENTRE_PAIR_INDEX) % TRANSFORM_PAIRS.length) +
        TRANSFORM_PAIRS.length) %
      TRANSFORM_PAIRS.length;
    return TRANSFORM_PAIRS[idx]!.id;
  });
}

/* Dust motes around the beam: seeded so the reduced-motion frame is
   stable, tiny and faint, drifting slowly upward with a sway. */
interface DustParticle {
  baseX: number;
  y: number;
  r: number;
  vy: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  alpha: number;
}

function mulberry32(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

export default function LandingTransform() {
  const bandRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cardRefs = useRef<Array<HTMLElement | null>>([]);
  const phaseRef = useRef(0);
  const visibleRef = useRef(false);
  const [count, setCount] = useState(9);

  // Figure count follows the viewport so the wrap stays off-screen.
  useIsomorphicLayoutEffect(() => {
    const measure = () => {
      const cardW = cardRefs.current[0]?.offsetWidth || SSR_CARD_W;
      const vw = bandRef.current?.clientWidth || window.innerWidth;
      const next = transformFigureCount(vw, cardW);
      setCount((prev) => (prev === next ? prev : next));
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  useIsomorphicLayoutEffect(() => {
    const cards = cardRefs.current;
    if (cards.length === 0) return;
    const pairIds = transformFigurePairIds(count);
    const halfLoop = (count * TRANSFORM_STEP) / 2;
    let cardW = cards[0]?.offsetWidth || SSR_CARD_W;

    const apply = (u: number, index: number) => {
      const el = cards[index];
      if (!el) return;
      const g = transformFanGeometry(u, cardW);
      el.style.transform =
        `translate(calc(-50% + ${g.x.toFixed(1)}px), -50%) ` +
        `translateY(${g.arcY.toFixed(1)}px) translateZ(${g.depth.toFixed(1)}px) ` +
        `rotateY(${g.rotateY.toFixed(1)}deg) scale(${g.scale.toFixed(3)})`;
      el.style.zIndex = String(g.zIndex);
      el.style.filter = g.filter;
      const playImg = el.querySelector<HTMLImageElement>(".t-img--play");
      if (playImg) {
        playImg.style.clipPath = `inset(0 0 0 ${g.split.toFixed(2)}%)`;
      }
      const pairId = pairIds[index];
      const pair = pairId ? PAIR_BY_ID.get(pairId) : undefined;
      if (pair) {
        const rawImg = el.querySelector<HTMLImageElement>(".t-img--raw");
        const playAlt = g.split < 98 ? pair.playAlt : "";
        const rawAlt = g.split > 2 ? pair.rawAlt : "";
        if (rawImg && rawImg.alt !== rawAlt) rawImg.alt = rawAlt;
        if (playImg && playImg.alt !== playAlt) playImg.alt = playAlt;
      }
    };
    const applyAll = (p: number) => {
      for (let i = 0; i < cards.length; i++) {
        apply(transformWrapU(transformFigureU(i, count) + p, halfLoop), i);
      }
    };

    applyAll(phaseRef.current);

    // --- dust canvas ---------------------------------------------------
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    const ctx = canvas?.getContext("2d") ?? null;
    let particles: DustParticle[] = [];
    let cw = 0;
    let ch = 0;

    const seedDust = (fresh: boolean) => {
      if (!ctx || !canvas || !stage) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cw = stage.clientWidth;
      ch = stage.clientHeight;
      canvas.width = Math.max(1, Math.round(cw * dpr));
      canvas.height = Math.max(1, Math.round(ch * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const rand = mulberry32(11);
      const n = cw < 700 ? 24 : 50;
      const bandHalf = Math.min(cw * 0.22, Math.max(120, cardW * 0.9));
      particles = Array.from({ length: n }, () => ({
        baseX: cw / 2 + (rand() - 0.5) * 2 * bandHalf,
        y: fresh ? ch + rand() * 20 : rand() * ch,
        r: 0.6 + rand() * 1.0,
        vy: 3 + rand() * 7,
        swayAmp: 4 + rand() * 10,
        swayFreq: 0.25 + rand() * 0.5,
        phase: rand() * Math.PI * 2,
        alpha: 0.05 + rand() * 0.23,
      }));
    };

    const drawDust = (now: number, dt: number, advance: boolean) => {
      if (!ctx || !canvas || particles.length === 0) return;
      const dark = document.documentElement.getAttribute("data-theme") === "dark";
      const rgb = dark ? "185,235,110" : "105,145,35";
      ctx.clearRect(0, 0, cw, ch);
      ctx.globalCompositeOperation = dark ? "lighter" : "source-over";
      const bandHalf = Math.min(cw * 0.22, Math.max(120, cardW * 0.9));
      for (const p of particles) {
        if (advance) {
          p.y -= p.vy * dt;
          // Gentle outward pull away from the core.
          const fromCentre = p.baseX - cw / 2;
          if (Math.abs(fromCentre) < bandHalf) {
            p.baseX += Math.sign(fromCentre || 1) * dt * 3;
          }
          if (p.y < -4) {
            p.y = ch + 4;
            p.baseX = cw / 2 + (Math.random() - 0.5) * 2 * bandHalf;
          }
        }
        const x = p.baseX + Math.sin(now * p.swayFreq + p.phase) * p.swayAmp;
        const twinkle = 0.6 + 0.4 * Math.sin(now * (p.swayFreq * 1.7) + p.phase * 2);
        ctx.fillStyle = `rgba(${rgb},${(p.alpha * twinkle).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = "source-over";
    };

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    seedDust(false);

    const onResize = () => {
      cardW = cards[0]?.offsetWidth || cardW;
      applyAll(phaseRef.current);
      seedDust(false);
      drawDust(performance.now() / 1000, 0.016, true);
    };

    if (reduced) {
      drawDust(0, 0, false);
      window.addEventListener("resize", onResize);
      return () => window.removeEventListener("resize", onResize);
    }
    window.addEventListener("resize", onResize);

    const band = bandRef.current;
    const observer = band
      ? new IntersectionObserver(
          ([entry]) => {
            visibleRef.current = entry?.isIntersecting ?? false;
          },
          { threshold: 0.05 },
        )
      : null;
    if (band && observer) observer.observe(band);

    let raf = 0;
    let last = performance.now();
    const tick = (nowMs: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(nowMs - last, 100) / 1000;
      last = nowMs;
      if (!visibleRef.current || document.hidden) return;
      phaseRef.current += dt * DRIFT_SPEED;
      applyAll(phaseRef.current);
      drawDust(nowMs / 1000, dt, true);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      observer?.disconnect();
    };
  }, [count]);

  const pairIds = transformFigurePairIds(count);

  return (
    <section
      ref={bandRef}
      className="transform-band"
      id="raw-to-play"
      aria-labelledby="transform-heading"
    >
      <div className="transform-head">
        <h2 className="transform-title" id="transform-heading" data-reveal>
          <span>From raw screenshots</span>
          <span>to Play Store ready.</span>
        </h2>
        <p className="transform-sub" data-reveal>
          Drop in the screen you already took on your phone — Shotneo adds the headline,
          backdrop and frame.
        </p>
        <Link to="/build" className="transform-cta" data-reveal>
          Make Play screenshots
          <ArrowRight size={15} strokeWidth={2.2} aria-hidden="true" />
        </Link>
      </div>

      <div className="transform-stage" ref={stageRef}>
        <div className="transform-halo" aria-hidden="true" />
        <div
          className="transform-fan"
          role="list"
          aria-label="Raw phone screenshots becoming finished Google Play screenshots"
        >
          {pairIds.map((pairId, i) => {
            const pair = PAIR_BY_ID.get(pairId) as TransformPair;
            const g = transformFanGeometry(transformFigureU(i, count), SSR_CARD_W);
            return (
              <figure
                key={i}
                role="listitem"
                aria-hidden={i === 0 ? true : undefined}
                className="t-card"
                style={{
                  transform:
                    `translate(calc(-50% + ${g.x.toFixed(1)}px), -50%) ` +
                    `translateY(${g.arcY.toFixed(1)}px) translateZ(${g.depth.toFixed(1)}px) ` +
                    `rotateY(${g.rotateY.toFixed(1)}deg) scale(${g.scale.toFixed(3)})`,
                  zIndex: g.zIndex,
                  filter: g.filter,
                }}
                ref={(el) => { cardRefs.current[i] = el; }}
              >
                <img
                  className="t-img t-img--raw"
                  src={pair.rawSrc}
                  width={540}
                  height={1170}
                  alt={g.split > 2 ? pair.rawAlt : ""}
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                />
                <img
                  className="t-img t-img--play"
                  src={pair.playSrc}
                  width={540}
                  height={960}
                  alt={g.split < 98 ? pair.playAlt : ""}
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                  style={{ clipPath: `inset(0 0 0 ${g.split.toFixed(2)}%)` }}
                />
              </figure>
            );
          })}
        </div>

        <div className="transform-fx" aria-hidden="true">
          <canvas className="transform-dust" ref={canvasRef} />
          <div className="transform-light" />
          <div className="transform-streak" />
          <div className="transform-floor" />
          <div className="transform-ribs" />
          <div className="transform-beam" />
        </div>
      </div>
    </section>
  );
}
