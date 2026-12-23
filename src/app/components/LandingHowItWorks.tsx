/**
 * Landing "How it works" — three manual steps in the slot between the
 * sizes band and the FAQ, replacing the retired checklist section.
 *
 * Step copy is data (HOW_IT_WORKS_STEPS) and the three illustrations sit in
 * STEP_VISUALS, so a future step or a Manual/Automatic split can extend the
 * section without a redesign. The visuals reuse the raw/play WebPs already
 * shipped with the landing page; the folder and README card are CSS/SVG. No
 * canvas, network or client-only content, so the no-JS prerender is complete.
 *
 * The cards are borderless tinted stages. Each illustration is a looping GSAP
 * scene (see howItWorksMotion.ts) that starts in view and pauses off-screen;
 * the DOM rests in its finished state for SSR, no-JS and reduced motion.
 *
 * The section owns the single #how-it-works anchor that the showcase button
 * and footer links already point at. "Make a set" opens the builder; "Try the
 * sample set" sets the one-shot localStorage flag SetBuilder consumes on mount
 * and then follows the same /build link.
 */

import { useRef, type ComponentType } from "react";
import { ArrowRight, ArrowUpRight, FileText } from "lucide-react";
import { Link } from "react-router";
import { SHOWCASE_TEMPLATE_COUNT } from "./LandingShowcase";
import { StickerGlyph, StickerTile, type StickerTone } from "./Sticker";
import { useHowItWorksMotion } from "./howItWorksMotion";

/** One-shot flag read by SetBuilder to load its sample screenshots on mount. */
export const SAMPLE_SET_KEY = "shotneo.ui.samples";

export type HowItWorksStepId = "screenshots" | "look" | "zip";

export interface HowItWorksStep {
  id: HowItWorksStepId;
  title: string;
  body: string;
}

export const HOW_IT_WORKS_STEPS: readonly HowItWorksStep[] = [
  {
    id: "screenshots",
    title: "Add your screenshots",
    body: "Drop in phone screenshots, or start with the sample set.",
  },
  {
    id: "look",
    title: "Pick a look",
    body: `Choose from ${SHOWCASE_TEMPLATE_COUNT} templates. Change the background, headline, colours or logo.`,
  },
  {
    id: "zip",
    title: "Download the ZIP",
    body: "Every PNG is the exact store size, with no transparency. The README says which folder goes where.",
  },
];

/** Sets the builder's sample flag; blocked storage must never stop navigation. */
export function markSampleSet(): void {
  try {
    window.localStorage.setItem(SAMPLE_SET_KEY, "1");
  } catch {
    /* storage blocked: the builder still opens */
  }
}

/** Two raw captures dropped into a soft dotted tray. */
function RawScreensVisual() {
  return (
    <div className="flex h-full items-center justify-center">
      <span className="how-drop-ring how-drop-ring--a absolute inset-4 rounded-[22px]" />
      <span className="how-drop-ring how-drop-ring--b absolute inset-4 rounded-[22px]" />
      <span className="how-dropzone absolute inset-4 rounded-[22px]" />
      <div className="relative h-[182px] w-[224px]">
        <figure className="how-shot how-shot--a absolute top-[14px] left-[20px] m-0 h-[158px] w-[90px] overflow-hidden rounded-[15px] border-[3px] border-white bg-[#0b0b0d] shadow-[0_16px_26px_-14px_rgba(23,20,16,0.5)] dark:border-[#2a2724]">
          <img
            src="/landing/transform/raw-today.webp"
            width={540}
            height={1170}
            alt=""
            loading="lazy"
            decoding="async"
            className="block h-full w-full object-cover object-top"
          />
        </figure>
        <figure className="how-shot how-shot--b absolute top-[2px] right-[22px] z-1 m-0 h-[174px] w-[98px] overflow-hidden rounded-[15px] border-[3px] border-white bg-[#0b0b0d] shadow-[0_18px_30px_-14px_rgba(23,20,16,0.55)] dark:border-[#2a2724]">
          <img
            src="/landing/transform/raw-goals.webp"
            width={540}
            height={1170}
            alt=""
            loading="lazy"
            decoding="async"
            className="block h-full w-full object-cover object-top"
          />
        </figure>
      </div>
    </div>
  );
}

/** Three finished renders fanned out over a strip of sampled palette colours. */
function LooksVisual() {
  return (
    <div className="flex h-full items-center justify-center">
      <div className="relative h-[190px] w-[232px]">
        <figure className="how-look-card how-look-card--left absolute top-[22px] left-[18px] m-0 h-[154px] w-[88px] overflow-hidden rounded-[13px] border-[2.5px] border-white bg-[#0b0b0d] shadow-[0_16px_26px_-14px_rgba(23,20,16,0.5)] dark:border-[#2a2724]">
          <img
            src="/landing/transform/play-pop-01.webp"
            width={540}
            height={960}
            alt=""
            loading="lazy"
            decoding="async"
            className="block h-full w-full object-cover"
          />
        </figure>
        <figure className="how-look-card how-look-card--center absolute top-[4px] left-1/2 z-1 m-0 h-[178px] w-[100px] overflow-hidden rounded-[14px] border-[2.5px] border-white bg-[#0b0b0d] shadow-[0_20px_32px_-14px_rgba(23,20,16,0.58)] dark:border-[#2a2724]">
          <img
            src="/landing/transform/play-bold-01.webp"
            width={540}
            height={960}
            alt=""
            loading="lazy"
            decoding="async"
            className="block h-full w-full object-cover"
          />
        </figure>
        <figure className="how-look-card how-look-card--right absolute top-[24px] right-[16px] m-0 h-[154px] w-[88px] overflow-hidden rounded-[13px] border-[2.5px] border-white bg-[#0b0b0d] shadow-[0_16px_26px_-14px_rgba(23,20,16,0.5)] dark:border-[#2a2724]">
          <img
            src="/landing/transform/play-tint-01.webp"
            width={540}
            height={960}
            alt=""
            loading="lazy"
            decoding="async"
            className="block h-full w-full object-cover"
          />
        </figure>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-2 flex justify-center">
          <span className="how-look-pick grid size-6 place-items-center rounded-full bg-[#ffc700] text-ink shadow-[0_2px_0_#d9a400,0_6px_12px_-4px_rgba(23,20,16,0.35)]">
            <StickerGlyph name="check" className="size-3.5" />
          </span>
        </div>
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-3.5 flex justify-center">
        <div className="how-palette flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1.5 shadow-[0_10px_22px_-12px_rgba(23,20,16,0.45)]">
          {["#00a3b4", "#22c55e", "#6c5ce7", "#ffc700", "#fb6f92"].map((color) => (
            <span
              key={color}
              className="how-swatch block size-3 rounded-full"
              style={{ background: color }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

const ZIP_ROWS = [
  { label: "iPhone", size: "1179×2556" },
  { label: "iPhone", size: "1320×2868" },
  { label: "Android", size: "1080×1920" },
  { label: "Play", size: "1024×500" },
] as const;

/** Download folder with the README and the four store-size rows. */
function ZipVisual() {
  return (
    <div className="flex h-full items-center justify-center gap-3 p-4 sm:gap-4 sm:p-5">
      <div className="how-zip-folder relative w-[46%] max-w-[152px] shrink-0">
        <div className="absolute top-0 left-2 h-5 w-[56%] rounded-t-[10px] bg-[#c6d857]" />
        <div className="how-zip-sheet absolute top-2 right-1 h-[128px] w-[62%] rounded-[14px] bg-white/85 shadow-[0_10px_20px_-16px_rgba(23,20,16,0.45)]" />
        <div className="how-zip-front relative mt-3 rounded-[16px] bg-[linear-gradient(155deg,#f6f9dd_0%,#dfe9aa_100%)] p-3 text-ink shadow-[0_18px_28px_-18px_rgba(23,20,16,0.55)] sm:p-3.5">
          <span className="how-zip-badge absolute -top-2.5 -right-2 inline-flex rounded-[9px] bg-[#171410] px-2 py-1 text-[9.5px] leading-none font-extrabold tracking-[0.08em] text-[#d8f36a] shadow-[0_3px_0_rgba(0,0,0,0.3)]">
            ZIP
          </span>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <span className="grid size-7 shrink-0 place-items-center rounded-[9px] bg-[#171410] text-[#d8f36a]">
              <svg
                viewBox="0 0 24 24"
                className="block size-4"
                fill="none"
                aria-hidden="true"
                focusable="false"
              >
                <path
                  d="M3.5 7.5A2.5 2.5 0 0 1 6 5h3.2l1.6 2H18a2.5 2.5 0 0 1 2.5 2.5v7A2.5 2.5 0 0 1 18 19H6a2.5 2.5 0 0 1-2.5-2.5z"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[10px] leading-tight font-bold tracking-[-0.01em]">
                shotneo-set
              </span>
              <span className="block text-[9px] leading-tight text-ink/55">5 files</span>
            </span>
          </div>
          <div className="how-zip-readme mt-3 flex items-center gap-1.5 rounded-lg bg-white/60 px-2 py-1.5 text-[9px] leading-none font-semibold text-ink/65">
            <FileText size={11} aria-hidden="true" />
            README.txt
          </div>
        </div>
      </div>
      <ul className="m-0 flex min-w-0 flex-1 list-none flex-col gap-1.5 p-0">
        {ZIP_ROWS.map((row) => (
          <li
            key={`${row.label}-${row.size}`}
            className="how-zip-row flex min-w-0 items-center justify-between gap-1.5 rounded-[10px] bg-white px-2 py-1.5 text-ink shadow-[0_6px_14px_-10px_rgba(23,20,16,0.45)]"
          >
            <span className="truncate text-[10px] leading-none font-medium text-ink/60">
              {row.label}
            </span>
            <span className="shrink-0 font-display text-[10px] leading-none font-bold tabular-nums text-ink">
              {row.size}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Visual per step. Swap a component here to revise a step's illustration. */
export const STEP_VISUALS: Record<HowItWorksStepId, ComponentType> = {
  screenshots: RawScreensVisual,
  look: LooksVisual,
  zip: ZipVisual,
};

const STEP_TONES: readonly StickerTone[] = ["yellow", "pink", "violet"];

export default function LandingHowItWorks() {
  const rootRef = useRef<HTMLElement>(null);
  useHowItWorksMotion(rootRef);

  return (
    <section
      ref={rootRef}
      className="landing-how relative isolate overflow-x-clip bg-page pt-18 pb-18 text-fg max-sm:pt-15 max-sm:pb-15 sm:pt-22 sm:pb-22"
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
    >
      <div className="landing-shell">
        <div data-reveal>
          <h2
            className="m-0 flex items-center gap-3 font-display text-[clamp(32px,3.8vw,46px)] leading-[1.05] font-bold tracking-[-0.02em] text-fg"
            id="how-it-works-heading"
          >
            <StickerTile tone="teal" size={42} tilt={-6} aria-hidden="true">
              <StickerGlyph name="poster" />
            </StickerTile>
            <span>
              How it{" "}
              <em className="font-hero-editorial font-medium italic tracking-[-0.012em]">
                works
              </em>
            </span>
          </h2>
          <p className="m-0 mt-4 max-w-[46ch] text-[17px] leading-[1.55] text-muted max-sm:text-[15.5px]">
            Add your screenshots, pick a look, download the ZIP.
          </p>
        </div>

        <ol
          className="m-0 mt-10 grid list-none grid-cols-1 gap-x-4 gap-y-10 p-0 sm:mt-12 lg:grid-cols-3 lg:gap-y-0"
          data-reveal-group
        >
          {HOW_IT_WORKS_STEPS.map((step, index) => {
            const Visual = STEP_VISUALS[step.id];
            return (
              <li
                key={step.id}
                data-step={step.id}
                className="how-step mx-auto flex w-full max-w-[430px] min-w-0 flex-col lg:max-w-none"
              >
                <div
                  className="how-stage relative h-[236px] overflow-hidden rounded-[26px] sm:h-[250px]"
                  data-tone={step.id}
                  aria-hidden="true"
                >
                  <div className="how-tilt relative h-full w-full">
                    <Visual />
                  </div>
                </div>
                <div className="mt-5 flex items-start gap-3 px-1">
                  <StickerTile
                    tone={STEP_TONES[index] ?? "yellow"}
                    size={32}
                    tilt={index === 1 ? 4 : -4}
                    className="mt-0.5"
                    aria-hidden="true"
                  >
                    {String(index + 1).padStart(2, "0")}
                  </StickerTile>
                  <div className="min-w-0">
                    <h3 className="m-0 text-[20px] leading-[1.2] font-bold tracking-[-0.02em] text-fg">
                      {step.title}
                    </h3>
                    <p className="mt-1.5 mb-0 text-[15px] leading-[1.55] text-muted">
                      {step.body}
                    </p>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>

        <div
          className="mt-11 flex flex-col items-center justify-center gap-4 sm:mt-13 sm:flex-row sm:gap-6"
          data-reveal
        >
          <Link to="/build" className="sticker-btn sticker-btn-lg" data-tone="yellow">
            Make a set
            <span className="sticker-btn-arrow" aria-hidden="true">
              <ArrowUpRight size={17} strokeWidth={2.6} />
            </span>
          </Link>
          <Link
            to="/build"
            onClick={markSampleSet}
            className="inline-flex min-h-11 items-center gap-1.5 text-[15px] font-semibold text-fg underline decoration-edge decoration-2 underline-offset-[6px] transition-colors hover:decoration-fg motion-reduce:transition-none"
          >
            Try the sample set
            <ArrowRight size={15} strokeWidth={2.4} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
