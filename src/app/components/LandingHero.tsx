/**
 * Landing hero — the first viewport of the landing page.
 *
 * Styling is Tailwind-first: layout, type, spacing, colour, responsive
 * sizing and CTA states live in utility classes fed by the semantic
 * --color-hero-* / --font-hero-* tokens in tailwind.css. The light/dark
 * --hero-* values they reference are declared on .landing in styles.css.
 *
 * The composition follows the "Build Your Identity" reference: a quiet
 * nav, a centred two-line display headline (bold sans + serif italic),
 * muted subcopy, an animated sticker tag stage, and five saturated
 * poster cards fanned across the column and bleeding off the fold.
 * The cards are bespoke 3D-character posters composited offline
 * (scripts/render-hero-art.mjs -> scripts/make-landing-assets.ts
 * --hero-art) into public/landing/fan/*.webp.
 *
 * Only the hero field's atmospheric background, the sticker tags and the
 * fan's responsive geometry / GSAP hooks stay in styles.css: the cards'
 * resting transforms depend on neighbouring card widths, and the intro
 * drives --fan-rise / --fan-spread custom properties directly. The class
 * names below double as those hooks and as the GSAP selectors in
 * LandingScreen.
 */

import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router";
import HeroTags from "./HeroTags";
import { StickerGlyph } from "./Sticker";

const TILE_W = 1000;
const TILE_H = 1500;

const HEADLINE_TOP = "block font-bold";
const HEADLINE_BOTTOM =
  "block font-hero-editorial font-medium italic text-hero-fg [&_em]:italic [&_em]:tracking-[-0.012em]";

/** Sparse 1-2px star specks scattered behind the headline (desktop only). */
const HERO_STARS = [
  "top-[19%] left-[11%] size-0.5 opacity-70",
  "top-[26%] left-[29%] size-[1.5px] opacity-50",
  "top-[16%] right-[17%] size-0.5 opacity-60",
  "top-[33%] right-[7%] size-[2.5px] opacity-70",
  "top-[41%] left-[5%] size-[1.5px] opacity-50",
  "top-[47%] right-[25%] size-[1.5px] opacity-45",
  "top-[12%] left-[43%] size-[1.5px] opacity-40",
  "top-[51%] left-[21%] size-0.5 opacity-50",
  "top-[22%] left-[53%] size-[1.5px] opacity-45",
  "top-[38%] right-[41%] size-0.5 opacity-40",
  "top-[29%] left-[7%] size-px opacity-40",
  "top-[44%] right-[13%] size-[1.5px] opacity-40",
] as const;

const FAN_CARDS: Array<{
  key: string;
  src: string;
  className: string;
  eager?: boolean;
}> = [
  { key: "pop-01", src: "/landing/fan/pop-01.webp", className: "fan-c3 z-1" },
  { key: "bubble-01", src: "/landing/fan/bubble-01.webp", className: "fan-c1 z-2" },
  {
    key: "bold-01",
    src: "/landing/fan/bold-01.webp",
    className: "fan-c0 z-3",
    eager: true,
  },
  { key: "tint-01", src: "/landing/fan/tint-01.webp", className: "fan-c2 z-2" },
  { key: "signal-01", src: "/landing/fan/signal-01.webp", className: "fan-c4 z-1" },
];

export default function LandingHero() {
  return (
    <div
      className="hero-ref relative flex min-h-[calc(100svh+var(--hero-seam))] -mt-(--hero-nav-h) flex-col overflow-hidden pb-(--hero-seam) text-center text-hero-fg pt-15"
    >
      {/* Atmospheric glow field: warm spotlight behind the type and a soft
          colour bloom rising behind the fan (both theme-token driven). */}
      <div className="hero-field pointer-events-none absolute inset-0 z-0" aria-hidden="true" />
      <div
        className="pointer-events-none absolute inset-0 z-1 max-[641px]:hidden"
        aria-hidden="true"
      >
        {HERO_STARS.map((position) => (
          <span key={position} className={`absolute rounded-full bg-hero-star ${position}`} />
        ))}
      </div>

      <div className="relative z-2 mx-auto w-full max-w-300 px-6 pt-[clamp(20px,12svh,130px)] max-[641px]:pt-17.5">
        {/* Two clean lines: bold sans "Screenshots that" over a medium
            Newsreader italic "sell your app.", both in the theme ink.
            Inline decorative motifs (3D character avatar trio, lime arrow
            pill, sparkle) ride the text flow like sticker lockups; they are
            aria-hidden so the accessible headline stays plain text. */}
        <h1 className="mx-auto mt-6 mb-0 max-w-245 text-balance font-display text-[clamp(40px,5.4vw,84px)] leading-[1.03] tracking-[-0.032em] text-hero-fg max-[641px]:mt-5 max-[641px]:text-[40px] max-[641px]:leading-[1.05]">
          <span className={HEADLINE_TOP}>
            Screenshots
            <span className="hero-inline-avatars" aria-hidden="true">
              <span className="hero-inline-avatar" data-avatar="cloud">
                <img
                  src="/landing/fan/pop-01.webp"
                  width={TILE_W}
                  height={TILE_H}
                  alt=""
                  loading="eager"
                  decoding="async"
                />
              </span>
              <span className="hero-inline-avatar" data-avatar="robot">
                <img
                  src="/landing/fan/bubble-01.webp"
                  width={TILE_W}
                  height={TILE_H}
                  alt=""
                  loading="eager"
                  decoding="async"
                />
              </span>
              <span className="hero-inline-avatar" data-avatar="blob">
                <img
                  src="/landing/fan/bold-01.webp"
                  width={TILE_W}
                  height={TILE_H}
                  alt=""
                  loading="eager"
                  decoding="async"
                />
              </span>
            </span>{" "}
            that
          </span>{" "}
          <span className={HEADLINE_BOTTOM}>
            <em>sell</em>{" "}
            <span className="hero-inline-arrow" aria-hidden="true">
              <StickerGlyph name="arrow-right" />
            </span>{" "}
            your app.
            <span className="hero-inline-spark" aria-hidden="true">
              <StickerGlyph name="spark" className="hero-inline-spark-main" />
              <StickerGlyph name="spark" className="hero-inline-spark-small" />
            </span>
          </span>
        </h1>

        <p className="hero-sub mx-auto mt-5 mb-0 max-w-135 text-[17.5px] leading-[1.55] text-hero-muted max-[641px]:max-w-115 max-[641px]:text-[16px]">
          Add your phone screenshots, pick a template, then download one ZIP at the exact sizes
          the stores ask for.
        </p>
      </div>

      {/* Fan stage: same column width as the "Pick a template." section
          (.landing-shell = min(1030px, 100% - 48px)); cards are sized in CSS
          from the stage's container width and bleed past the fold, clipped
          cleanly by the hero's overflow-hidden. */}
      <div className="hero-fan landing-shell relative z-2 mt-auto h-[clamp(250px,36svh,400px)] max-[901px]:h-[clamp(230px,33svh,330px)] max-[641px]:h-[clamp(260px,38svh,330px)]">
        <div className="hero-fan-stage">
          {FAN_CARDS.map((card) => (
            <figure key={card.key} className={`hero-card ${card.className}`} aria-hidden="true">
              <div className="hero-card-inner">
                <img
                  src={card.src}
                  width={TILE_W}
                  height={TILE_H}
                  alt=""
                  loading={card.eager ? "eager" : "lazy"}
                  decoding="async"
                  className="block h-full w-full object-cover"
                />
              </div>
            </figure>
          ))}
        </div>

        {/* One persistent tag stage: two slots whose form/copy/motion rotate
            through a curated scene loop (see HeroTags.tsx). */}
        <HeroTags />

        <Link
          to="/build"
          className="fan-cta group absolute top-6 left-[calc(50%_+_var(--fan-c0w)/2_-_14px)] z-6 inline-flex items-center gap-2 rounded-full bg-white py-1.5 pr-1.5 pl-4 text-[13.5px] font-bold whitespace-nowrap text-ink no-underline shadow-[0_4px_0_rgba(10,8,6,0.14),0_12px_26px_rgba(10,8,6,0.32)] transition-[transform,scale] duration-200 hover:-translate-y-0.5 hover:scale-[1.02] max-[641px]:-top-4.5 max-[641px]:right-[calc(50%_-_var(--fan-c0w)/2_+_12px)] max-[641px]:left-auto max-[641px]:py-1 max-[641px]:pr-1 max-[641px]:pl-3 max-[641px]:text-[11.5px]"
        >
          <span>Make screenshots</span>
          <span
            className="fan-cta-arrow grid size-7 place-items-center rounded-full bg-[#ffc700] text-ink max-[641px]:size-6"
            aria-hidden="true"
          >
            <ArrowUpRight size={15} strokeWidth={2.8} />
          </span>
        </Link>
      </div>
    </div>
  );
}
