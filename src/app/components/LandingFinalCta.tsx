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
 */

import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";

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
 *  rows, so the outline stays continuous and the lobes true circles. */
function ScallopShape({ w, h }: { w: number; h: number }) {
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
    <g>
      <rect x={r} y={r} width={innerW} height={innerH} rx={r * 0.55} />
      {circles.map((circle, index) => (
        <circle key={index} cx={circle.cx} cy={circle.cy} r={r} />
      ))}
    </g>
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

/** Raw screenshot: chunky black picture frame on the lemon tile. */
function RawShotGlyph({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      fill="none"
      aria-hidden="true"
      focusable="false"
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

/** Finished set: three fanned, colourful screenshot cards on the dark tile. */
function ReadySetGlyph({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true" focusable="false">
      <g transform="rotate(-14 32 32)">
        <rect x="7" y="11" width="24" height="42" rx="8" fill="#ff6b9a" />
      </g>
      <g transform="rotate(14 32 32)">
        <rect x="33" y="11" width="24" height="42" rx="8" fill="#7c6cf0" />
      </g>
      <rect x="18" y="14" width="28" height="36" rx="8" fill="#e8f51d" />
      <rect x="23.5" y="22" width="17" height="4.2" rx="2.1" fill="#171410" opacity="0.86" />
      <rect x="23.5" y="29.5" width="11.5" height="4.2" rx="2.1" fill="#171410" opacity="0.45" />
      <rect x="23.5" y="37.5" width="17" height="6.5" rx="3.25" fill="#171410" opacity="0.84" />
    </svg>
  );
}

export default function LandingFinalCta() {
  const [cardRef, box] = useMeasuredBox();

  return (
    <section
      className="final-cta bg-page px-0 pt-4 pb-2 text-fg sm:pt-6 sm:pb-4"
      aria-labelledby="final-cta-heading"
    >
      <div className="landing-shell">
        <div
          ref={cardRef}
          className="final-cta-card relative isolate mx-auto w-full"
          data-reveal
        >
          <div className="pointer-events-none absolute inset-0 z-0" aria-hidden="true">
            <svg
              className="block h-full w-full fill-cta-banner"
              viewBox={`0 0 ${box.w} ${box.h}`}
              preserveAspectRatio="none"
              focusable="false"
            >
              <ScallopShape w={box.w} h={box.h} />
            </svg>
          </div>

          <div className="relative z-1 grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-4 gap-y-3 px-5 py-7 [grid-template-areas:'avatar_title'_'avatar_copy'_'icons_icons'] min-[820px]:grid-cols-[auto_minmax(0,1fr)_auto] min-[820px]:gap-x-6 min-[820px]:gap-y-1.5 min-[820px]:py-9 min-[820px]:pr-12 min-[820px]:pl-9 min-[820px]:[grid-template-areas:'avatar_title_icons'_'avatar_copy_icons'] min-[1100px]:gap-x-7 min-[1100px]:py-10 min-[1100px]:pr-16 min-[1100px]:pl-10">
            {/* 3D character avatar cropped from the hero's bold-01 poster. */}
            <div
              className="relative size-12 shrink-0 self-start overflow-hidden rounded-full bg-[#12b3c2] shadow-[0_7px_14px_rgba(30,28,6,0.28)] ring-2 ring-white/45 [grid-area:avatar] min-[820px]:size-15 min-[1060px]:size-19"
              aria-hidden="true"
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

            <h2
              id="final-cta-heading"
              className="m-0 max-w-[8.4em] min-w-0 text-balance font-display text-[clamp(31px,3.35vw,48px)] leading-[1.02] font-bold tracking-[-0.038em] text-cta-banner-ink [grid-area:title]"
            >
              Your first set takes a{" "}
              <em className="font-hero-editorial font-medium italic tracking-[-0.012em]">
                minute.
              </em>
            </h2>

            <div className="min-w-0 [grid-area:copy]">
              <p className="m-0 text-pretty text-[15px] leading-[1.42] font-medium text-cta-banner-ink/80 min-[820px]:text-[16px]">
                It&rsquo;s free. No account or watermark, and your screenshots stay in this tab.
              </p>
              <Link
                to="/build"
                className="sticker-btn sticker-btn-lg mt-4 min-w-44 justify-center px-7 text-white min-[820px]:mt-4.5 min-[1060px]:min-w-48"
                data-tone="ink"
              >
                Make a set
              </Link>
            </div>

            {/* Raw screenshot → ready set, as two floating app-icon tiles. */}
            <div
              className="mt-2 flex items-center justify-center gap-4 [grid-area:icons] min-[820px]:mt-0 min-[820px]:justify-self-end min-[820px]:self-center min-[820px]:gap-4 min-[1060px]:gap-5"
              aria-hidden="true"
            >
              <div className="grid size-[78px] shrink-0 -translate-y-1 rotate-[-7deg] place-items-center rounded-[26%] bg-[linear-gradient(145deg,#fff78f_0%,#fff06a_52%,#f2df45_100%)] shadow-[10px_14px_18px_-4px_rgba(35,31,4,0.32),0_16px_24px_rgba(35,31,4,0.22),inset_0_2px_0_rgba(255,255,255,0.7),inset_0_-4px_0_rgba(163,140,18,0.2)] min-[820px]:size-[100px] min-[1060px]:size-[118px]">
                <RawShotGlyph className="block size-[64%] text-ink" />
              </div>
              <div className="grid size-[78px] shrink-0 translate-y-1 rotate-[5deg] place-items-center rounded-[26%] bg-[linear-gradient(150deg,#302f28_0%,#191813_52%,#090908_100%)] shadow-[10px_16px_20px_-4px_rgba(35,31,4,0.36),0_18px_26px_rgba(35,31,4,0.24),inset_0_2px_0_rgba(255,255,255,0.16),inset_0_-4px_0_rgba(0,0,0,0.4)] min-[820px]:size-[100px] min-[1060px]:size-[118px]">
                <ReadySetGlyph className="block size-[68%]" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
