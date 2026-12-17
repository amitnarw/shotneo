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
import { SHOWCASE_TEMPLATE_COUNT } from "./LandingShowcase";

export type HeroVariant = "current" | "cover" | "proof" | "diptych";

const TILE_W = 330;
const TILE_H = 717;

const HEADLINE_TOP = "block font-bold";
const HEADLINE_BOTTOM =
  "block font-light text-hero-sell [&_em]:font-hero-serif [&_em]:font-light [&_em]:italic [&_em]:tracking-[-0.012em]";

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

/** Two existing fan renders reused as round template proof beside the count. */
const HERO_PROOF_THUMBS = [
  "/landing/fan/bold-01.png",
  "/landing/fan/pop-01.png",
] as const;

/** "22 templates" pill + two overlapping template previews. Decorative:
 *  aria-hidden and non-interactive so the heading still reads as one phrase. */
function HeroProof() {
  return (
    <span
      className="ml-[0.26em] inline-flex translate-y-[0.05em] items-center align-middle max-[641px]:hidden"
      aria-hidden="true"
    >
      <span className="inline-flex h-[0.56em] items-center rounded-full bg-hero-fg px-[0.17em] shadow-[0_2px_0_rgba(8,6,5,0.10)]">
        <span className="text-[0.27em] leading-none font-bold tracking-[-0.01em] whitespace-nowrap text-hero-bg">
          {SHOWCASE_TEMPLATE_COUNT} templates
        </span>
      </span>
      <span className="ml-[-0.1em] inline-flex items-center">
        {HERO_PROOF_THUMBS.map((src, index) => (
          <img
            key={src}
            src={src}
            alt=""
            width={TILE_W}
            height={TILE_H}
            loading="eager"
            decoding="async"
            className={`h-[0.88em] w-[0.88em] rounded-full border-[3px] border-hero-bg object-cover object-top shadow-[0_3px_10px_rgba(8,6,5,0.24)] ${
              index === 0 ? "" : "-ml-[0.26em]"
            }`}
          />
        ))}
      </span>
    </span>
  );
}

/** Tilted cursor card that sits between "sell" and "your app." — an
 *  illustration of exporting the ZIP, not another interactive CTA. */
function HeroExportTile() {
  return (
    <span
      className="mx-[0.14em] inline-flex h-[1.08em] w-[0.92em] shrink-0 -translate-y-[0.04em] flex-col items-center justify-center gap-[0.06em] rounded-[0.16em] border border-[rgba(23,20,16,0.08)] bg-[#fffdf8] align-middle text-ink shadow-[0_0.06em_0_rgba(8,6,5,0.10),0_0.16em_0.3em_rgba(8,6,5,0.20)] [rotate:-4deg]"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 24 24"
        className="block h-[0.34em] w-[0.34em] [transform:rotate(-6deg)]"
        aria-hidden="true"
        focusable="false"
      >
        <path d="M5 3l14 7-6.2 1.8L10 18z" fill="currentColor" />
      </svg>
      <span className="font-display text-[0.2em] leading-none font-extrabold tracking-[0.05em] uppercase">
        EXPORT
      </span>
    </span>
  );
}

/** Cover Story: slim editorial contents rail between the two headline lines. */
function CoverRail() {
  return (
    <span
      className="hero-rail mx-auto my-[10px] flex w-fit max-w-full items-center justify-center gap-[9px] max-[641px]:my-[2px] max-[641px]:gap-[7px]"
      aria-hidden="true"
    >
      <span className="flex shrink-0 items-center -space-x-[7px] max-[641px]:hidden">
        <img
          src="/landing/fan/bold-01.png"
          alt=""
          width={TILE_W}
          height={TILE_H}
          loading="eager"
          decoding="async"
          className="h-[38px] w-[29px] rounded-[6px] border-2 border-hero-bg object-cover object-top shadow-[0_4px_12px_rgba(8,6,5,0.18)] [rotate:-7deg]"
        />
        <img
          src="/landing/fan/pop-01.png"
          alt=""
          width={TILE_W}
          height={TILE_H}
          loading="eager"
          decoding="async"
          className="h-[38px] w-[29px] rounded-[6px] border-2 border-hero-bg object-cover object-top shadow-[0_4px_12px_rgba(8,6,5,0.18)] [rotate:5deg]"
        />
      </span>
      <span className="text-[12.5px] leading-none font-semibold tracking-[0.005em] whitespace-nowrap text-hero-fg-strong">
        {SHOWCASE_TEMPLATE_COUNT} templates
      </span>
      <span className="size-[4px] shrink-0 rounded-full bg-hero-sell" />
      <span className="text-[12.5px] leading-none font-medium tracking-[0.005em] whitespace-nowrap text-hero-muted max-[641px]:hidden">
        Exact store sizes
      </span>
      <span className="size-[4px] shrink-0 rounded-full bg-hero-sell max-[641px]:hidden" />
      <span className="text-[12.5px] leading-none font-medium tracking-[0.005em] whitespace-nowrap text-hero-muted">
        1 ZIP
      </span>
    </span>
  );
}

/** Three portrait template cards fanned like a tiny poster stack. */
function ProofFanCards({ compact = false }: { compact?: boolean }) {
  const shell = compact
    ? "h-[52px] w-[39px] rounded-[6px]"
    : "h-[0.86em] w-[0.64em] rounded-[0.1em]";
  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center ${
        compact ? "h-[58px] w-[106px]" : "h-[0.9em] w-[1.56em]"
      }`}
      aria-hidden="true"
    >
      <img
        src="/landing/fan/tint-01.png"
        alt=""
        width={TILE_W}
        height={TILE_H}
        loading="eager"
        decoding="async"
        className={`absolute top-1/2 left-1/2 z-[1] -translate-x-[88%] -translate-y-1/2 border-[3px] border-hero-bg object-cover object-top shadow-[0_8px_18px_rgba(8,6,5,0.24)] [rotate:-9deg] ${shell}`}
      />
      <img
        src="/landing/fan/pop-01.png"
        alt=""
        width={TILE_W}
        height={TILE_H}
        loading="eager"
        decoding="async"
        className={`absolute top-1/2 left-1/2 z-[2] -translate-y-1/2 translate-x-0 border-[3px] border-hero-bg object-cover object-top shadow-[0_8px_18px_rgba(8,6,5,0.24)] [rotate:9deg] ${shell}`}
      />
      <img
        src="/landing/fan/bold-01.png"
        alt=""
        width={TILE_W}
        height={TILE_H}
        loading="eager"
        decoding="async"
        className={`absolute top-1/2 left-1/2 z-[3] -translate-x-1/2 -translate-y-1/2 border-[3px] border-hero-bg object-cover object-top shadow-[0_10px_22px_rgba(8,6,5,0.28)] ${shell}`}
      />
    </span>
  );
}

/** A full stop with a download arrow cut into it, so export lives at the
 *  punctuation instead of interrupting the sentence as a fake button. */
function DownloadPeriod() {
  return (
    <>
      <span className="sr-only">.</span>
      <span
        className="ml-[0.1em] inline-flex size-[0.28em] items-center justify-center rounded-full bg-hero-fg align-baseline text-hero-bg shadow-[0_0.04em_0.1em_rgba(8,6,5,0.18)]"
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 12 12"
          className="block size-[0.15em]"
          aria-hidden="true"
          focusable="false"
        >
          <path
            d="M6 1.5v7.4M2.8 5.9 6 9.2l3.2-3.3"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
    </>
  );
}

/** Before / After: raw capture and finished render shown as a tiny diptych. */
function DiptychVignette() {
  return (
    <span
      className="hero-vignette mx-auto my-[7px] flex w-fit max-w-full items-center justify-center gap-[11px] max-[641px]:my-[5px] max-[641px]:gap-[8px]"
      aria-hidden="true"
    >
      <img
        src="/landing/transform/raw-today.webp"
        alt=""
        width={540}
        height={1170}
        loading="eager"
        decoding="async"
        className="h-[64px] w-[45px] rounded-[8px] border-[3px] border-hero-bg object-cover object-top shadow-[0_10px_22px_rgba(8,6,5,0.22)] [rotate:-5deg] max-[641px]:h-[46px] max-[641px]:w-[32px] max-[641px]:rounded-[6px] max-[641px]:border-2"
      />
      <svg
        viewBox="0 0 38 20"
        className="h-[20px] w-[38px] shrink-0 text-hero-sell max-[641px]:h-[15px] max-[641px]:w-[28px]"
        aria-hidden="true"
        focusable="false"
      >
        <path
          d="M2 13.5C8.5 4.5 20.5 2.5 31 9.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M26.5 3.2 32 9.7l-8.5.9"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <img
        src="/landing/transform/play-bold-01.webp"
        alt=""
        width={540}
        height={960}
        loading="eager"
        decoding="async"
        className="h-[68px] w-[48px] rounded-[8px] border-[3px] border-hero-bg object-cover object-top shadow-[0_12px_24px_rgba(8,6,5,0.26)] [rotate:4deg] max-[641px]:h-[49px] max-[641px]:w-[34px] max-[641px]:rounded-[6px] max-[641px]:border-2"
      />
      <span className="ml-[6px] flex flex-col items-start gap-[4px] text-left max-[641px]:ml-[2px] max-[641px]:gap-[3px]">
        <span className="text-[12.5px] leading-none font-semibold tracking-[0.005em] whitespace-nowrap text-hero-fg-strong max-[641px]:text-[11px]">
          {SHOWCASE_TEMPLATE_COUNT} templates
        </span>
        <span className="h-px w-[20px] bg-[color-mix(in_srgb,var(--hero-fg)_22%,transparent)]" />
        <span className="text-[11.5px] leading-none font-medium tracking-[0.005em] whitespace-nowrap text-hero-muted max-[641px]:text-[10.5px]">
          1 ZIP · exact sizes
        </span>
      </span>
    </span>
  );
}

export default function LandingHero({ variant = "current" }: { variant?: HeroVariant } = {}) {
  const isContender = variant !== "current";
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

        {/* Line one is bold ink; line two is light orange and opens with
            serif-italic "sell" (child utilities keep the plain <em> hook
            intact). The variant only changes what sits beside or between
            those two lines. */}
        <h1
          className={`mx-auto ${
            isContender ? "mt-5" : "mt-6"
          } mb-0 max-w-[1060px] text-balance font-display text-[clamp(36px,5.3vw,76px)] leading-[1.04] tracking-[-0.032em] text-hero-fg max-[641px]:mt-5 max-[641px]:text-[40px] max-[641px]:leading-[1.05]`}
        >
          {variant === "cover" ? (
            <>
              <span className={HEADLINE_TOP}>Screenshots that</span>
              <CoverRail />
              <span className={HEADLINE_BOTTOM}>
                <em>sell</em> your app.
              </span>
            </>
          ) : variant === "proof" ? (
            <>
              <span className={HEADLINE_TOP}>
                Screenshots that{" "}
                <span
                  className="ml-[0.1em] inline-flex translate-y-[0.02em] items-center gap-[0.34em] align-middle max-[641px]:hidden"
                  aria-hidden="true"
                >
                  <ProofFanCards />
                  <span className="font-hand text-[clamp(15px,1.5vw,22px)] leading-none font-semibold tracking-[0.01em] whitespace-nowrap text-hero-fg-strong [rotate:-3deg]">
                    {SHOWCASE_TEMPLATE_COUNT} templates
                  </span>
                </span>
              </span>{" "}
              <span
                className="my-[10px] hidden items-center justify-center gap-3 max-[641px]:flex"
                aria-hidden="true"
              >
                <ProofFanCards compact />
                <span className="font-hand text-[21px] leading-none font-semibold tracking-[0.01em] text-hero-fg-strong [rotate:-3deg]">
                  {SHOWCASE_TEMPLATE_COUNT} templates
                </span>
              </span>{" "}
              <span className={HEADLINE_BOTTOM}>
                <em>sell</em> your app
                <DownloadPeriod />
              </span>
            </>
          ) : variant === "diptych" ? (
            <>
              <span className={HEADLINE_TOP}>Screenshots that</span>
              <DiptychVignette />
              <span className={HEADLINE_BOTTOM}>
                <em>sell</em> your app.
              </span>
            </>
          ) : (
            <>
              <span className="block font-bold">
                Screenshots that <HeroProof />
              </span>{" "}
              <span className="block font-light text-hero-sell [&_em]:font-hero-serif [&_em]:font-light [&_em]:italic [&_em]:tracking-[-0.012em]">
                <em>sell</em> <HeroExportTile /> <span>your app.</span>
              </span>
            </>
          )}
        </h1>

        <p
          className={`hero-sub mx-auto ${
            isContender ? "mt-4" : "mt-5"
          } mb-0 max-w-[620px] text-[19px] leading-[1.55] text-hero-muted max-[641px]:max-w-[520px] max-[641px]:text-[16.5px]`}
        >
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
