/**
 * Builder features — "Make it yours."
 *
 * A visual bento between the templates showcase and the sizes band. Copy is
 * data-driven (LANDING_FEATURES) and each card's illustration lives in the
 * FEATURE_VISUALS map, so a feature can be added, reordered or given a new
 * visual without touching the section layout.
 *
 * Only shipped capabilities are described: 79 background presets across eight
 * families, four bundled font families/pairings, the six panel types and the
 * logo/sticker/badge controls. Every visual is CSS, SVG or a shared typeface —
 * no new raster assets, canvas work or client-only markup.
 */

import type { ComponentType, CSSProperties } from "react";
import { StickerGlyph, StickerTile } from "./Sticker";

export type LandingFeatureId = "backgrounds" | "type" | "panels" | "brand";

export interface LandingFeature {
  id: LandingFeatureId;
  title: string;
  body: string;
}

/** Counts quoted in the cards. Landing tests pin them to the real registries
 *  (PRESETS.length, PAIRINGS.length) so the copy cannot drift. */
export const LANDING_FEATURE_COUNTS = {
  backgrounds: 79,
  fontPairings: 4,
} as const;

export const LANDING_FEATURES: readonly LandingFeature[] = [
  {
    id: "backgrounds",
    title: "Backgrounds",
    body: `${LANDING_FEATURE_COUNTS.backgrounds} backgrounds: solids, gradients, mesh, geometric patterns and more.`,
  },
  {
    id: "type",
    title: "Type & colour",
    body: `${LANDING_FEATURE_COUNTS.fontPairings} font pairings. Colours can come from your screenshot or you can set them yourself.`,
  },
  {
    id: "panels",
    title: "Panels & copy",
    body: "Write your own headlines. Switch panels between statement, feature, stat, proof, compare or call to action.",
  },
  {
    id: "brand",
    title: "Your brand",
    body: "Add your logo to every screen. Stickers and badges keep the set consistent.",
  },
];

interface BackgroundSwatch {
  family: string;
  style: CSSProperties;
}

const BACKGROUND_SWATCHES: readonly BackgroundSwatch[] = [
  {
    family: "Solid",
    style: { background: "linear-gradient(145deg, #f7f3e8 0%, #e6dece 100%)" },
  },
  {
    family: "Gradient",
    style: { background: "linear-gradient(135deg, #ffb347 0%, #ff5f7e 46%, #6c5ce7 100%)" },
  },
  {
    family: "Mesh",
    style: {
      background:
        "radial-gradient(at 18% 16%, #3b82f6 0px, transparent 54%), radial-gradient(at 84% 18%, #a855f7 0px, transparent 52%), radial-gradient(at 72% 88%, #14b8a6 0px, transparent 55%), #111827",
    },
  },
  {
    family: "Geometry",
    style: {
      background:
        "linear-gradient(90deg, rgba(255,255,255,0.22) 1px, transparent 1px) 0 0 / 12px 12px, linear-gradient(0deg, rgba(255,255,255,0.22) 1px, transparent 1px) 0 0 / 12px 12px, linear-gradient(140deg, #1d4ed8 0%, #3b82f6 100%)",
    },
  },
  {
    family: "Organic",
    style: {
      background:
        "radial-gradient(ellipse 58% 72% at 24% 32%, #ff7eb6 0 42%, transparent 43%), radial-gradient(ellipse 62% 66% at 80% 70%, #ffc857 0 46%, transparent 47%), #f4ede0",
    },
  },
  {
    family: "Atmosphere",
    style: {
      background:
        "radial-gradient(circle at 50% 38%, #9beeff 0%, #3b82f6 24%, #1e1b4b 58%, #070914 100%)",
    },
  },
  {
    family: "App",
    style: {
      background:
        "radial-gradient(circle at 28% 28%, #5eead4 0%, transparent 50%), radial-gradient(circle at 78% 66%, #f0abfc 0%, transparent 55%), linear-gradient(160deg, #1e1b4b 0%, #312e81 100%)",
    },
  },
  {
    family: "Art",
    style: {
      background:
        "conic-gradient(from 210deg at 60% 40%, #fde68a, #fca5a5, #c4b5fd, #67e8f9, #fde68a)",
    },
  },
];

const TYPE_SPECIMENS = [
  {
    label: "Inter",
    sample: "Aa",
    fontFamily: '"Inter", var(--font-sans), sans-serif',
    fontWeight: 800,
    fontStyle: "normal",
    tilt: "-rotate-1",
  },
  {
    label: "Archivo",
    sample: "Aa",
    fontFamily: '"Archivo", var(--font-sans), sans-serif',
    fontWeight: 800,
    fontStyle: "normal",
    tilt: "rotate-1",
  },
  {
    label: "Fraunces",
    sample: "Aa",
    fontFamily: '"Fraunces", Georgia, serif',
    fontWeight: 600,
    fontStyle: "italic",
    tilt: "-rotate-1",
  },
  {
    label: "Instrument Serif",
    sample: "Aa",
    fontFamily: '"Instrument Serif", Georgia, serif',
    fontWeight: 400,
    fontStyle: "normal",
    tilt: "rotate-1",
  },
] as const;

const PALETTE_DOTS = ["#0ea5b7", "#22c55e", "#f59e0b", "#6c5ce7", "#f472b6"] as const;

const PANEL_TYPES = [
  { label: "Statement", dot: "bg-[#d8f36a]" },
  { label: "Feature", dot: "bg-[#00a3b4]" },
  { label: "Stat", dot: "bg-[#fbbf24]" },
  { label: "Proof", dot: "bg-[#fb6f92]" },
  { label: "Compare", dot: "bg-[#6c5ce7]" },
  { label: "CTA", dot: "bg-[#ff8a2a]" },
] as const;

/** Mini preset tiles: one representative look per background family. */
function BackgroundsVisual() {
  return (
    <div className="flex h-full flex-col gap-2.5 p-4 sm:gap-3 sm:p-5">
      <div className="flex shrink-0 items-center justify-between gap-2">
        <span className="font-mono text-[10px] leading-none font-medium tracking-[0.14em] text-fg/55 uppercase">
          8 families
        </span>
        <span className="inline-flex items-center rounded-full border border-white/10 bg-ink px-2.5 py-1 text-[11px] leading-none font-semibold text-white shadow-[0_4px_10px_-4px_rgba(23,20,16,0.45)]">
          {LANDING_FEATURE_COUNTS.backgrounds} presets
        </span>
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-4 grid-rows-2 gap-2 sm:gap-2.5">
        {BACKGROUND_SWATCHES.map((swatch) => (
          <div
            key={swatch.family}
            className="relative overflow-hidden rounded-[13px] border border-black/10 shadow-[0_8px_16px_-12px_rgba(23,20,16,0.55)] dark:border-white/10"
          >
            <span className="absolute inset-0" style={swatch.style} />
            <span className="absolute inset-x-0 bottom-0 truncate bg-[linear-gradient(to_top,rgba(8,6,5,0.68),rgba(8,6,5,0))] px-1.5 pt-5 pb-1.5 text-[8.5px] leading-none font-semibold tracking-[-0.01em] text-white min-[380px]:text-[9px] sm:text-[9.5px]">
              {swatch.family}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Four bundled faces over a colour strip sourced from the screenshot or set by hand. */
function TypeVisual() {
  return (
    <div className="flex h-full flex-col justify-center gap-3 p-4 sm:p-5">
      <div className="grid grid-cols-4 gap-2 sm:gap-2.5">
        {TYPE_SPECIMENS.map((specimen) => (
          <div
            key={specimen.label}
            className={`flex min-w-0 flex-col items-center justify-center rounded-[16px] border border-black/10 bg-white/95 px-1 py-3 text-ink shadow-[0_10px_18px_-14px_rgba(23,20,16,0.45)] sm:py-4 ${specimen.tilt}`}
          >
            <span
              className="text-[clamp(30px,3.2vw,42px)] leading-none tracking-[-0.03em]"
              style={{
                fontFamily: specimen.fontFamily,
                fontWeight: specimen.fontWeight,
                fontStyle: specimen.fontStyle,
              }}
              aria-hidden="true"
            >
              {specimen.sample}
            </span>
            <span className="mt-2 block min-h-[2.25em] max-w-full text-center text-[9px] leading-[1.12] font-semibold text-ink/60 sm:text-[10.5px]">
              {specimen.label}
            </span>
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between gap-3 rounded-full border border-black/10 bg-white px-3 py-2 text-ink shadow-[0_10px_20px_-16px_rgba(23,20,16,0.55)]">
        <span className="text-[9px] leading-none font-bold tracking-[0.13em] text-ink/50 uppercase sm:text-[10px]">
          Colours
        </span>
        <span className="flex items-center gap-2">
          <span className="flex items-center gap-1">
            {PALETTE_DOTS.map((color) => (
              <span
                key={color}
                className="block size-3 rounded-full ring-1 ring-black/10"
                style={{ background: color }}
              />
            ))}
          </span>
          <span className="block h-4 w-px bg-black/10" />
          <span className="grid size-5 place-items-center rounded-full bg-ink text-[13px] leading-none font-bold text-white">
            +
          </span>
        </span>
      </div>
    </div>
  );
}

/** Stacked statement/stat panel previews beside the six switchable panel types. */
function PanelsVisual() {
  return (
    <div className="flex h-full items-stretch gap-3 p-4 sm:gap-4 sm:p-5">
      <div className="relative min-w-0 flex-1">
        <div className="absolute top-1 right-0 z-0 w-[76%] rotate-[3deg] rounded-[15px] border border-black/10 bg-white p-3 text-ink shadow-[0_12px_20px_-15px_rgba(23,20,16,0.5)]">
          <span className="block text-[9px] leading-none font-bold tracking-[0.14em] text-ink/45 uppercase">
            Stat
          </span>
          <span className="mt-2 block text-[22px] leading-none font-extrabold tracking-[-0.04em]">
            $1,240
          </span>
          <span className="mt-1.5 block text-[10px] leading-none text-ink/55">
            saved this month
          </span>
        </div>
        <div className="absolute bottom-1 left-0 z-1 w-[84%] -rotate-[2deg] rounded-[15px] border border-black/10 bg-[#171410] p-3.5 text-white shadow-[0_16px_26px_-16px_rgba(23,20,16,0.65)] dark:border-white/15 dark:bg-[#252019]">
          <span className="block text-[9px] leading-none font-bold tracking-[0.14em] text-[#c7ef7a] uppercase">
            Statement
          </span>
          <span className="mt-2 block text-[clamp(19px,2.2vw,23px)] leading-[1.02] font-extrabold tracking-[-0.03em]">
            Spend less.
            <br />
            <em className="font-hero-editorial font-medium text-[#d8f36a] italic">Save more.</em>
          </span>
          <span className="mt-2.5 inline-flex rounded-full bg-[#d8f36a] px-2.5 py-1 text-[9px] leading-none font-bold text-[#171410]">
            Get started
          </span>
        </div>
      </div>
      <div className="flex w-[100px] shrink-0 flex-col justify-center gap-1.5 sm:w-[112px]">
        {PANEL_TYPES.map((panel, index) => (
          <span
            key={panel.label}
            className={`flex items-center gap-1.5 rounded-full border px-2.5 py-[5px] text-[10px] leading-none font-semibold ${
              index === 0
                ? "border-transparent bg-ink text-white shadow-[0_2px_0_rgba(0,0,0,0.3)] dark:bg-white dark:text-ink"
                : "border-black/10 bg-white/70 text-ink/75 dark:border-white/10 dark:bg-white/8 dark:text-white/70"
            }`}
          >
            <span className={`block size-1.5 shrink-0 rounded-full ${panel.dot}`} />
            {panel.label}
          </span>
        ))}
      </div>
    </div>
  );
}

/** A branded screen card with the logo, logo tile and stickers/badges as decoration. */
function BrandVisual() {
  return (
    <div className="flex h-full items-center justify-center gap-3 p-4 sm:gap-4 sm:p-5">
      <div className="relative w-[50%] max-w-[196px] shrink-0 -rotate-[3deg] rounded-[18px] border border-black/10 bg-white p-3.5 text-ink shadow-[0_16px_28px_-18px_rgba(23,20,16,0.55)] sm:p-4">
        <div className="flex items-center gap-2">
          <span className="grid size-8 shrink-0 place-items-center rounded-[10px] bg-[#171410] text-[15px] leading-none font-black text-[#d8f36a] shadow-[0_2px_0_rgba(0,0,0,0.25)]">
            n
          </span>
          <span className="truncate text-[13px] leading-none font-extrabold tracking-[-0.02em]">
            northstar
          </span>
        </div>
        <p className="mt-4 text-[clamp(18px,2.2vw,22px)] leading-[1.02] font-extrabold tracking-[-0.03em]">
          Money,
          <br />
          <em className="font-hero-editorial font-medium text-[#171410] italic">made clear.</em>
        </p>
        <div className="mt-3.5 space-y-1.5">
          <span className="block h-1.5 w-[88%] rounded-full bg-ink/10" />
          <span className="block h-1.5 w-[64%] rounded-full bg-ink/10" />
        </div>
        <span className="absolute -right-3 -bottom-3 grid size-11 rotate-[9deg] place-items-center rounded-full bg-(--sticker-yellow) text-ink shadow-[0_3px_0_var(--sticker-yellow-lip),0_8px_14px_rgba(8,6,5,0.22)]">
          <svg viewBox="0 0 24 24" className="block size-5" aria-hidden="true" focusable="false">
            <path
              d="M12 2.6l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17l-5.7 3.1 1.2-6.4L2.8 9.3l6.4-.8z"
              fill="currentColor"
            />
          </svg>
        </span>
      </div>
      <div className="flex w-[38%] max-w-[150px] min-w-0 flex-col items-start gap-2.5">
        <div className="flex items-end gap-2">
          <StickerTile tone="pink" size={46} tilt={-7} aria-hidden="true">
            <StickerGlyph name="heart" />
          </StickerTile>
          <StickerTile tone="teal" size={38} tilt={8} className="mb-2" aria-hidden="true">
            <StickerGlyph name="spark" />
          </StickerTile>
        </div>
        <span className="-rotate-2 rounded-full bg-[#171410] px-3 py-1.5 text-[10.5px] leading-none font-bold text-[#d8f36a] shadow-[0_3px_0_rgba(0,0,0,0.35)] ring-1 ring-transparent dark:ring-white/20">
          New drop
        </span>
        <span className="rotate-1 rounded-lg border border-dashed border-ink/25 bg-white/70 px-2.5 py-1.5 text-[10px] leading-none font-semibold text-ink/75">
          Save 20%
        </span>
      </div>
    </div>
  );
}

/** Visual per feature card. Swap a component here to revise a card's art. */
export const FEATURE_VISUALS: Record<LandingFeatureId, ComponentType> = {
  backgrounds: BackgroundsVisual,
  type: TypeVisual,
  panels: PanelsVisual,
  brand: BrandVisual,
};

/** Tinted stage behind each visual; the card surface stays --paper in both themes. */
const FEATURE_STAGE_TONE: Record<LandingFeatureId, string> = {
  backgrounds: "bg-[#f1ede3] dark:bg-[#121110]",
  type: "bg-[#f5f0de] dark:bg-[#16140f]",
  panels: "bg-[#e9f0ec] dark:bg-[#101513]",
  brand: "bg-[#f4ebef] dark:bg-[#161114]",
};

export default function LandingFeatures() {
  return (
    <section
      className="landing-features relative isolate overflow-x-clip bg-page pt-2 pb-18 text-fg sm:pt-4 sm:pb-24"
      id="features"
      aria-labelledby="features-heading"
    >
      <div className="landing-shell">
        <div className="mb-9 max-w-[600px] sm:mb-11" data-reveal>
          <h2
            className="m-0 flex items-center gap-3 font-display text-[clamp(32px,3.8vw,46px)] leading-[1.05] font-bold tracking-[-0.02em] text-fg"
            id="features-heading"
          >
            <StickerTile tone="pink" size={42} tilt={-6} aria-hidden="true">
              <StickerGlyph name="spark" />
            </StickerTile>
            <span>
              Make it{" "}
              <em className="font-hero-editorial font-medium italic tracking-[-0.012em]">
                yours.
              </em>
            </span>
          </h2>
          <p className="m-0 mt-4 max-w-[46ch] text-[17px] leading-[1.55] text-muted max-sm:text-[15.5px]">
            Change the background, words, colours or logo.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2" data-reveal-group>
          {LANDING_FEATURES.map((feature) => {
            const Visual = FEATURE_VISUALS[feature.id];
            return (
              <article
                key={feature.id}
                data-feature={feature.id}
                className="flex min-w-0 flex-col overflow-hidden rounded-[26px] border border-edge bg-paper sm:rounded-[30px]"
              >
                <div
                  className={`relative h-[236px] overflow-hidden border-b border-edge sm:h-[252px] ${FEATURE_STAGE_TONE[feature.id]}`}
                  aria-hidden="true"
                >
                  <Visual />
                </div>
                <div className="flex flex-1 flex-col px-6 pt-5.5 pb-6.5 sm:px-7 sm:pt-6 sm:pb-7">
                  <h3 className="m-0 text-[20px] leading-[1.2] font-bold tracking-[-0.02em] text-fg sm:text-[22px]">
                    {feature.title}
                  </h3>
                  <p className="m-0 mt-2 max-w-[48ch] text-[15px] leading-[1.55] text-muted">
                    {feature.body}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
