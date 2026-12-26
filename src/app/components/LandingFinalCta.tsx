/**
 * Closing CTA banner — "Your first set takes a minute."
 *
 * Modelled on the acid-lime Aaply → Figma reference: a contained, scalloped
 * banner on the page surface. Inside it, a small 3D-character avatar sits
 * beside the headline, muted subcopy and a black pill button, with two chunky
 * app-icon tiles floating on the right (raw screenshot → finished set).
 *
 * The scalloped edge is a union of circles laid along the inside of a rounded
 * rectangle, measured from the live card so lobes stay circular at every
 * breakpoint. Until the first measurement (SSR/no-JS) it falls back to the
 * desktop box, which scales cleanly. No network requests or new images: the
 * avatar is a tight crop of the hero's bold-01 poster, the glyphs are inline
 * SVG, and the button keeps the shared `.sticker-btn` recipe.
 *
 * Motion lives in finalCtaMotion.ts: a one-shot entrance, then an endless
 * "raw capture → flight → set builds → CTA tap" story beat loop plus ambient
 * float/sheen/twinkle. Every extra layer below (scan bar, brackets, flight
 * card, seal, selection box, ghost chip, swash, cursor, rings, confetti, sparkles)
 * is decorative, pointer-events-none and hidden in CSS until GSAP takes over,
 * so the DOM rests as the finished static banner for SSR, no-JS and reduced
 * motion. `data-final-*` attributes are the motion hooks.
 */

import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { StickerGlyph } from "./Sticker";
import { useFinalCtaMotion } from "./finalCtaMotion";

/** Desktop fallback box for the unscaled SVG (matches the 1030px shell). */
const FALLBACK_BOX = { w: 1030, h: 280 } as const;

/** Circles laid evenly from edge to edge so adjacent lobes kiss (or slightly
 *  overlap), with spacing close to one lobe diameter at every size. */
function spreadAlong(span: number, maxStep: number): number[] {
  if (span <= 0) return [0];
  const intervals = Math.max(1, Math.ceil(span / maxStep));
  return Array.from({ length: intervals + 1 }, (_, index) => (span * index) / intervals);
}

/** Scalloped panel as a union of one inset rect + circles along all four
 *  edges. Circles at the corners are shared by the horizontal and vertical
 *  rows, so the outline stays continuous and the lobes true circles. Returned
 *  as a fragment (no wrapping <g>) so the same shapes can be dropped straight
 *  into a <clipPath>, which only accepts shape children. */
function ScallopShapes({ w, h }: { w: number; h: number }) {
  const r = Math.max(10, Math.min(23, w * 0.022));
  const innerW = Math.max(0, w - r * 2);
  const innerH = Math.max(0, h - r * 2);
  const xs = spreadAlong(innerW, r * 2).map((v) => r + v);
  const ys = spreadAlong(innerH, r * 2).map((v) => r + v);
  const circles = [
    ...xs.flatMap((cx) => [
      { cx, cy: r },
      { cx, cy: h - r },
    ]),
    ...ys.flatMap((cy) => [
      { cx: r, cy },
      { cx: w - r, cy },
    ]),
  ];
  return (
    <>
      <rect x={r} y={r} width={innerW} height={innerH} rx={r * 0.55} />
      {circles.map((circle, index) => (
        <circle key={index} cx={circle.cx} cy={circle.cy} r={r} />
      ))}
    </>
  );
}

/** Tracks the card's rendered CSS box so the scallop SVG uses exact pixel
 *  coordinates (no stretching of the lobes when the layout reflows). */
function useMeasuredBox() {
  const ref = useRef<HTMLDivElement | null>(null);
  const [box, setBox] = useState<{ w: number; h: number }>({ ...FALLBACK_BOX });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (w <= 0 || h <= 0) return;
      setBox((prev) =>
        Math.abs(prev.w - w) < 0.5 && Math.abs(prev.h - h) < 0.5 ? prev : { w, h },
      );
    };
    read();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", read);
      return () => window.removeEventListener("resize", read);
    }
    const observer = new ResizeObserver(read);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return [ref, box] as const;
}

/** Four-point sparkle used for twinkles, emote and burst accents. */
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
      data-final-cursor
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

/** Raw screenshot: chunky black picture frame on the lemon tile. */
function RawShotGlyph({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      fill="none"
      aria-hidden="true"
      focusable="false"
      data-final-raw-glyph
    >
      <rect
        x="7"
        y="10"
        width="50"
        height="44"
        rx="12"
        stroke="currentColor"
        strokeWidth="5.5"
      />
      <circle cx="21.5" cy="24.5" r="4.2" fill="currentColor" />
      <path
        d="M10.5 44.5 24 31.8c1.5-1.4 3.8-1.4 5.3 0l9.2 8.8 5.7-5.4c1.5-1.4 3.8-1.4 5.2 0l4.4 4.1"
        stroke="currentColor"
        strokeWidth="5.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Finished set: three fanned, colourful screenshot cards on the dark tile.
 *  The resting fan is split into outer (static tilt) + inner (motion hook)
 *  groups so GSAP can swing, bounce and scale each card around its own centre
 *  without disturbing the illustrated resting pose. The text bars are hooks
 *  too, so the loop can retype the card. */
function ReadySetGlyph({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true" focusable="false">
      <g transform="rotate(-14 32 32)">
        <g data-final-glyph="pink">
          <rect x="7" y="11" width="24" height="42" rx="8" fill="#ff6b9a" />
        </g>
      </g>
      <g transform="rotate(14 32 32)">
        <g data-final-glyph="violet">
          <rect x="33" y="11" width="24" height="42" rx="8" fill="#7c6cf0" />
        </g>
      </g>
      <g data-final-glyph="lime">
        <rect x="18" y="14" width="28" height="36" rx="8" fill="#e8f51d" />
        <rect
          data-final-bar
          x="23.5"
          y="22"
          width="17"
          height="4.2"
          rx="2.1"
          fill="#171410"
          opacity="0.86"
        />
        <rect
          data-final-bar
          x="23.5"
          y="29.5"
          width="11.5"
          height="4.2"
          rx="2.1"
          fill="#171410"
          opacity="0.45"
        />
        <rect
          data-final-bar
          x="23.5"
          y="37.5"
          width="17"
          height="6.5"
          rx="3.25"
          fill="#171410"
          opacity="0.84"
        />
      </g>
    </svg>
  );
}

export default function LandingFinalCta() {
  const [cardRef, box] = useMeasuredBox();
  useFinalCtaMotion(cardRef);

  return (
    <section
      className="final-cta bg-page px-0 pt-4 pb-2 text-fg sm:pt-6 sm:pb-4"
      aria-labelledby="final-cta-heading"
    >
      <div className="landing-shell">
        <div
          ref={cardRef}
          className="final-cta-card relative isolate mx-auto w-full"
          data-final-card
        >
          <div className="pointer-events-none absolute inset-0 z-0" aria-hidden="true">
            <svg
              className="block h-full w-full fill-cta-banner"
              viewBox={`0 0 ${box.w} ${box.h}`}
              preserveAspectRatio="none"
              focusable="false"
            >
              <defs>
                <clipPath id="fc-scallop-clip">
                  <ScallopShapes w={box.w} h={box.h} />
                </clipPath>
                <linearGradient id="fc-sheen-grad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#fffdf8" stopOpacity="0" />
                  <stop offset="48%" stopColor="#fffdf8" stopOpacity="0.5" />
                  <stop offset="100%" stopColor="#fffdf8" stopOpacity="0" />
                </linearGradient>
              </defs>
              <ScallopShapes w={box.w} h={box.h} />
              {/* Soft highlight band that sweeps the banner inside the scallop. */}
              <g clipPath="url(#fc-scallop-clip)">
                <g data-final-sheen>
                  <rect
                    x="90"
                    y="-40"
                    width="170"
                    height="460"
                    fill="url(#fc-sheen-grad)"
                    transform="skewX(-18)"
                  />
                </g>
              </g>
            </svg>
          </div>

          <div className="relative z-1 grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-4 gap-y-3 px-5 py-7 [grid-template-areas:'avatar_title'_'avatar_copy'_'icons_icons'] min-[820px]:grid-cols-[auto_minmax(0,1fr)_auto] min-[820px]:gap-x-6 min-[820px]:gap-y-1.5 min-[820px]:py-9 min-[820px]:pr-12 min-[820px]:pl-9 min-[820px]:[grid-template-areas:'avatar_title_icons'_'avatar_copy_icons'] min-[1100px]:gap-x-7 min-[1100px]:py-10 min-[1100px]:pr-16 min-[1100px]:pl-10">
            {/* 3D character avatar cropped from the hero's bold-01 poster. */}
            <div
              className="relative size-12 shrink-0 self-start [grid-area:avatar] min-[820px]:size-15 min-[1060px]:size-19"
              data-final-avatar
              aria-hidden="true"
            >
              <span className="fc-avatar-ring" />
              <span className="fc-avatar-ring" />
              <div
                className="final-cta-avatar relative size-full overflow-hidden rounded-full bg-[#12b3c2] shadow-[0_7px_14px_rgba(30,28,6,0.28)] ring-2 ring-white/45"
                data-final-avatar-pic
              >
                <img
                  src="/landing/fan/bold-01.webp"
                  width={1000}
                  height={1500}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="absolute top-1/2 left-1/2 h-auto w-[152%] max-w-none -translate-x-1/2 -translate-y-[47%] select-none"
                />
              </div>
              <span className="fc-emote" data-final-emote>
                <Sparkle className="block size-[58%]" />
              </span>
            </div>

            <h2
              id="final-cta-heading"
              className="m-0 max-w-[8.4em] min-w-0 text-balance font-display text-[clamp(31px,3.35vw,48px)] leading-[1.02] font-bold tracking-[-0.038em] text-cta-banner-ink [grid-area:title]"
              data-final-heading
            >
              Your first set takes a{" "}
              <em
                className="relative inline-block font-hero-editorial font-medium italic tracking-[-0.012em]"
                data-final-accent
              >
                minute.
                <span className="fc-swash" data-final-swash aria-hidden="true">
                  <svg
                    viewBox="0 0 120 16"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                    focusable="false"
                  >
                    <path
                      className="fc-swash-pass fc-swash-pass--a"
                      d="M2.5 7.2 C 20 3.6, 44 8.4, 66 5.4 C 86 2.8, 104 3.4, 117.5 6.6 C 104 11.6, 80 13.4, 54 12.6 C 34 12, 16 11.6, 3.4 12.4 C 1.6 10.6, 1.4 8.6, 2.5 7.2 Z"
                    />
                    <path
                      className="fc-swash-pass fc-swash-pass--b"
                      d="M4 10.4 C 26 7.2, 52 11.2, 78 8.2 C 94 6.6, 108 7.4, 116 8.8 C 98 13, 66 14.4, 38 13.6 C 24 13.2, 12 13.4, 5.4 13.8 Z"
                    />
                  </svg>
                </span>
              </em>
            </h2>

            <div className="min-w-0 [grid-area:copy]">
              <p
                className="m-0 text-pretty text-[15px] leading-[1.42] font-medium text-cta-banner-ink/80 min-[820px]:text-[16px]"
                data-final-copy
              >
                It&rsquo;s free. No account or watermark, and your screenshots stay in this tab.
              </p>
              <span
                className="fc-cta-wrap relative mt-4 flex w-fit min-[820px]:mt-4.5"
                data-final-cta-wrap
              >
                <Link
                  to="/build"
                  className="sticker-btn sticker-btn-lg min-w-44 justify-center px-7 text-white min-[1060px]:min-w-48"
                  data-tone="ink"
                  data-final-cta
                >
                  Make a set
                  <span className="fc-btn-sheen" aria-hidden="true">
                    <i data-final-cta-sheen />
                  </span>
                </Link>
                <span className="fc-btn-ripple" data-final-ripple aria-hidden="true" />
                <CursorArrow className="fc-btn-cursor" />
                <span className="fc-btn-burst" data-final-cta-burst aria-hidden="true">
                  <span className="fc-btn-burst-a">
                    <Sparkle className="block size-full" />
                  </span>
                  <span className="fc-btn-burst-b">
                    <Sparkle className="block size-full" />
                  </span>
                  <span className="fc-btn-burst-c">
                    <Sparkle className="block size-full" />
                  </span>
                </span>
                <span className="fc-sparkle fc-sparkle--cta1" data-final-sparkle aria-hidden="true">
                  <Sparkle className="block size-full" />
                </span>
                <span className="fc-sparkle fc-sparkle--cta2" data-final-sparkle aria-hidden="true">
                  <Sparkle className="block size-full" />
                </span>
              </span>
            </div>

            {/* Raw screenshot → ready set, as two floating app-icon tiles. */}
            <div
              className="mt-2 flex items-center justify-center [grid-area:icons] min-[820px]:mt-0 min-[820px]:justify-self-end min-[820px]:self-center"
              data-final-icons
              aria-hidden="true"
            >
              <div
                className="fc-pair relative flex items-center justify-center gap-4 min-[1060px]:gap-5"
                data-final-pair
              >
                <div className="fc-float relative shrink-0" data-final-float="raw">
                  <div
                    className="fc-tile relative grid size-[78px] shrink-0 -translate-y-1 rotate-[-7deg] place-items-center rounded-[26%] bg-[linear-gradient(145deg,#fff78f_0%,#fff06a_52%,#f2df45_100%)] shadow-[10px_14px_18px_-4px_rgba(35,31,4,0.32),0_16px_24px_rgba(35,31,4,0.22),inset_0_2px_0_rgba(255,255,255,0.7),inset_0_-4px_0_rgba(163,140,18,0.2)] min-[820px]:size-[100px] min-[1060px]:size-[118px]"
                    data-final-raw
                  >
                    <RawShotGlyph className="relative z-1 block size-[64%] text-ink" />
                    <span className="fc-scan" data-final-scan />
                    <span className="fc-flash" data-final-flash />
                    <i className="fc-bracket fc-bracket--tl" data-final-bracket />
                    <i className="fc-bracket fc-bracket--tr" data-final-bracket />
                    <i className="fc-bracket fc-bracket--bl" data-final-bracket />
                    <i className="fc-bracket fc-bracket--br" data-final-bracket />
                  </div>
                </div>
                <div className="fc-float relative shrink-0" data-final-float="ready">
                  <div
                    className="fc-tile relative grid size-[78px] shrink-0 translate-y-1 rotate-[5deg] place-items-center rounded-[26%] bg-[linear-gradient(150deg,#302f28_0%,#191813_52%,#090908_100%)] shadow-[10px_16px_20px_-4px_rgba(35,31,4,0.36),0_18px_26px_rgba(35,31,4,0.24),inset_0_2px_0_rgba(255,255,255,0.16),inset_0_-4px_0_rgba(0,0,0,0.4)] min-[820px]:size-[100px] min-[1060px]:size-[118px]"
                    data-final-ready
                  >
                    <ReadySetGlyph className="relative z-1 block size-[68%]" />
                    <span className="fc-selectbox" data-final-selectbox>
                      <i className="fc-handle fc-handle--tl" data-final-handle />
                      <i className="fc-handle fc-handle--tr" data-final-handle />
                      <i className="fc-handle fc-handle--bl" data-final-handle />
                      <i className="fc-handle fc-handle--br" data-final-handle />
                    </span>
                    <span className="fc-seal" data-final-seal>
                      <StickerGlyph name="check" className="size-[62%]" />
                    </span>
                  </div>
                </div>

                <div className="fc-fx pointer-events-none absolute inset-0 z-2" aria-hidden="true">
                  <svg className="fc-trail" focusable="false" aria-hidden="true">
                    <path className="fc-trail-line" data-final-trail pathLength={1} />
                  </svg>
                  <span className="fc-ghost" data-final-ghost>
                    Store-ready
                  </span>
                  <span className="fc-flight" data-final-flight>
                    <img
                      src="/landing/transform/raw-today.webp"
                      width={540}
                      height={1170}
                      alt=""
                      loading="lazy"
                      decoding="async"
                    />
                  </span>
                  <span className="fc-flight-spark" data-final-flight-spark>
                    <Sparkle className="block size-full" />
                  </span>
                  {Array.from({ length: 6 }).map((_, index) => (
                    <span key={`fc-ring-${index}`} className="fc-ring" />
                  ))}
                  <span className="fc-confetti">
                    {Array.from({ length: 20 }).map((_, index) => (
                      <i key={`fc-confetti-${index}`} />
                    ))}
                  </span>
                  <span className="fc-sparkle fc-sparkle--p1" data-final-sparkle>
                    <Sparkle className="block size-full" />
                  </span>
                  <span className="fc-sparkle fc-sparkle--p2" data-final-sparkle>
                    <Sparkle className="block size-full" />
                  </span>
                  <span className="fc-sparkle fc-sparkle--p3" data-final-sparkle>
                    <Sparkle className="block size-full" />
                  </span>
                  <span className="fc-sparkle fc-sparkle--p4" data-final-sparkle>
                    <Sparkle className="block size-full" />
                  </span>
                  <span className="fc-sparkle fc-sparkle--p5" data-final-sparkle>
                    <Sparkle className="block size-full" />
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
