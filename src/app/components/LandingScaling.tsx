/**
 * "Sizes in the zip" — the landing page's proof bento, using the
 * "Scaling Successful Companies" reference layout: a five-card grid
 * (screenshot mosaic, required-size stat, optional-size row, coming-soon
 * note, Google Play sizes rail) on a pale grey-green band. All copy comes
 * from the old sizes section. The mosaic shows four existing finished
 * screenshot previews (decorative, aria-hidden), and every spec card keeps
 * its label and pixel dimensions together.
 *
 * Styling is Tailwind-first: layout, type, spacing and the locked
 * 350/333/333 x 96/252/98 geometry live in utility classes here (exact
 * reference values as arbitrary values). The bento reflows through
 * grid-template-areas per breakpoint — below 641px it stacks in DOM order,
 * 641-980px is two columns, >=981px restores the locked three-column grid —
 * so card placement never fights over col/row utilities. Only the
 * --scaling-* theme tokens (exposed as --color-scaling-* in tailwind.css)
 * and the mask/gradient decorations remain hand-written in styles.css.
 *
 * Motion lives in scalingMotion.ts (useScalingMotion): a one-shot entrance,
 * then an endless "spec-check run" — a screenshot capture, a flying sample
 * that measures the required size, optional/coming-soon/Play beats and a
 * cursor tap on "Check sizes" — plus ambient float, sheen sweeps and sparkle
 * twinkles. Every extra layer below (scan bar, selection box + handles,
 * caliper, highlight marks, check seals, flight cards, trail, ghost chips,
 * rings, confetti, swash, cursor, sparkles) is decorative, pointer-events-none
 * and hidden in CSS until GSAP takes over, so the DOM rests as the finished
 * static bento for SSR, no-JS and reduced motion. `data-scaling-*` and
 * `data-sizes-*` attributes are the motion hooks.
 *
 * The section carries id="sizes" for the nav/showcase links; the
 * #how-it-works anchor lives on LandingHowItWorks below it.
 */

import { useRef } from "react";
import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router";
import { useScalingMotion } from "./scalingMotion";
import { StickerGlyph, StickerTile } from "./Sticker";

/* Four finished screenshot previews already shipped with the landing page.
   They keep the reference's floating portrait positions and proportions,
   replacing the old team photos with output the ZIP actually contains. */
const MOSAIC_SHOTS: Array<{ src: string; pos: string }> = [
  { src: "/landing/transform/play-bold-01.webp", pos: "left-[43.6%] top-[22.3%]" },
  { src: "/landing/transform/play-pop-01.webp", pos: "left-[15.1%] top-[41.1%]" },
  { src: "/landing/transform/play-tint-01.webp", pos: "left-[68.8%] top-[41.1%]" },
  { src: "/landing/transform/play-bubble-01.webp", pos: "left-[43.6%] top-[68.5%]" },
];

const PLAY_SPEC_TILE =
  "flex min-h-12 min-w-0 items-center gap-2.5 rounded-xl border border-scaling-line bg-scaling-chip px-2.5 py-1.5 text-scaling-chip-fg shadow-[0_1px_4px_rgba(23,20,16,0.06)]";

const PLAY_SPEC_TEXT =
  "flex min-w-0 flex-1 items-baseline justify-between gap-2 min-[641px]:flex-none min-[641px]:justify-start min-[641px]:gap-2.5";

/** Four-point sparkle used for twinkles and the CTA tap burst. */
function Sparkle({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <path
        d="M12 1.6c.9 5.6 2.8 7.5 8.4 8.4-5.6.9-7.5 2.8-8.4 8.4-.9-5.6-2.8-7.5-8.4-8.4 5.6-.9 7.5-2.8 8.4-8.4Z"
        fill="currentColor"
      />
    </svg>
  );
}

/** Classic pointer arrow (cream fill, ink outline) — same recipe as HeroTags. */
function CursorArrow({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      aria-hidden="true"
      focusable="false"
      data-sizes-cursor
    >
      <path
        d="M4.6 2.6 4.6 19.1 8.9 15.1 11.8 21.7 14.6 20.4 11.7 13.9 17.9 13.9Z"
        fill="#fffdf8"
        stroke="#171410"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Yellow phone pictogram carried by the optional-size flight token. */
function PhoneTokenGlyph({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 12 14"
      className={className}
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="1.6" y="1" width="8.8" height="12" rx="2" stroke="currentColor" strokeWidth="1.4" />
      <path d="M4.6 10.8h2.8" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

/** Selection handles around the captured mosaic preview. */
function SelectHandles() {
  return (
    <>
      <i className="sz-handle sz-handle--tl" data-sizes-handle />
      <i className="sz-handle sz-handle--t" data-sizes-handle />
      <i className="sz-handle sz-handle--tr" data-sizes-handle />
      <i className="sz-handle sz-handle--r" data-sizes-handle />
      <i className="sz-handle sz-handle--br" data-sizes-handle />
      <i className="sz-handle sz-handle--b" data-sizes-handle />
      <i className="sz-handle sz-handle--bl" data-sizes-handle />
      <i className="sz-handle sz-handle--l" data-sizes-handle />
    </>
  );
}

export default function LandingScaling() {
  const sectionRef = useRef<HTMLElement>(null);
  useScalingMotion(sectionRef);

  return (
    <section
      ref={sectionRef}
      className="scaling-band bg-scaling-bg py-25 font-display text-scaling-fg max-sm:pt-16 max-sm:pb-18"
      id="sizes"
      aria-labelledby="sizes-heading"
    >
      <div className="landing-shell">
        <h2
          className="m-0 mb-12 flex items-center gap-3 text-[clamp(28px,4vw,40px)] font-bold leading-[1.15] tracking-[-0.02em] text-scaling-fg max-sm:mb-8"
          id="sizes-heading"
          data-scaling-heading
        >
          <span
            className="relative inline-flex shrink-0"
            data-scaling-heading-icon
            aria-hidden="true"
          >
            <span className="sz-icon-ring" />
            <span className="sz-icon-ring" />
            <StickerTile tone="violet" size={40} tilt={-6}>
              <StickerGlyph name="dots" />
            </StickerTile>
          </span>
          <span data-scaling-heading-copy>
            Sizes in the{" "}
            <em
              className="relative inline-block font-hero-editorial font-medium italic tracking-[-0.012em]"
              data-scaling-heading-accent
            >
              zip
              <span className="sz-swash" data-sizes-swash aria-hidden="true">
                <svg
                  viewBox="0 0 120 16"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                  focusable="false"
                >
                  <path
                    className="sz-swash-pass sz-swash-pass--a"
                    d="M2.5 7.2 C 20 3.6, 44 8.4, 66 5.4 C 86 2.8, 104 3.4, 117.5 6.6 C 104 11.6, 80 13.4, 54 12.6 C 34 12, 16 11.6, 3.4 12.4 C 1.6 10.6, 1.4 8.6, 2.5 7.2 Z"
                  />
                  <path
                    className="sz-swash-pass sz-swash-pass--b"
                    d="M4 10.4 C 26 7.2, 52 11.2, 78 8.2 C 94 6.6, 108 7.4, 116 8.8 C 98 13, 66 14.4, 38 13.6 C 24 13.2, 12 13.4, 5.4 13.8 Z"
                  />
                </svg>
              </span>
            </em>
          </span>
        </h2>

        <div
          className="relative grid grid-cols-1 gap-2 min-[641px]:grid-cols-2 min-[641px]:[grid-template-areas:'team_stat'_'team_quote'_'clients_clients'_'tech_tech'] min-[981px]:grid-cols-[350fr_333fr_333fr] min-[981px]:grid-rows-[96fr_252fr_98fr] min-[981px]:[grid-template-areas:'team_stat_clients'_'team_stat_quote'_'team_tech_tech'] min-[981px]:aspect-1030/465"
          data-scaling-grid
        >
          {/* Screenshot mosaic: the reference's 4x4 tile lattice with four
              real finished screenshot previews floated over it. */}
          <article
            className="flex flex-col relative overflow-hidden rounded-2xl bg-scaling-card px-6.5 pt-4.5 pb-6 min-[641px]:[grid-area:team]"
            data-scaling-card="mosaic"
          >
            <div
              className="relative aspect-298/292 w-full"
              aria-hidden="true"
              data-sizes-mosaic
            >
              <div className="scaling-tiles grid h-full w-full grid-cols-4 grid-rows-4 gap-3">
                {Array.from({ length: 16 }).map((_, i) => (
                  <span
                    key={i}
                    data-scaling-tile
                    className="rounded-[10px] border border-scaling-tile-line bg-scaling-tile"
                  />
                ))}
              </div>
              <span className="sz-lattice-sheen" data-sizes-lattice-sheen />
              {MOSAIC_SHOTS.map((shot, index) => (
                <div
                  key={shot.src}
                  className={`absolute aspect-64/66 w-[21.5%] ${shot.pos}`}
                  data-sizes-float
                >
                  <figure
                    data-scaling-preview
                    data-sizes-preview={index}
                    className="relative m-0 h-full w-full overflow-hidden rounded-lg border border-[rgba(23,20,16,0.08)] shadow-[0_2px_8px_rgba(23,20,16,0.16)]"
                  >
                    <img
                      src={shot.src}
                      width={660}
                      height={1434}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="block h-full w-full object-cover object-top"
                    />
                    {index === 0 ? (
                      <>
                        <span className="sz-shot-scan" data-sizes-scan />
                        <span className="sz-shot-flash" data-sizes-flash />
                        <span className="sz-selectbox" data-sizes-selectbox>
                          <SelectHandles />
                        </span>
                      </>
                    ) : null}
                    <span className="sz-check sz-check--shot" data-sizes-shot-check>
                      <StickerGlyph name="check" className="size-[66%]" />
                    </span>
                  </figure>
                </div>
              ))}
            </div>
            <div className="mt-auto">
              <p className="m-0 text-[15px] font-medium text-scaling-fg">
                Phone screenshots only.
              </p>
              <span className="relative mt-3 flex w-fit" data-sizes-cta-wrap>
                <Link
                  to="/validate"
                  className="sticker-btn sticker-btn-sm"
                  data-tone="ink"
                  data-sizes-cta
                >
                  <span
                    className="grid size-7.5 shrink-0 place-items-center rounded-[9px] bg-(--sticker-yellow) text-ink shadow-[0_2px_0_var(--sticker-yellow-lip)] rotate-[-4deg]"
                    aria-hidden="true"
                    data-scaling-cta-icon
                  >
                    <svg width="15" height="15" viewBox="0 0 15 15">
                      <circle cx="3" cy="3" r="1.7" fill="#171410" />
                      <circle cx="12" cy="3" r="1.7" fill="#171410" />
                      <circle cx="3" cy="12" r="1.7" fill="#171410" />
                      <circle cx="12" cy="12" r="1.7" fill="#171410" />
                    </svg>
                  </span>
                  Check sizes
                  <span className="inline-flex" data-scaling-cta-arrow aria-hidden="true">
                    <ArrowUpRight size={15} strokeWidth={2.6} />
                  </span>
                  <span className="sz-btn-sheen" aria-hidden="true">
                    <i data-sizes-cta-sheen />
                  </span>
                </Link>
                <span className="sz-btn-ripple" data-sizes-ripple aria-hidden="true" />
                <CursorArrow className="sz-btn-cursor" />
                <span className="sz-btn-burst" data-sizes-cta-burst aria-hidden="true">
                  <span className="sz-btn-burst-a">
                    <Sparkle className="block size-full" />
                  </span>
                  <span className="sz-btn-burst-b">
                    <Sparkle className="block size-full" />
                  </span>
                  <span className="sz-btn-burst-c">
                    <Sparkle className="block size-full" />
                  </span>
                </span>
              </span>
            </div>
            <span className="sz-sheen" data-sizes-sheen aria-hidden="true" />
          </article>

          {/* Required iPhone size with the section lede underneath. */}
          <article
            className="flex flex-col relative overflow-hidden rounded-2xl bg-scaling-card px-7.5 pt-7 pb-7.5 min-[641px]:[grid-area:stat] max-[980px]:min-h-60"
            data-scaling-card="stat"
          >
            <div
              className="scaling-stat-deco pointer-events-none absolute inset-0"
              aria-hidden="true"
              data-scaling-stat-deco
            />
            <p
              className="relative m-0 w-fit text-[clamp(32px,4.4vw,46px)] leading-[1.02] tracking-[-0.04em] text-scaling-fg tabular-nums whitespace-nowrap font-[550]"
              data-scaling-stat-primary
            >
              <span className="sz-mark sz-mark--primary" data-sizes-mark aria-hidden="true" />
              <span className="sz-caliper" data-sizes-caliper aria-hidden="true">
                <i className="sz-caliper-x" />
                <i className="sz-caliper-y" />
              </span>
              <span className="relative z-1">1179×2556</span>
            </p>
            <p
              className="relative m-0 mt-1 w-fit text-[clamp(20px,2.6vw,27px)] leading-none tracking-[-0.03em] text-scaling-muted tabular-nums whitespace-nowrap font-medium"
              data-scaling-stat-secondary
            >
              <span
                className="sz-mark sz-mark--secondary"
                data-sizes-mark
                aria-hidden="true"
              />
              <span className="relative z-1">or 1206×2622</span>
            </p>
            <p
              className="relative m-0 mt-3 w-fit text-[14px] text-scaling-muted"
              data-scaling-stat-label
            >
              iPhone medium · required
              <span className="sz-seal sz-seal--stat" data-sizes-seal="stat" aria-hidden="true">
                <StickerGlyph name="check" className="size-[62%]" />
              </span>
            </p>
            <p
              className="relative mt-auto mb-0 max-w-67.5 text-[13.5px] leading-[1.55] text-scaling-muted max-[980px]:mt-8"
              data-scaling-stat-note
            >
              The default ZIP has the iPhone sizes Apple requires, the larger iPhone size, and the
              Google Play sizes.
            </p>
            <span className="sz-sheen" data-sizes-sheen aria-hidden="true" />
          </article>

          {/* Optional iPhone size, as one complete compact spec row. */}
          <article
            className="flex items-center relative overflow-hidden rounded-2xl bg-scaling-card px-4 py-3.5 min-[641px]:px-5 min-[641px]:[grid-area:clients] max-[980px]:min-h-16 max-[340px]:px-3 max-[340px]:py-3"
            data-scaling-card="optional"
          >
            <span
              className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] bg-[#ffc61a] shadow-[0_2px_0_#c99a00] rotate-[-4deg] max-[340px]:h-8 max-[340px]:w-8"
              aria-hidden="true"
              data-scaling-optional-icon
            >
              <svg width="12" height="15" viewBox="0 0 12 14" fill="none">
                <rect
                  x="1.6"
                  y="1"
                  width="8.8"
                  height="12"
                  rx="2"
                  stroke="#171410"
                  strokeWidth="1.3"
                />
                <path d="M4.6 10.8h2.8" stroke="#171410" strokeWidth="1.2" strokeLinecap="round" />
              </svg>
            </span>
            <p
              className="m-0 min-w-0 flex-1 pl-2.5 text-[13.5px] font-medium whitespace-nowrap text-scaling-fg max-[340px]:pl-2 max-[340px]:text-[12px]"
              data-scaling-optional-label
            >
              iPhone large · optional
            </p>
            <p
              className="relative m-0 shrink-0 pl-2 font-display text-[13px] font-semibold tabular-nums whitespace-nowrap text-scaling-fg max-[340px]:pl-1.5 max-[340px]:text-[11.5px]"
              data-scaling-optional-value
            >
              <span
                className="sz-mark sz-mark--optional"
                data-sizes-mark
                aria-hidden="true"
              />
              <span className="relative z-1">1320×2868</span>
              <span className="sz-seal sz-seal--optional" data-sizes-seal="optional" aria-hidden="true">
                <StickerGlyph name="check" className="size-[64%]" />
              </span>
            </p>
            <span
              className="sz-row-frame sz-row-frame--optional"
              data-sizes-optional-frame
              aria-hidden="true"
            />
            <span className="sz-sheen" data-sizes-sheen aria-hidden="true" />
          </article>

          {/* Coming-soon note with the spec-check stamp. */}
          <article
            className="flex flex-col relative overflow-hidden rounded-2xl bg-scaling-card p-7.5 min-[641px]:[grid-area:quote] max-[980px]:min-h-55"
            data-scaling-card="coming"
          >
            <div
              className="scaling-quote-deco pointer-events-none absolute -top-2 -right-2 grid grid-cols-[repeat(4,52px)] gap-2"
              aria-hidden="true"
            >
              {Array.from({ length: 12 }).map((_, i) => (
                <span
                  key={i}
                  className="h-13 rounded-lg bg-[rgba(246,183,90,0.16)]"
                  data-scaling-coming-tile
                />
              ))}
            </div>
            <p className="relative m-0 text-[20px] font-semibold tracking-[-0.01em] text-scaling-fg">
              Coming soon
            </p>
            <p className="relative m-0 mt-3.5 max-w-67 text-[13.5px] leading-normal text-scaling-muted">
              iPad, tablet, and desktop sets are coming soon. The checker already handles those
              sizes.
            </p>
            <p
              className="relative mt-auto mb-0 inline-flex w-fit items-center self-start rounded-full border border-scaling-line bg-scaling-chip px-3 py-1.25 font-display text-[11.5px] font-semibold whitespace-nowrap text-scaling-chip-fg shadow-[0_1px_4px_rgba(23,20,16,0.1)]"
              data-scaling-stamp
            >
              Specs checked December 2026
            </p>
            <span className="sz-sheen" data-sizes-sheen aria-hidden="true" />
          </article>

          {/* Google Play sizes rail: both Play outputs together, readable. */}
          <article
            className="flex flex-col items-stretch gap-3 relative overflow-hidden rounded-2xl bg-scaling-card px-5 py-4 min-[641px]:py-5 min-[741px]:min-h-22 min-[741px]:flex-row min-[741px]:items-center min-[741px]:gap-0 min-[741px]:py-0 min-[741px]:pl-7.5 min-[741px]:pr-6 min-[641px]:[grid-area:tech]"
            data-scaling-card="play"
          >
            <p
              className="m-0 shrink-0 text-[14px] font-medium text-scaling-fg min-[741px]:text-[15px]"
              data-scaling-play-label
            >
              Google Play sizes
            </p>
            <ul className="m-0 flex min-w-0 list-none flex-col gap-2 p-0 min-[641px]:flex-row min-[641px]:flex-wrap min-[641px]:items-center min-[641px]:gap-2.5 min-[741px]:ml-5 min-[741px]:flex-1 min-[741px]:flex-nowrap min-[741px]:justify-end">
              <li
                className={`${PLAY_SPEC_TILE} relative min-[641px]:shrink-0`}
                data-scaling-play-chip
              >
                <span
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#ece8ff] text-[#4b3fb5]"
                  aria-hidden="true"
                  data-scaling-play-icon
                >
                  <svg width="12" height="15" viewBox="0 0 12 14" fill="none">
                    <rect
                      x="1.6"
                      y="1"
                      width="8.8"
                      height="12"
                      rx="2"
                      stroke="currentColor"
                      strokeWidth="1.3"
                    />
                    <path
                      d="M4.6 10.8h2.8"
                      stroke="currentColor"
                      strokeWidth="1.2"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
                <span className={PLAY_SPEC_TEXT}>
                  <span className="text-[13px] font-medium whitespace-nowrap">Android phone</span>
                  <span className="font-display text-[13px] font-semibold tabular-nums whitespace-nowrap">
                    1080×1920
                  </span>
                </span>
                <span
                  className="sz-row-frame sz-row-frame--violet"
                  data-sizes-play-frame
                  aria-hidden="true"
                />
                <span
                  className="sz-seal sz-seal--play sz-seal--violet"
                  data-sizes-seal="play-0"
                  aria-hidden="true"
                >
                  <StickerGlyph name="check" className="size-[66%]" />
                </span>
              </li>
              <li
                className={`${PLAY_SPEC_TILE} relative min-[641px]:shrink-0`}
                data-scaling-play-chip
              >
                <span
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#e0f1e5] text-[#28724a]"
                  aria-hidden="true"
                  data-scaling-play-icon
                >
                  <svg width="17" height="14" viewBox="0 0 18 14" fill="none">
                    <rect
                      x="1"
                      y="1"
                      width="16"
                      height="12"
                      rx="2.2"
                      stroke="currentColor"
                      strokeWidth="1.3"
                    />
                    <path
                      d="M3.7 10.2 7 6.9l2.2 2 2-1.8 3 3.1"
                      stroke="currentColor"
                      strokeWidth="1.3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <circle cx="12.8" cy="4.6" r="1.05" fill="currentColor" />
                  </svg>
                </span>
                <span className={PLAY_SPEC_TEXT}>
                  <span className="text-[13px] font-medium whitespace-nowrap">Feature graphic</span>
                  <span className="font-display text-[13px] font-semibold tabular-nums whitespace-nowrap">
                    1024×500
                  </span>
                </span>
                <span
                  className="sz-row-frame sz-row-frame--green"
                  data-sizes-play-frame
                  aria-hidden="true"
                />
                <span
                  className="sz-seal sz-seal--play sz-seal--green"
                  data-sizes-seal="play-1"
                  aria-hidden="true"
                >
                  <StickerGlyph name="check" className="size-[66%]" />
                </span>
              </li>
            </ul>
            <span className="sz-sheen" data-sizes-sheen aria-hidden="true" />
          </article>

          {/* Grid-level FX overlay: trails, flights, sparks, rings, confetti,
              ghost chips and ambient sparkles, in grid pixel coordinates. */}
          <div
            className="sz-fx pointer-events-none absolute inset-0 z-20"
            data-sizes-fx
            aria-hidden="true"
          >
            <svg className="sz-trail" focusable="false" aria-hidden="true">
              <path className="sz-trail-line" data-sizes-trail="a" pathLength={1} />
              <path className="sz-trail-line" data-sizes-trail="b" pathLength={1} />
              <path className="sz-trail-line" data-sizes-trail="c" pathLength={1} />
            </svg>
            <span className="sz-flight sz-flight--shot" data-sizes-flight="shot">
              <img
                src="/landing/transform/play-bold-01.webp"
                width={660}
                height={1434}
                alt=""
                loading="lazy"
                decoding="async"
              />
            </span>
            <span className="sz-flight sz-flight--token" data-sizes-flight="token">
              <PhoneTokenGlyph className="block size-[62%]" />
            </span>
            <span className="sz-flight sz-flight--check" data-sizes-flight="check">
              <StickerGlyph name="check" className="size-[62%]" />
            </span>
            <span className="sz-flight-spark" data-sizes-flight-spark="a">
              <Sparkle className="block size-full" />
            </span>
            <span className="sz-flight-spark" data-sizes-flight-spark="b">
              <Sparkle className="block size-full" />
            </span>
            <span className="sz-flight-spark" data-sizes-flight-spark="c">
              <Sparkle className="block size-full" />
            </span>
            {Array.from({ length: 10 }).map((_, index) => (
              <span
                key={`sz-ring-${index}`}
                className={`sz-ring sz-ring--${["ink", "yellow", "violet", "green"][index % 4]}`}
              />
            ))}
            <span className="sz-confetti">
              {Array.from({ length: 20 }).map((_, index) => (
                <i key={`sz-confetti-${index}`} />
              ))}
            </span>
            <span className="sz-ghost sz-ghost--done" data-sizes-ghost="done">
              All sizes checked
            </span>
            <span className="sz-ghost sz-ghost--soon" data-sizes-ghost="soon">
              On the way
            </span>
            <span className="sz-sparkle sz-sparkle--1" data-sizes-sparkle>
              <Sparkle className="block size-full" />
            </span>
            <span className="sz-sparkle sz-sparkle--2" data-sizes-sparkle>
              <Sparkle className="block size-full" />
            </span>
            <span className="sz-sparkle sz-sparkle--3" data-sizes-sparkle>
              <Sparkle className="block size-full" />
            </span>
            <span className="sz-sparkle sz-sparkle--4" data-sizes-sparkle>
              <Sparkle className="block size-full" />
            </span>
            <span className="sz-sparkle sz-sparkle--5" data-sizes-sparkle>
              <Sparkle className="block size-full" />
            </span>
            <span className="sz-sparkle sz-sparkle--6" data-sizes-sparkle>
              <Sparkle className="block size-full" />
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
