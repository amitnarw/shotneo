/**
 * Shared shotneo wordmark for every header (landing nav, studio masthead,
 * secondary pages). The accessible text is a single sr-only "shotneo." so
 * screen readers announce one word; the visual mark is an aria-hidden SVG
 * whose letter shapes are the Archivo ExtraBold outlines (brandLogoPaths.ts)
 * at the exact em metrics of the original text, so the resting look and
 * header layout are unchanged.
 *
 * The wordmark is a cast of characters (see brandLogoMotion.ts):
 *  - the two "o"s are eyes: eyeballs in currentColor with pupils in the
 *    hero background colour (so they invert with the theme) that open, blink
 *    and look at whatever the accent dot is doing (and follow the cursor on
 *    hover — the pupils sit in a separate .brand-logo-look group so the
 *    hover offset composes with the loop's own pupil moves);
 *  - the accent dot is the hero ball: it squashes, stretches, bounces across
 *    the letter tops and spins home;
 *  - the letters are rubber actors: they pop in, squash under the ball, dance
 *    out of line, scatter and snap back together;
 *  - the capture beat adds viewfinder ticks, a radial bloom and a burst of
 *    brand-coloured sparkles.
 *
 * Two variants:
 *  - "full" (landing only): the continuous GSAP living loop.
 *  - "lite" (studio + secondary pages): no JS motion; CSS-only hover
 *    pop/swoosh/bloom via the same SVG elements.
 *
 * Rest state (SSR, no-JS, reduced motion) is the plain printed wordmark:
 * every decorative layer (eyes, swoosh, pen, ghosts, shadow, bloom, sheen,
 * ticks, sparkles) is hidden in CSS.
 */
import { useId, useRef, type CSSProperties } from "react";
import { useBrandLogoMotion } from "./brandLogoMotion";
import { LOGO_DOT, LOGO_EYES, LOGO_GLYPHS, LOGO_WIDTH } from "./brandLogoPaths";

/** Sparkle burst shapes, laid out around the dot (em units, origin at dot). */
const SPARKS = [
  { dx: -0.95, dy: -0.52, s: 1.0, kind: "star", color: "#ffc700", spin: -140 },
  { dx: -0.42, dy: -0.98, s: 0.8, kind: "plus", color: "#ff6fa5", spin: 90 },
  { dx: 0.22, dy: -0.88, s: 0.7, kind: "ring", color: "#7c6cf0", spin: 0 },
  { dx: 0.88, dy: -0.42, s: 0.9, kind: "star", color: "#ff6fa5", spin: 120 },
  { dx: 1.08, dy: 0.12, s: 0.65, kind: "plus", color: "#ffc700", spin: -90 },
  { dx: -1.18, dy: 0.02, s: 0.7, kind: "ring", color: "#ffc700", spin: 0 },
  { dx: -0.6, dy: 0.42, s: 0.6, kind: "star", color: "#7c6cf0", spin: 90 },
  { dx: 0.62, dy: 0.44, s: 0.55, kind: "plus", color: "#ffc700", spin: 45 },
  { dx: -0.12, dy: -1.28, s: 0.55, kind: "dot", color: "#ff6fa5", spin: 0 },
] as const;

function SparkShape({ kind }: { kind: (typeof SPARKS)[number]["kind"] }) {
  if (kind === "star") {
    return (
      <path
        d="M0 -0.12 Q0.02 -0.02 0.12 0 Q0.02 0.02 0 0.12 Q-0.02 0.02 -0.12 0 Q-0.02 -0.02 0 -0.12 Z"
        fill="currentColor"
      />
    );
  }
  if (kind === "plus") {
    return (
      <path
        d="M-0.075 0 H0.075 M0 -0.075 V0.075"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.055"
        strokeLinecap="round"
      />
    );
  }
  if (kind === "ring") {
    return (
      <circle r="0.075" fill="none" stroke="currentColor" strokeWidth="0.045" />
    );
  }
  return <circle r="0.06" fill="currentColor" />;
}

export default function BrandLogo({
  variant = "lite",
  className = "",
}: {
  variant?: "full" | "lite";
  className?: string;
}) {
  const rootRef = useRef<HTMLSpanElement>(null);
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  useBrandLogoMotion(rootRef, variant === "full");

  return (
    <span ref={rootRef} className={`brand-logo brand-logo--${variant} ${className}`}>
      <span className="sr-only">shotneo.</span>
      <span className="brand-logo-visual" aria-hidden="true">
        <svg
          className="brand-logo-svg"
          viewBox={`0 0 ${LOGO_WIDTH} 1`}
          style={{ width: `${LOGO_WIDTH}em` }}
          focusable="false"
        >
          <defs>
            <linearGradient id={`${uid}-swoosh`} x1="0" x2="1" y1="0" y2="0">
              <stop offset="0%" stopColor="#ffc700" />
              <stop offset="100%" stopColor="#ff6fa5" />
            </linearGradient>
            <radialGradient id={`${uid}-bloom`}>
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
              <stop offset="42%" stopColor="#ffc700" stopOpacity="0.28" />
              <stop offset="70%" stopColor="#ffc700" stopOpacity="0" />
            </radialGradient>
          </defs>

          <g className="brand-logo-chars">
            {LOGO_GLYPHS.map((glyph, index) => (
              <g
                key={index}
                className="brand-logo-char"
                style={{ "--li": index } as CSSProperties}
              >
                <path className="brand-logo-glyph" d={glyph.d} fill="currentColor" />
              </g>
            ))}
          </g>

          {LOGO_EYES.map((eye, index) => (
            <g key={index} transform={`translate(${eye.x} ${eye.y})`}>
              <g className="brand-logo-eye">
                <circle r="0.102" fill="currentColor" />
                <g className="brand-logo-look">
                  <circle
                    className="brand-logo-pupil"
                    r="0.05"
                    fill="var(--hero-bg, #101010)"
                  />
                </g>
              </g>
            </g>
          ))}

          <g className="brand-logo-swoosh">
            <path
              className="brand-logo-swoosh-path"
              d="M0.06 0.962 C 0.95 0.918, 3.15 0.918, 4.21 0.982"
              fill="none"
              stroke={`url(#${uid}-swoosh)`}
              strokeWidth="2.25"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          </g>
          <circle className="brand-logo-pen" r="0.05" fill="#7c6cf0" />

          <ellipse
            className="brand-logo-shadow"
            cx={LOGO_DOT.x}
            cy="0.99"
            rx="0.14"
            ry="0.035"
            fill="#ffffff"
          />
          <circle
            className="brand-logo-ghost"
            cx={LOGO_DOT.x}
            cy={LOGO_DOT.y}
            r={LOGO_DOT.r}
            fill="#ff6fa5"
          />
          <circle
            className="brand-logo-ghost brand-logo-ghost--2"
            cx={LOGO_DOT.x}
            cy={LOGO_DOT.y}
            r={LOGO_DOT.r}
            fill="#ff6fa5"
          />
          <g className="brand-logo-dot-rig">
            <circle
              className="brand-logo-dot"
              cx={LOGO_DOT.x}
              cy={LOGO_DOT.y}
              r={LOGO_DOT.r}
              fill="var(--accent-text)"
            />
          </g>

          <g className="brand-logo-frame">
            <g className="brand-logo-tick brand-logo-tick--tl">
              <path d="M-0.07 0.19 V0.01 H0.11" />
            </g>
            <g className="brand-logo-tick brand-logo-tick--tr">
              <path d="M4.34 0.19 V0.01 H4.16" />
            </g>
            <g className="brand-logo-tick brand-logo-tick--bl">
              <path d="M-0.07 0.76 V0.94 H0.11" />
            </g>
            <g className="brand-logo-tick brand-logo-tick--br">
              <path d="M4.34 0.76 V0.94 H4.16" />
            </g>
          </g>

          <g className="brand-logo-sparks">
            {SPARKS.map((spark, index) => (
              <g
                key={index}
                transform={`translate(${LOGO_DOT.x} ${LOGO_DOT.y})`}
              >
                <g
                  className="brand-logo-spark"
                  data-dx={spark.dx}
                  data-dy={spark.dy}
                  data-s={spark.s}
                  data-spin={spark.spin}
                  style={{ color: spark.color }}
                >
                  <SparkShape kind={spark.kind} />
                </g>
              </g>
            ))}
          </g>

          <circle
            className="brand-logo-bloom"
            cx={LOGO_DOT.x}
            cy={LOGO_DOT.y}
            r="1.3"
            fill={`url(#${uid}-bloom)`}
          />
        </svg>
        <span className="brand-logo-sheenwrap">
          <span className="brand-logo-sheen" />
        </span>
      </span>
    </span>
  );
}
