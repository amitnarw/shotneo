/**
 * Landing hero — the first viewport of the landing page.
 *
 * Styling is Tailwind-first: layout, type, spacing, colour, responsive
 * sizing and CTA states live in utility classes fed by the semantic
 * --color-hero-* / --font-hero-* tokens in tailwind.css. The light/dark
 * --hero-* values they reference are declared on .landing in styles.css.
 *
 * Only the hero field's dotted background and the fan's responsive geometry
 * / GSAP hooks stay in styles.css: the cards' resting transforms depend on
 * neighbouring card widths, and the intro drives --in-* / --j-* custom
 * properties directly. The class names below double as those hooks and as
 * the GSAP selectors in LandingScreen.
 */

import { Link } from "react-router";

const TILE_W = 330;
const TILE_H = 717;

/** Eight quiet plus marks scattered behind the headline (desktop only). */
const HERO_STARS = [
  "top-[168px] left-[11%] text-[15px]",
  "top-[232px] left-[29%] text-[11px] opacity-70",
  "top-[150px] right-[17%] text-[13px]",
  "top-[292px] right-[7%] text-[16px] opacity-80",
  "top-[362px] left-[5%] text-[12px] opacity-70",
  "top-[412px] right-[25%] text-[11px] opacity-60",
  "top-[104px] left-[43%] text-[10px] opacity-60",
  "top-[452px] left-[21%] text-[13px] opacity-60",
] as const;

const FAN_CARD_SHELL =
  "absolute top-0 left-1/2 m-0 overflow-hidden rounded-[20px] shadow-[0_28px_60px_rgba(8,6,5,0.38)]";
const FAN_CARD_IMAGE = "block h-full w-full object-cover object-[50%_15%]";

/* Card sizes follow the shared ~1.347 portrait aspect on desktop. The
   max-[] cutoffs sit one px above the legacy CSS breakpoints because CSS
   max-width is inclusive and Tailwind's max-[] query is strict, so both
   layers flip at the same viewport widths. */
const FAN_CENTER_SIZE =
  "fan-c0 z-[3] w-[var(--fan-c0w)] h-[calc(var(--fan-c0w)*1.347)] bg-[#00a3b4] max-[1150px]:h-[404px] max-[901px]:h-[323px] max-[641px]:h-[340px]";
const FAN_NEAR_SIZE =
  "w-[var(--fan-c1w)] h-[calc(var(--fan-c1w)*1.347)] max-[1150px]:w-[272px] max-[1150px]:h-[366px] max-[901px]:w-[200px] max-[901px]:h-[269px] max-[641px]:w-[146px] max-[641px]:h-[265px]";
const FAN_OUTER_SIZE =
  "w-[var(--fan-c3w)] h-[calc(var(--fan-c3w)*1.347)] max-[1150px]:hidden";

const FAN_CARDS: Array<{
  key: string;
  src: string;
  tone: string;
  size: string;
  eager?: boolean;
}> = [
  {
    key: "pop-01",
    src: "/landing/fan/pop-01.png",
    tone: "fan-c3 z-[1] bg-[#6c5ce7]",
    size: FAN_OUTER_SIZE,
  },
  {
    key: "bubble-01",
    src: "/landing/fan/bubble-01.png",
    tone: "fan-c1 z-[2] bg-[#fb6f92]",
    size: FAN_NEAR_SIZE,
  },
  {
    key: "bold-01",
    src: "/landing/fan/bold-01.png",
    tone: "fan-c0 z-[3] bg-[#00a3b4]",
    size: FAN_CENTER_SIZE,
    eager: true,
  },
  {
    key: "tint-01",
    src: "/landing/fan/tint-01.png",
    tone: "fan-c2 z-[2] bg-[#12a150]",
    size: FAN_NEAR_SIZE,
  },
  {
    key: "signal-01",
    src: "/landing/fan/signal-01.png",
    tone: "fan-c4 z-[1] bg-[#2f6bff]",
    size: FAN_OUTER_SIZE,
  },
];

export default function LandingHero() {
  return (
    <div className="hero-ref relative flex min-h-[calc(100svh+var(--hero-seam))] -mt-[var(--hero-nav-h)] flex-col overflow-hidden pt-[calc(var(--hero-nav-h)+36px)] pb-[var(--hero-seam)] text-center text-hero-fg">
      <div
        className="hero-stars pointer-events-none absolute inset-0 z-[1] font-light text-hero-star max-[641px]:hidden"
        aria-hidden="true"
      >
        {HERO_STARS.map((position) => (
          <span key={position} className={`absolute leading-none ${position}`}>
            +
          </span>
        ))}
      </div>

      <div className="relative z-[2] mx-auto max-w-[1200px] px-6">
        <span
          className="hero-eyebrow inline-flex items-center gap-2 text-[13.5px] font-semibold tracking-[0.01em] text-hero-fg-strong"
          aria-hidden="true"
        >
          <span className="inline-flex shrink-0">
            <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true" className="block">
              <rect width="16" height="16" rx="4" fill="#ffc700" />
              <path
                d="M8 3.2v9.6M3.8 5.6l8.4 4.8M12.2 5.6l-8.4 4.8"
                stroke="#171410"
                strokeWidth="1.7"
                strokeLinecap="round"
              />
            </svg>
          </span>
          Free forever — for the App Store &amp; Google Play
        </span>

        {/* The second line softens to 58% ink and opens with serif-italic
            "sell" (child utilities keep the plain <em> hook intact). */}
        <h1 className="mx-auto mt-6 mb-0 max-w-[1060px] text-balance font-display text-[clamp(36px,5.3vw,76px)] font-medium leading-[1.04] tracking-[-0.032em] text-hero-fg max-[641px]:mt-5 max-[641px]:text-[40px] max-[641px]:leading-[1.05]">
          <span className="block">Screenshots that</span>
          <span className="block text-hero-fg-soft [&_em]:font-hero-serif [&_em]:font-medium [&_em]:italic [&_em]:tracking-[-0.012em]">
            <em>sell</em> your app.
          </span>
        </h1>

        <p className="hero-sub mx-auto mt-5 mb-0 max-w-[620px] text-[19px] leading-[1.55] text-hero-muted max-[641px]:max-w-[520px] max-[641px]:text-[16.5px]">
          Add your phone screenshots, pick a template, then download one ZIP at the exact sizes
          the stores ask for.
        </p>
      </div>

      <span
        className="hero-sticker sticker-left absolute top-[276px] left-[max(18px,calc(50%_-_545px))] z-[3] inline-flex items-center rounded-full bg-hero-sticker-raw px-4 py-2 text-[13.5px] font-bold text-hero-sticker-ink shadow-[0_12px_26px_rgba(10,8,6,0.28)] [rotate:-3deg] max-[1150px]:hidden"
        aria-hidden="true"
      >
        Raw screenshot
        <svg
          className="pointer-events-none absolute top-[-14px] right-[-9px] h-[22px] w-[22px] overflow-visible text-hero-sticker-raw [transform:rotate(90deg)]"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            d="M5 3l14 7-6.2 1.8L10 18z"
            fill="currentColor"
            stroke="rgba(10, 8, 6, 0.35)"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span
        className="hero-sticker sticker-right absolute top-[372px] right-[max(18px,calc(50%_-_585px))] z-[3] inline-flex items-center rounded-full bg-hero-sticker-ready px-4 py-2 text-[13.5px] font-bold text-hero-sticker-ink shadow-[0_12px_26px_rgba(10,8,6,0.28)] [rotate:2deg] max-[1150px]:hidden"
        aria-hidden="true"
      >
        Store-ready
        <svg
          className="pointer-events-none absolute top-[-14px] left-[-9px] h-[22px] w-[22px] overflow-visible text-hero-sticker-ready [transform:rotate(-90deg)]"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            d="M5 3l14 7-6.2 1.8L10 18z"
            fill="currentColor"
            stroke="rgba(10, 8, 6, 0.35)"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </svg>
      </span>

      <div className="hero-fan relative z-[2] mx-auto mt-auto mb-0 h-[clamp(260px,40svh,480px)] w-full self-center max-[1150px]:h-[clamp(260px,40svh,380px)] max-[901px]:h-[clamp(240px,38svh,330px)] max-[641px]:h-[clamp(220px,38svh,320px)]">
        {FAN_CARDS.map((card) => (
          <figure
            key={card.key}
            className={`${FAN_CARD_SHELL} ${card.tone} ${card.size}`}
            aria-hidden="true"
          >
            <img
              src={card.src}
              width={TILE_W}
              height={TILE_H}
              alt=""
              loading={card.eager ? "eager" : "lazy"}
              decoding="async"
              className={FAN_CARD_IMAGE}
            />
          </figure>
        ))}

        <Link
          to="/build"
          className="fan-cta absolute top-[-18px] left-[calc(50%_+_var(--fan-c0w)/2_-_var(--fan-cta-inset))] z-[6] inline-flex min-h-11 items-center gap-[9px] rounded-full bg-hero-cta-bg py-1.5 pr-2 pl-[18px] text-[14.5px] font-bold whitespace-nowrap text-hero-cta-fg no-underline shadow-[0_14px_30px_rgba(8,6,5,0.35)] transition-colors hover:bg-[var(--accent)] hover:text-white max-[641px]:pl-3.5 max-[641px]:text-[13.5px]"
        >
          <span>Make screenshots</span>
          <span
            className="fan-cta-arrow inline-flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full bg-[var(--yellow)] text-[15px] font-extrabold text-ink"
            aria-hidden="true"
          >
            ↗
          </span>
        </Link>
      </div>
    </div>
  );
}
