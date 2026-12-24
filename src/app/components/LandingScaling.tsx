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
 * Motion lives in scalingMotion.ts (useScalingMotion), following the How it
 * works pattern: one-shot heading/card entrances plus a looping GSAP
 * spec-check scene that repeats forever while the section is on screen and
 * pauses off-screen or in a hidden tab. `data-scaling-*` attributes are the
 * motion hooks; the DOM rests complete for SSR, no-JS and reduced motion.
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
            className="inline-flex shrink-0"
            data-scaling-heading-icon
            aria-hidden="true"
          >
            <StickerTile tone="violet" size={40} tilt={-6}>
              <StickerGlyph name="dots" />
            </StickerTile>
          </span>
          <span data-scaling-heading-copy>
            Sizes in the{" "}
            <em
              className="inline-block font-hero-editorial font-medium italic tracking-[-0.012em]"
              data-scaling-heading-accent
            >
              zip
            </em>
          </span>
        </h2>

        <div
          className="grid grid-cols-1 gap-2 min-[641px]:grid-cols-2 min-[641px]:[grid-template-areas:'team_stat'_'team_quote'_'clients_clients'_'tech_tech'] min-[981px]:grid-cols-[350fr_333fr_333fr] min-[981px]:grid-rows-[96fr_252fr_98fr] min-[981px]:[grid-template-areas:'team_stat_clients'_'team_stat_quote'_'team_tech_tech'] min-[981px]:aspect-1030/465"
          data-scaling-grid
        >
          {/* Screenshot mosaic: the reference's 4x4 tile lattice with four
              real finished screenshot previews floated over it. */}
          <article
            className="flex flex-col relative overflow-hidden rounded-2xl bg-scaling-card px-6.5 pt-4.5 pb-6 min-[641px]:[grid-area:team]"
            data-scaling-card="mosaic"
          >
            <div className="relative aspect-298/292 w-full" aria-hidden="true">
              <div className="scaling-tiles grid h-full w-full grid-cols-4 grid-rows-4 gap-3">
                {Array.from({ length: 16 }).map((_, i) => (
                  <span
                    key={i}
                    data-scaling-tile
                    className="rounded-[10px] border border-scaling-tile-line bg-scaling-tile"
                  />
                ))}
              </div>
              {MOSAIC_SHOTS.map((shot) => (
                <figure
                  key={shot.src}
                  data-scaling-preview
                  className={`absolute m-0 aspect-64/66 w-[21.5%] overflow-hidden rounded-lg border border-[rgba(23,20,16,0.08)] shadow-[0_2px_8px_rgba(23,20,16,0.16)] ${shot.pos}`}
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
                </figure>
              ))}
            </div>
            <div className="mt-auto">
              <p className="m-0 text-[15px] font-medium text-scaling-fg">
                Phone screenshots only.
              </p>
              <Link
                to="/validate"
                className="sticker-btn sticker-btn-sm mt-3"
                data-tone="ink"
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
              </Link>
            </div>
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
              className="relative m-0 text-[clamp(32px,4.4vw,46px)] leading-[1.02] tracking-[-0.04em] text-scaling-fg tabular-nums whitespace-nowrap font-[550]"
              data-scaling-stat-primary
            >
              1179×2556
            </p>
            <p
              className="relative m-0 mt-1 text-[clamp(20px,2.6vw,27px)] leading-none tracking-[-0.03em] text-scaling-muted tabular-nums whitespace-nowrap font-medium"
              data-scaling-stat-secondary
            >
              or 1206×2622
            </p>
            <p
              className="relative m-0 mt-3 text-[14px] text-scaling-muted"
              data-scaling-stat-label
            >
              iPhone medium · required
            </p>
            <p
              className="relative mt-auto mb-0 max-w-67.5 text-[13.5px] leading-[1.55] text-scaling-muted max-[980px]:mt-8"
              data-scaling-stat-note
            >
              The default ZIP has the iPhone sizes Apple requires, the larger iPhone size, and the
              Google Play sizes.
            </p>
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
              className="m-0 shrink-0 pl-2 font-display text-[13px] font-semibold tabular-nums whitespace-nowrap text-scaling-fg max-[340px]:pl-1.5 max-[340px]:text-[11.5px]"
              data-scaling-optional-value
            >
              1320×2868
            </p>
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
                className={`${PLAY_SPEC_TILE} min-[641px]:shrink-0`}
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
              </li>
              <li
                className={`${PLAY_SPEC_TILE} min-[641px]:shrink-0`}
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
              </li>
            </ul>
          </article>
        </div>
      </div>
    </section>
  );
}
