/**
 * Raw → Play Store conveyor band — between the icon rail and the templates
 * showcase, matched to the owner-supplied reference: a full-bleed field in
 * both themes, huge light-weight two-line headline, narrow sub, outlined
 * pill, and a curved fan of portrait cards standing on one baseline around
 * a fixed x-ray beam. The fan strip is centred and capped to the shared
 * 1030px landing column on wide desktops; its outer cards fade into the
 * field at both ends (the .t-fan-strip mask) instead of cropping at the
 * screen edges.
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
 * off-screen (the count is sized to the viewport) and turn their backs
 * inside the faded strip ends, so the loop is infinite with no pop.
 * Dust motes drift around the beam. Both themes
 * share the composition; only the --tf-* field/light tokens change
 * (styles.css, keyed on data-theme; the dust canvas re-reads its tokens
 * when the theme flips). Static
 * under reduced motion or without JS (SSR renders the settled frame).
 */

import { useEffect, useLayoutEffect, useRef } from "react";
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
 * Fan geometry: a true curved wall, fitted to the owner's reference.
 *
 * Every card is a flat panel standing on the inside of a vertical
 * cylinder and facing its axis; the camera sits in front of the wall,
 * close enough that the wall's sides swing toward it. That one model
 * produces everything the reference shows at once: the centre card is
 * the smallest, each card is a trapezoid whose outer edge is taller than
 * its inner edge, the gaps stay tight, and a card swells smoothly and
 * ever faster as it travels outward. Nothing is interpolated between
 * anchors: position, turn and size all fall out of one rotation.
 *
 * The constants were least-squares fitted to the reference's measured
 * card edges (x and edge height of seven cards), in units of the centre
 * card's width: camera distance 5.132, radius 1.963, 30.8° per card, card
 * aspect 0.73 (every edge within ~8px of the reference). The CSS
 * perspective on .transform-fan must stay at the same 5.132 widths.
 *
 * Loop coordinate u is measured in steps (one step = TRANSFORM_STEP loop
 * units, one neighbour card).
 */
export const TRANSFORM_STEP = 1.075;
/** Loop units per second: one neighbour step every ~4.6 s. */
const DRIFT_SPEED = TRANSFORM_STEP / 4.6;
/** Camera distance (CSS perspective), in centre-card widths. */
export const TRANSFORM_CAMERA = 5.132;
/** Cylinder radius, in centre-card widths. */
export const TRANSFORM_RADIUS = 1.963;
/** Angle between neighbouring cards on the cylinder, radians. */
export const TRANSFORM_PITCH = 0.5374;
/** Figures on the wall. 9 × 30.8° puts the wrap at ±138.6°: by then a
 *  card is beyond the frame edge (the fan is clipped to 7.63 widths, the
 *  reference's frame) and, past 128°, faces away from the camera
 *  (backface hidden), so the wrap is never seen. */
export const TRANSFORM_FIGURES = 9;

/** Weight of the beam's olive wash: the card on the beam is fully
 *  washed, easing off (smoothstep) as it moves a step away. */
function greenWeight(signedSteps: number): number {
  const a = Math.abs(signedSteps);
  if (a <= 0.45) return 1;
  if (a >= 1.2) return 0;
  const t = (a - 0.45) / 0.75;
  return 1 - t * t * (3 - 2 * t);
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
  grayscale: 1, sepia: 0, hueRotate: 0, saturate: 0, brightness: 1.06, contrast: 1.05,
};
const FILTER_PLAY: FilterParams = {
  grayscale: 0, sepia: 0, hueRotate: 0, saturate: 1.05, brightness: 1, contrast: 1.02,
};
const FILTER_GREEN: FilterParams = {
  grayscale: 1, sepia: 1, hueRotate: 50, saturate: 1.6, brightness: 0.62, contrast: 1.05,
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
 * The beam is a vertical line through the fan's horizontal centre, which
 * is also the perspective origin. A local point x (from the card centre,
 * unscaled) lands at world offset Xoff + scale·x·cos(rotateY) — and the
 * perspective division never matters at the beam, because the beam is
 * exactly where that numerator is zero. So the crossing solves to
 * x = -Xoff / (scale·cos(rotateY)), exact at every instant. Cards turned
 * past 90° are wholly on their own side.
 */
export function transformSplitPercent(
  x: number,
  scale: number,
  rotateYDeg: number,
  cardW: number,
): number {
  const cos = Math.cos((rotateYDeg * Math.PI) / 180);
  if (!Number.isFinite(x) || scale <= 0 || cardW <= 0) return 0;
  if (cos <= 0.01) return x < 0 ? 100 : 0;
  const local = -x / (scale * cos);
  const pct = 50 + (100 * local) / cardW;
  return Math.max(0, Math.min(100, pct));
}

export interface FanGeometry {
  /** Card centre offset from the beam, in centre-card widths. */
  x: number;
  /** Card centre toward the camera, in centre-card widths (0 on the beam). */
  z: number;
  /** Turn so the card faces the cylinder axis (left cards positive). */
  rotateY: number;
  zIndex: number;
  filter: string;
  /** Beam crossing on the card, % of card width (see above). */
  split: number;
}

/** Position/appearance of a card at loop coordinate u. Pure — used for
 *  the SSR frame and every animation frame. */
export function transformFanGeometry(u: number): FanGeometry {
  const signedSteps = u / TRANSFORM_STEP;
  const theta = signedSteps * TRANSFORM_PITCH;
  const x = TRANSFORM_RADIUS * Math.sin(theta);
  const z = TRANSFORM_RADIUS * (1 - Math.cos(theta));
  const rotateY = (-theta * 180) / Math.PI || 0;
  return {
    x,
    z,
    rotateY,
    zIndex: 100 + Math.round(z * 20),
    filter: filterString(u >= 0 ? FILTER_PLAY : FILTER_RAW, greenWeight(signedSteps)),
    split: transformSplitPercent(x, 1, rotateY, 1),
  };
}

/** CSS transform for a card: lengths are in --t-card-w, so the SSR frame
 *  needs no measurement and the wall scales with the card at any width. */
export function transformCardTransform(g: FanGeometry): string {
  return (
    `translate(-50%, -50%) ` +
    `translate3d(calc(var(--t-card-w) * ${g.x.toFixed(4)}), 0px, ` +
    `calc(var(--t-card-w) * ${g.z.toFixed(4)})) ` +
    `rotateY(${g.rotateY.toFixed(2)}deg)`
  );
}

/** Wrap a loop coordinate into [-halfLoop, halfLoop). */
export function transformWrapU(u: number, halfLoop: number): number {
  const loop = halfLoop * 2;
  return ((((u + halfLoop) % loop) + loop) % loop) - halfLoop;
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
  const count = TRANSFORM_FIGURES;

  useIsomorphicLayoutEffect(() => {
    const cards = cardRefs.current;
    if (cards.length === 0) return;
    const pairIds = transformFigurePairIds(count);
    const halfLoop = (count * TRANSFORM_STEP) / 2;
    let cardW = cards[0]?.offsetWidth || 170;

    const apply = (u: number, index: number) => {
      const el = cards[index];
      if (!el) return;
      const g = transformFanGeometry(u);
      el.style.transform = transformCardTransform(g);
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

    // Dust colours are theme tokens (--tf-dust-* on .transform-band in
    // styles.css): light mode draws olive specks source-over on cream,
    // dark mode keeps the pale-lime additive specks. Cached so the rAF
    // loop never reads computed styles; re-resolved on a theme flip.
    let dustRgb = "94,122,28";
    let dustComposite: GlobalCompositeOperation = "source-over";
    let dustAlpha = 0.55;
    const resolveDust = () => {
      const target = canvas ?? bandRef.current;
      if (!target) return;
      try {
        const styles = window.getComputedStyle(target);
        const rgb = styles.getPropertyValue("--tf-dust-rgb").trim();
        if (rgb) dustRgb = rgb.replace(/\s+/g, "");
        const composite = styles.getPropertyValue("--tf-dust-composite").trim();
        if (
          composite === "lighter" ||
          composite === "source-over" ||
          composite === "multiply"
        ) {
          dustComposite = composite;
        }
        const alpha = Number.parseFloat(styles.getPropertyValue("--tf-dust-alpha"));
        if (Number.isFinite(alpha) && alpha > 0) dustAlpha = Math.min(alpha, 1);
      } catch {
        /* keep the cached colours */
      }
    };

    const seedDust = (fresh: boolean) => {
      if (!ctx || !canvas || !stage) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cw = stage.clientWidth;
      ch = stage.clientHeight;
      canvas.width = Math.max(1, Math.round(cw * dpr));
      canvas.height = Math.max(1, Math.round(ch * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const rand = mulberry32(11);
      const n = cw < 700 ? 26 : 56;
      const bandHalf = Math.min(cw * 0.5, cardW * 3.2);
      particles = Array.from({ length: n }, () => ({
        baseX: cw / 2 + (rand() - 0.5) * 2 * bandHalf,
        y: fresh ? ch + rand() * 20 : rand() * ch,
        r: 0.45 + rand() * 0.8,
        vy: 3 + rand() * 7,
        swayAmp: 4 + rand() * 10,
        swayFreq: 0.25 + rand() * 0.5,
        phase: rand() * Math.PI * 2,
        alpha: 0.12 + rand() * 0.4,
      }));
    };

    const drawDust = (now: number, dt: number, advance: boolean) => {
      if (!ctx || !canvas || particles.length === 0) return;
      ctx.clearRect(0, 0, cw, ch);
      ctx.globalCompositeOperation = dustComposite;
      const bandHalf = Math.min(cw * 0.5, cardW * 3.2);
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
        ctx.fillStyle = `rgba(${dustRgb},${(p.alpha * twinkle * dustAlpha).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = "source-over";
    };

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    resolveDust();
    seedDust(false);

    // Re-read the dust tokens when the page theme flips (data-theme on
    // <html>) and repaint in place: no particle advance, no phase jump.
    // Under reduced motion now=0 keeps the single static frame identical.
    const themeWatch = new MutationObserver(() => {
      resolveDust();
      drawDust(reduced ? 0 : performance.now() / 1000, 0, false);
    });
    themeWatch.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    const onResize = () => {
      cardW = cards[0]?.offsetWidth || cardW;
      applyAll(phaseRef.current);
      resolveDust();
      seedDust(false);
      drawDust(performance.now() / 1000, 0.016, true);
    };

    if (reduced) {
      drawDust(0, 0, false);
      window.addEventListener("resize", onResize);
      return () => {
        window.removeEventListener("resize", onResize);
        themeWatch.disconnect();
      };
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
      themeWatch.disconnect();
    };
  }, [count]);

  const pairIds = transformFigurePairIds(count);

  return (
    <section
      ref={bandRef}
      id="raw-to-play"
      aria-labelledby="transform-heading"
      className="transform-band relative pt-[2.8vh] pb-[3vh] overflow-clip max-[760px]:pb-[2.6vh]"
    >
      <div className="landing-shell relative z-3 text-center">
        <h2
          className="m-0 text-[min(5.6vw,_6.6vh)] font-light leading-[1.05] tracking-[-0.025em] text-[var(--tf-fg)] text-balance max-[760px]:text-[min(7.6vw,_5.8vh)] max-[760px]:leading-[1.08]"
          id="transform-heading"
          data-reveal
        >
          <span className="block">From raw screenshots</span>
          <span className="block">to Play Store ready.</span>
        </h2>
        <p
          className="mx-auto mt-[1.4vh] max-w-[min(540px,_60vw)] text-[min(1.25vw,_1.75vh)] leading-[1.5] text-[var(--tf-muted)] max-[760px]:mt-[1.5vh] max-[760px]:max-w-[88%] max-[760px]:text-[max(13px,_min(3.5vw,_1.7vh))]"
          data-reveal
        >
          Drop in the screen you already took on your phone — Shotneo adds the headline,
          backdrop and frame.
        </p>
        <Link
          to="/build"
          className={[
            "inline-flex items-center gap-2 min-h-[min(52px,_5.6vh)] mt-[2.2vh] px-[min(30px,_2.2vw)] rounded-full",
            "bg-[var(--tf-cta-bg)] border border-[var(--tf-cta-line)]",
            "box-shadow-[var(--tf-cta-glow),var(--tf-cta-shadow)]",
            "text-[var(--tf-cta-fg)] text-[min(14px,_1.8vh)] font-medium no-underline",
            "transition-[transform_0.25s_ease,border-color_0.25s_ease]",
            "hover:-translate-y-[1px] hover:border-[var(--tf-cta-line-hover)]",
            "focus-visible:outline-[2px_solid_var(--tf-beam-mid)] focus-visible:outline-offset-[3px]",
            "motion-reduce:transition-none",
            "max-[760px]:min-h-[46px] max-[760px]:px-[24px] max-[760px]:text-[14px]",
          ].join(' ')}
          data-reveal
        >
          Make Play screenshots
          <ArrowRight size={15} strokeWidth={2.2} aria-hidden="true" />
        </Link>
      </div>

      <div
        ref={stageRef}
        className="relative max-[760px]:mt-0"
        style={{
          height: `calc(var(--t-card-w) * 2.85)`,
          marginTop: `calc(var(--t-card-w) * -0.23)`,
        }}
      >
        <div
          className="absolute left-[50%] top-[50%] z-0 pointer-events-none"
          style={{
            width: `calc(var(--t-card-w) * 5.53)`,
            height: `calc(var(--t-card-w) * 4.24)`,
            transform: 'translate(-50%, -50%)',
            background: 'var(--tf-halo)',
          }}
          aria-hidden="true"
        />
        {/* Masked wrapper (.t-fan-strip in styles.css): dissolves both
            ends of the fan into the field in either theme, so the cards
            fade out instead of clipping at the strip edge. The mask sits
            on this wrapper so it never interferes with the 3D perspective
            on the inner container. */}
        <div
          className="t-fan-strip absolute top-0 bottom-0 left-[50%] z-1"
          style={{
            width: 'min(100%, calc(var(--t-card-w) * 7.63))',
            transform: 'translateX(-50%)',
          }}
        >
          <div
            className="relative w-full h-full overflow-hidden"
            role="list"
            aria-label="Raw phone screenshots becoming finished Google Play screenshots"
            style={{
              perspective: `calc(var(--t-card-w) * 5.132)`,
              perspectiveOrigin: '50% 50%',
            }}
          >
          {pairIds.map((pairId, i) => {
            const pair = PAIR_BY_ID.get(pairId) as TransformPair;
            const g = transformFanGeometry(transformFigureU(i, count));
            return (
              <figure
                key={i}
                role="listitem"
                aria-hidden={i === 0 ? true : undefined}
                className="t-card absolute left-[50%] top-[50%] overflow-hidden will-change-[transform,filter] backface-hidden"
                style={{
                  width: `var(--t-card-w)`,
                  aspectRatio: `var(--t-card-ar)`,
                  margin: 0,
                  borderRadius: `calc(var(--t-card-w) * 0.06)`,
                  background: 'var(--tf-card-bg)',
                  transform: transformCardTransform(g),
                  zIndex: g.zIndex,
                  filter: g.filter,
                }}
                ref={(el) => { cardRefs.current[i] = el; }}
              >
                <img
                  className="t-img t-img--raw absolute inset-0 w-full h-full object-cover object-[50%_0] select-none"
                  src={pair.rawSrc}
                  width={540}
                  height={1170}
                  alt={g.split > 2 ? pair.rawAlt : ""}
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                />
                {/* Fine halftone grid over the raw capture, like the
                    reference's monochrome cards; the play image above
                    covers it right of the beam. */}
                <span className="absolute inset-0 pointer-events-none" aria-hidden="true" />
                <img
                  className="t-img t-img--play absolute inset-0 w-full h-full object-cover object-center select-none"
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
        </div>

        <div className="absolute inset-0 z-2 pointer-events-none" aria-hidden="true">
          <canvas className="absolute inset-0 w-full h-full" ref={canvasRef} />
          <div
            className="absolute left-[50%] top-[50%] [mix-blend-mode:var(--tf-wash-blend)]"
            style={{
              width: `calc(var(--t-card-w) * 4.05)`,
              height: `calc(var(--t-card-w) * 2.77)`,
              transform: 'translate(-50%, -50%)',
              background: 'var(--tf-wash)',
            }}
          />
          <div
            className="absolute left-[50%] top-[50%] rounded-full"
            style={{
              width: 'max(2px, calc(var(--t-card-w) * 0.022))',
              height: `calc(var(--t-card-w) / var(--t-card-ar))`,
              transform: 'translate(-50%, -50%)',
              background: 'var(--tf-beam-bg)',
              filter: 'var(--tf-beam-glow)',
            }}
          />
        </div>
      </div>
    </section>
  );
}
