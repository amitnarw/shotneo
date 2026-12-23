/**
 * Raw → Play conveyor band — between the icon rail and the templates
 * showcase.
 *
 * A full-bleed circular fan of true 9:16 cards drifts past a centre beam:
 * cards stand on the inside of a cylinder facing its axis, so the centre is
 * farthest away and the outer cards come closer, grow and turn inward. Cards
 * to the left show the raw phone capture, cards to the right the finished Play
 * render, and the card crossing the beam is split live between the two.
 *
 * The cards are rendered as rounded, lit Three.js slabs (lazily imported when
 * the section nears the viewport). The SSR/no-WebGL frame is a static DOM row
 * with the same full-bleed geometry and natural image heights. The beam,
 * wash, dust, headline, doodles and CTA stay normal DOM.
 */

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router";
import { StickerGlyph, StickerTile } from "./Sticker";
import {
  TRANSFORM_CENTRE_PAIR_INDEX,
  TRANSFORM_FALLBACK_FIGURES,
  TRANSFORM_PAIRS,
  transformFigurePairIds,
  type TransformPair,
} from "./transformLayout";

export {
  TRANSFORM_PAIRS,
  TRANSFORM_STEP,
  TRANSFORM_CARD_GAP,
  TRANSFORM_CENTRE_PAIR_INDEX,
  TRANSFORM_FALLBACK_FIGURES,
  TRANSFORM_ASPECT,
  TRANSFORM_CAMERA,
  TRANSFORM_FIGURES,
  TRANSFORM_FRONT_Z,
  TRANSFORM_PITCH,
  TRANSFORM_RADIUS,
  TRANSFORM_RETREAT,
  transformCardPose,
  transformCardScale,
  transformFigurePairIds,
  transformGreenWeight,
  transformProjectedX,
  transformSplitFraction,
  transformSplitPercent,
  transformWrapU,
} from "./transformLayout";
export type { TransformPair } from "./transformLayout";

const PAIR_BY_ID = new Map(TRANSFORM_PAIRS.map((p) => [p.id, p]));

/* ---- handwritten reference decorations (inline SVG + Caveat) ---------- */

function TicksDoodle({ className = "" }: { className?: string }) {
  return (
    <svg
      className={`t-doodle-svg ${className}`.trim()}
      viewBox="0 0 58 46"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M5 27C13 20 21 14 31 9" />
      <path d="M16 36C23 26 30 17 39 9" />
      <path d="M31 40C35 31 40 23 47 15" />
    </svg>
  );
}

function ElevateDoodle({ className = "" }: { className?: string }) {
  return (
    <div className={`t-doodle t-doodle--elevate ${className}`.trim()} aria-hidden="true">
      <span className="t-doodle-copy">
        Elevate
        <br />
        your brand
      </span>
      <svg
        className="t-doodle-arrow"
        viewBox="0 0 92 74"
        fill="none"
        focusable="false"
      >
        <path d="M5 8C22 27 46 38 66 47C74 51 77 60 73 70" />
        <path d="M60 60L73 71L85 59" />
      </svg>
    </div>
  );
}

function ItsFreeDoodle({ className = "" }: { className?: string }) {
  return (
    <div className={`t-doodle t-doodle--free ${className}`.trim()} aria-hidden="true">
      <svg
        className="t-doodle-arrow"
        viewBox="0 0 90 40"
        fill="none"
        focusable="false"
      >
        <path d="M5 6C23 25 53 31 79 23" />
        <path d="M67 14L81 22L70 35" />
      </svg>
      <span className="t-doodle-copy t-doodle-copy--free">It's free</span>
    </div>
  );
}

/* ---- dust motes around the beam --------------------------------------- */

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
  const probeRef = useRef<HTMLSpanElement | null>(null);
  const sceneCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const dustCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [sceneReady, setSceneReady] = useState(false);
  const [sceneFailed, setSceneFailed] = useState(false);

  // Mount the Three.js scene lazily once the section is within reach.
  useIsomorphicLayoutEffect(() => {
    const band = bandRef.current;
    const stage = stageRef.current;
    const canvas = sceneCanvasRef.current;
    const probe = probeRef.current;
    if (!band || !stage || !canvas || !probe) return;

    let cancelled = false;
    let started = false;
    let dispose: (() => void) | undefined;

    const start = () => {
      if (started || cancelled) return;
      started = true;
      observer.disconnect();
      import("./landingTransformScene")
        .then(({ mountTransformScene }) =>
          mountTransformScene({
            stage,
            canvas,
            pairs: TRANSFORM_PAIRS,
            centrePairIndex: TRANSFORM_CENTRE_PAIR_INDEX,
            onReady: () => {
              if (!cancelled) setSceneReady(true);
            },
          }),
        )
        .then((cleanup) => {
          if (cancelled) cleanup();
          else dispose = cleanup;
        })
        .catch(() => {
          if (!cancelled) setSceneFailed(true);
        });
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) start();
      },
      { rootMargin: "500px 0px" },
    );
    observer.observe(band);

    return () => {
      cancelled = true;
      observer.disconnect();
      dispose?.();
    };
  }, []);

  // Dust motes above the cards (DOM canvas, theme-aware, static if reduced).
  useIsomorphicLayoutEffect(() => {
    const canvas = dustCanvasRef.current;
    const stage = stageRef.current;
    const probe = probeRef.current;
    const band = bandRef.current;
    if (!canvas || !stage || !probe || !band) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let particles: DustParticle[] = [];
    let cw = 0;
    let ch = 0;
    let raf = 0;
    let visible = false;
    let disposed = false;

    let dustRgb = "94,122,28";
    let dustComposite: GlobalCompositeOperation = "source-over";
    let dustAlpha = 0.55;
    const resolveDust = () => {
      try {
        const styles = window.getComputedStyle(canvas);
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
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cw = stage.clientWidth;
      ch = stage.clientHeight;
      canvas.width = Math.max(1, Math.round(cw * dpr));
      canvas.height = Math.max(1, Math.round(ch * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const cardW = probe.getBoundingClientRect().width || 180;
      const rand = mulberry32(11);
      const n = cw < 700 ? 22 : 48;
      const bandHalf = Math.min(cw * 0.46, cardW * 3.7);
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
      if (particles.length === 0) return;
      const cardW = probe.getBoundingClientRect().width || 180;
      const bandHalf = Math.min(cw * 0.46, cardW * 3.7);
      ctx.clearRect(0, 0, cw, ch);
      ctx.globalCompositeOperation = dustComposite;
      for (const p of particles) {
        if (advance) {
          p.y -= p.vy * dt;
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
    drawDust(0, 0, false);

    const themeWatch = new MutationObserver(() => {
      resolveDust();
      drawDust(0, 0, false);
    });
    themeWatch.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    const resizeObserver = new ResizeObserver(() => {
      if (disposed) return;
      seedDust(false);
      drawDust(0, 0, false);
    });
    resizeObserver.observe(stage);

    if (reduced) {
      return () => {
        disposed = true;
        resizeObserver.disconnect();
        themeWatch.disconnect();
      };
    }

    const intersection = new IntersectionObserver(
      ([entry]) => {
        visible = entry?.isIntersecting ?? false;
      },
      { threshold: 0.02 },
    );
    intersection.observe(stage);

    let last = performance.now();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(now - last, 80) / 1000;
      last = now;
      if (!visible || document.hidden) return;
      drawDust(now / 1000, dt, true);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      intersection.disconnect();
      themeWatch.disconnect();
    };
  }, []);

  const fallbackIds = transformFigurePairIds(TRANSFORM_FALLBACK_FIGURES);
  const fallbackCentre = Math.floor(TRANSFORM_FALLBACK_FIGURES / 2);

  return (
    <section
      ref={bandRef}
      id="raw-to-play"
      aria-labelledby="transform-heading"
      className="transform-band relative isolate overflow-clip pt-[clamp(30px,5vh,58px)] pb-[clamp(34px,6vh,66px)]"
    >
      <div className="landing-shell relative z-30 text-center">
        <h2
          className="m-0 font-display text-[min(5.6vw,6.6vh)] font-bold leading-[1.05] tracking-tight text-(--tf-fg) text-balance max-[760px]:text-[min(7.6vw,5.8vh)] max-[760px]:leading-[1.08]"
          id="transform-heading"
          data-reveal
        >
          <span className="block">From raw screenshots</span>
          <span className="block">
            to{" "}
            <em className="font-hero-editorial font-medium italic tracking-[-0.012em]">
              Play Store
            </em>{" "}
            ready.
            <StickerTile
              tone="yellow"
              size={38}
              tilt={5}
              className="ml-3 hidden align-middle min-[761px]:inline-flex"
              aria-hidden="true"
            >
              <StickerGlyph name="poster" />
            </StickerTile>
          </span>
        </h2>
        <div className="relative" data-reveal>
          <p className="mx-auto mt-[1.4vh] max-w-[min(540px,60vw)] text-[min(1.25vw,1.75vh)] leading-normal text-(--tf-muted) max-[760px]:mt-[1.5vh] max-[760px]:max-w-[88%] max-[760px]:text-[max(13px,min(3.5vw,1.7vh))]">
            Drop in the screen you already took on your phone — Shotneo adds the headline,
            backdrop and frame.
          </p>
          <TicksDoodle className="t-doodle-ticks" />
        </div>
      </div>

      <div
        ref={stageRef}
        className="t-stage relative z-10"
        data-scene={sceneReady ? "ready" : sceneFailed ? "fallback" : "pending"}
      >
        <div className="t-stage-halo pointer-events-none" aria-hidden="true" />

        <ElevateDoodle className="t-elevate-slot" />

        <p className="sr-only">
          A moving row of raw phone screenshots. As each card crosses the centre beam it
          turns into a finished Google Play screenshot; cards on the left are raw captures
          and cards on the right are Play Store renders.
        </p>

        {/* Transparent Three.js canvas: real rounded, lit cards. */}
        <canvas
          ref={sceneCanvasRef}
          className="t-scene-canvas pointer-events-none absolute inset-0 z-[1] block h-full w-full"
          aria-hidden="true"
        />

        {/* SSR / no-WebGL / pre-hydration strip. Natural image height, no crop. */}
        <div
          className="t-fallback absolute inset-0 z-[1] flex items-center justify-center overflow-hidden"
          role="list"
          aria-label="Raw phone screenshots becoming finished Google Play screenshots"
          aria-hidden={sceneReady || undefined}
        >
          {fallbackIds.map((pairId, i) => {
            const pair = PAIR_BY_ID.get(pairId) as TransformPair;
            const clip =
              i < fallbackCentre
                ? "inset(0 0 0 100%)"
                : i > fallbackCentre
                  ? "inset(0 0 0 0%)"
                  : "inset(0 0 0 50%)";
            const rawVisible = i <= fallbackCentre;
            const playVisible = i >= fallbackCentre;
            return (
              <figure
                key={`${pairId}-${i}`}
                role="listitem"
                aria-hidden={i < fallbackCentre - 2 || i > fallbackCentre + 2 || undefined}
                className="t-fallback-card"
                data-side={i < fallbackCentre ? "raw" : i > fallbackCentre ? "play" : "split"}
              >
                <img
                  className="t-fallback-img t-fallback-img--raw"
                  src={pair.rawSrc}
                  width={540}
                  height={960}
                  alt={rawVisible ? pair.rawAlt : ""}
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                />
                <img
                  className="t-fallback-img t-fallback-img--play"
                  src={pair.playSrc}
                  width={540}
                  height={960}
                  alt={playVisible ? pair.playAlt : ""}
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                  style={{ clipPath: clip }}
                />
              </figure>
            );
          })}
        </div>

        {/* Invisible probe: carries the responsive --t-card-w token for JS. */}
        <span ref={probeRef} className="t-card-probe" aria-hidden="true" />

        {/* Beam, wash and dust sit above the cards. */}
        <div
          className="pointer-events-none absolute inset-0 z-[2]"
          aria-hidden="true"
        >
          <canvas
            ref={dustCanvasRef}
            className="absolute inset-0 block h-full w-full"
          />
          <div className="t-stage-wash" />
          <div className="t-stage-beam" />
        </div>
      </div>

      {/* CTA sits below the image strip, as in the reference. */}
      <div className="landing-shell relative z-30 flex justify-center">
        <div className="t-cta-wrap relative inline-flex" data-reveal>
          <ItsFreeDoodle className="t-free-slot" />
          <Link
            to="/build"
            className="sticker-btn sticker-btn-sm"
            data-tone="yellow"
          >
            Make Play screenshots
            <span className="sticker-btn-arrow" aria-hidden="true">
              <ArrowUpRight strokeWidth={2.6} />
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}
