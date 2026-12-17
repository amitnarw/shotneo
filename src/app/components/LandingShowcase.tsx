/**
 * Templates showcase — the landing page's second section.
 *
 * One composition modelled on the owner-supplied reference: centred serif
 * headline and subcopy, then a bottom-aligned five-column mosaic of
 * "folder tab" cards sharing one bottom line. The pill actions overlay the
 * top of the mosaic, centred in the gap between the two tall outer cards,
 * exactly as in the reference (the tall cards start at the button row).
 *
 * No images anywhere in the mosaic: the green stat card uses SVG chevrons,
 * the Air card is abstract phone/layout shapes, the Masthead card is a
 * type-specimen "Aa" with store-size data rows, and the lime card fans
 * abstract sheets over wave ribbons. Cards link to the builder or to the
 * sizes / FAQ sections.
 */

import { ArrowDown, ArrowUpRight, Heart, ShieldCheck } from "lucide-react";
import { Link } from "react-router";

/** Shown as the big stat on the green card. Keep in sync with
 *  TEMPLATES.length in src/core/templates/registry.ts — a landing test
 *  pins the two together so the count cannot drift. */
export const SHOWCASE_TEMPLATE_COUNT = 22;

/** Abstract phone/layout shapes for the Air (clean) card. Pure SVG. */
function CleanArt() {
  return (
    <svg
      className="showcase-clean-art pointer-events-none absolute inset-0 h-full w-full transition-transform duration-800 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03] motion-reduce:transition-none"
      viewBox="0 0 245 320"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <circle cx="208" cy="26" r="88" fill="rgba(216,243,106,0.13)" />
      <circle cx="24" cy="242" r="72" fill="rgba(213,222,217,0.08)" />
      {/* Ghost phone behind, tilted right. */}
      <g transform="rotate(-9 172 168)" opacity="0.8">
        <rect x="124" y="76" width="100" height="184" rx="18" fill="#1d241e" stroke="rgba(255,255,255,0.20)" strokeWidth="2" />
        <rect x="138" y="96" width="72" height="13" rx="6.5" fill="rgba(216,243,106,0.45)" />
        <rect x="138" y="120" width="52" height="8" rx="4" fill="rgba(255,255,255,0.28)" />
        <rect x="138" y="136" width="64" height="8" rx="4" fill="rgba(255,255,255,0.16)" />
        <rect x="138" y="164" width="72" height="46" rx="10" fill="rgba(255,255,255,0.07)" />
        <circle cx="152" cy="230" r="8" fill="rgba(255,255,255,0.20)" />
        <rect x="168" y="224" width="42" height="12" rx="6" fill="rgba(255,255,255,0.12)" />
      </g>
      {/* Main phone. */}
      <g transform="rotate(-3 104 162)">
        <rect x="38" y="54" width="130" height="198" rx="20" fill="#131816" stroke="rgba(255,255,255,0.30)" strokeWidth="2" />
        <circle cx="60" cy="82" r="10" fill="#d8f36a" />
        <rect x="78" y="74" width="58" height="9" rx="4.5" fill="rgba(255,255,255,0.80)" />
        <rect x="78" y="90" width="38" height="7" rx="3.5" fill="rgba(255,255,255,0.38)" />
        <rect x="56" y="116" width="94" height="10" rx="5" fill="rgba(255,255,255,0.16)" />
        <rect x="56" y="134" width="70" height="10" rx="5" fill="rgba(255,255,255,0.12)" />
        <rect x="56" y="146" width="94" height="52" rx="12" fill="rgba(216,243,106,0.12)" stroke="rgba(216,243,106,0.25)" />
        <polyline
          points="66,188 86,174 104,182 124,162 142,170"
          fill="none"
          stroke="#d8f36a"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="142" cy="170" r="4" fill="#d8f36a" />
        <rect x="56" y="214" width="94" height="17" rx="8.5" fill="rgba(255,255,255,0.10)" />
      </g>
      {/* Sparkle accents. */}
      <path d="M196 120 v14 M189 127 h14" stroke="#d8f36a" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/** Abstract fanned sheets for the lime card. Pure SVG, no previews. */
function SheetFan() {
  // Draw order: outer sheets first so the middle pair sits on top.
  const sheets = [
    { angle: -16, fill: "#fff6df", detail: "rgba(14,61,45,0.20)", accent: "rgba(110,165,35,0.38)" },
    { angle: 16, fill: "#fdfaf0", detail: "rgba(23,48,15,0.18)", accent: "rgba(110,165,35,0.42)" },
    { angle: -4.5, fill: "#0e3d2d", detail: "rgba(245,239,228,0.28)", accent: "rgba(216,243,106,0.55)" },
    { angle: 4.5, fill: "#d5ded9", detail: "rgba(27,29,24,0.20)", accent: "rgba(14,61,45,0.30)" },
  ];
  return (
    <svg className="showcase-sheet-fan pointer-events-none absolute top-[58px] left-1/2 h-[196px] w-[220px] -translate-x-1/2 overflow-visible" viewBox="0 0 220 224" aria-hidden="true">
      {sheets.map((sheet) => (
        <g key={sheet.angle} transform={`rotate(${sheet.angle} 110 214)`}>
          <rect
            x="64"
            y="46"
            width="92"
            height="168"
            rx="14"
            fill={sheet.fill}
            stroke="rgba(23,48,15,0.16)"
            strokeWidth="2"
          />
          <circle cx="110" cy="94" r="19" fill={sheet.accent} />
          <rect x="80" y="128" width="60" height="9" rx="4.5" fill={sheet.detail} />
          <rect x="88" y="145" width="44" height="9" rx="4.5" fill={sheet.detail} opacity="0.7" />
          <rect x="84" y="172" width="52" height="22" rx="11" fill={sheet.detail} opacity="0.55" />
        </g>
      ))}
    </svg>
  );
}

const SHOWCASE_BTN =
  "showcase-btn inline-flex min-h-[50px] items-center justify-center gap-2 rounded-full px-[26px] font-[Inter,var(--font-sans)] text-[15.5px] font-semibold no-underline transition-[transform,filter] duration-300 hover:-translate-y-px hover:brightness-[1.08] focus-visible:[outline:3px_solid_#9ecb2d] focus-visible:outline-offset-[3px] focus-visible:brightness-[1.07] motion-reduce:transition-none max-[640px]:min-h-12 max-[640px]:px-5 max-[640px]:text-[15px]";
const SHOWCASE_CARD =
  "showcase-card relative block w-[245px] no-underline transition-[transform,filter] duration-450 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-[5px] focus-visible:[outline:3px_solid_#9ecb2d] focus-visible:outline-offset-[3px] focus-visible:brightness-[1.07] motion-reduce:transition-none motion-reduce:hover:translate-y-0";
const SHOWCASE_CTA =
  "showcase-cta-bar mt-auto flex min-h-12 w-full items-center justify-between gap-2.5 rounded-full py-1.5 pr-[7px] pl-[18px] font-[Inter,var(--font-sans)] text-[14.5px] font-semibold";
const SHOWCASE_ARROW =
  "showcase-arrow inline-flex size-[34px] flex-none items-center justify-center rounded-full";

export default function LandingShowcase() {
  return (
    <section className="showcase" id="templates" aria-labelledby="showcase-heading">
      <div className="showcase-head landing-shell">
        <h2
          className="showcase-title m-0 font-hero-serif text-[clamp(30px,3.2vw,46px)] leading-[1.07] font-semibold tracking-[-0.01em] text-show-fg [font-stretch:100%]"
          id="showcase-heading"
          data-reveal
        >
          Pick a template.
        </h2>
        <p
          className="showcase-sub mx-auto mt-[22px] max-w-[860px] font-hero-serif text-[clamp(17px,1.5vw,20px)] leading-[1.45] font-medium text-show-muted max-[640px]:text-[15px]"
          data-reveal
        >
          Drop in your screenshots. Download the ZIP.
        </p>
      </div>

      {/* One stage: the actions overlay the top of the mosaic, centred in
          the gap between the tall outer cards (reference composition).
          On narrow screens the anchor unpins and actions sit above the
          horizontally scrolling track. */}
      <div className="showcase-stage relative">
        <div className="showcase-actions-anchor absolute top-[13px] left-1/2 z-[6] w-max max-w-[calc(100vw-48px)] -translate-x-1/2 max-[1100px]:static max-[1100px]:mx-6 max-[1100px]:mt-[26px] max-[1100px]:flex max-[1100px]:max-w-none max-[1100px]:translate-x-0 max-[1100px]:justify-center">
          <div className="showcase-actions flex flex-wrap justify-center gap-3" data-reveal>
            <Link
              to="/build"
              className={`${SHOWCASE_BTN} bg-show-primary-bg text-show-primary-fg`}
            >
              Make screenshots
            </Link>
            <a
              href="#how-it-works"
              className={`${SHOWCASE_BTN} bg-show-secondary-bg text-show-secondary-fg`}
            >
              <ArrowDown size={15} strokeWidth={2.4} aria-hidden="true" />
              How it works
            </a>
          </div>
        </div>

        <div
          className="showcase-track mx-auto mt-[22px] grid h-[470px] w-[1265px] grid-cols-[repeat(5,245px)] items-end gap-2.5 max-[1100px]:mx-0 max-[1100px]:mt-7 max-[1100px]:flex max-[1100px]:h-auto max-[1100px]:w-auto max-[1100px]:overflow-x-auto max-[1100px]:px-6 max-[1100px]:pt-3.5 max-[1100px]:pb-[22px] max-[1100px]:[scroll-snap-type:x_mandatory] max-[1100px]:[scrollbar-width:none] max-[1100px]:[&::-webkit-scrollbar]:hidden min-[1101px]:mr-0 min-[1101px]:mb-[calc(470px*var(--show-scale)-470px)] min-[1101px]:ml-[calc(50%-1265px/2)] min-[1101px]:mt-[22px] min-[1101px]:[--show-scale:calc(1030/1265)] min-[1101px]:[transform:scale(var(--show-scale))] min-[1101px]:[transform-origin:top_center]"
          data-reveal-group
        >
          {/* Column 1 — stat card over the privacy card. */}
          <div className="showcase-col flex h-full flex-col justify-end gap-2 max-[1100px]:h-auto max-[1100px]:flex-[0_0_245px] max-[1100px]:[scroll-snap-align:start]">
            <Link
              to="/build"
              className={`${SHOWCASE_CARD} tab-left-tall flex h-[350px] flex-col bg-[#0e3d2d] p-[90px_24px_16px] text-left text-[#f2f5e8]`}
              title="Browse templates in the builder"
            >
              <svg
                className="showcase-chevron pointer-events-none absolute top-2 -right-2 w-[232px] [&_path]:[stroke-linecap:round] [&_path]:[stroke-linejoin:round] [&_path]:[stroke-width:9] [&_path]:fill-none [&_path]:stroke-[rgba(216,243,106,0.38)]"
                viewBox="0 0 220 120"
                aria-hidden="true"
              >
                <path d="M-10 78 L45 40 L100 78 L155 40 L210 78 L265 40" />
                <path d="M-10 52 L45 14 L100 52 L155 14 L210 52 L265 14" opacity="0.6" />
                <path d="M-10 104 L45 66 L100 104 L155 66 L210 104 L265 66" opacity="0.35" />
              </svg>
              <span className="relative font-hero-serif text-[76px] leading-none font-semibold tracking-[-0.01em]">
                <span className="showcase-stat">{SHOWCASE_TEMPLATE_COUNT}</span>
              </span>
              <span className="showcase-stat-copy relative mt-4 font-hero-serif text-[17px] leading-[1.38] font-medium text-[rgba(242,245,232,0.86)]">
                templates for every kind of app — clean, bold, editorial and playful.
              </span>
              <span className={`${SHOWCASE_CTA} bg-white/10 text-[#eef3e4]`}>
                <span>Browse templates</span>
                <span
                  className={`${SHOWCASE_ARROW} bg-[#d8f36a] text-[#0e3d2d]`}
                  aria-hidden="true"
                >
                  <ArrowUpRight size={17} strokeWidth={2.4} />
                </span>
              </span>
            </Link>
            <div className="showcase-card showcase-card-short showcase-card-short-left flex h-28 items-center gap-3.5 rounded-3xl bg-[#1c1d1b] p-[22px_24px] text-left text-white dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.10)]">
              <ShieldCheck
                className="showcase-short-icon flex-none text-white"
                size={32}
                strokeWidth={1.7}
                aria-hidden="true"
              />
              <span className="showcase-short-text font-hero-serif text-xl leading-[1.2] font-semibold [&_span]:block [&_span]:whitespace-nowrap">
                <span>Nothing leaves</span>
                <span>this tab.</span>
              </span>
            </div>
          </div>

          {/* Column 2 — Air: abstract layout shapes, no image. */}
          <div className="showcase-col flex h-full flex-col justify-end gap-2 max-[1100px]:h-auto max-[1100px]:flex-[0_0_245px] max-[1100px]:[scroll-snap-align:start]">
            <Link
              to="/build"
              className={`${SHOWCASE_CARD} showcase-card-clean tab-left-photo group flex h-80 flex-col bg-[linear-gradient(165deg,#26302a_0%,#101210_62%)] p-[34px_22px_20px] text-left text-white`}
              title="Open the builder"
            >
              <CleanArt />
              <span
                className="showcase-card-shade pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,rgba(5,8,6,0.36),transparent_32%,transparent_50%,rgba(5,8,6,0.88))]"
                aria-hidden="true"
              />
              <span className="showcase-card-label relative font-[Inter,var(--font-sans)] text-[13.5px] font-semibold text-white [text-shadow:0_1px_10px_rgba(0,0,0,0.45)]">
                In the builder
              </span>
              <span className="showcase-card-title relative mt-auto font-hero-serif text-[25px] leading-[1.14] font-semibold text-white [text-shadow:0_2px_14px_rgba(0,0,0,0.40)]">
                <span className="block">Add your shots.</span>
              </span>
            </Link>
          </div>

          {/* Column 3 — the ZIP, bottom-aligned. */}
          <div className="showcase-col flex h-full flex-col justify-end gap-2 max-[1100px]:h-auto max-[1100px]:flex-[0_0_245px] max-[1100px]:[scroll-snap-align:start]">
            <a
              href="#sizes"
              className={`${SHOWCASE_CARD} showcase-card-center flex h-[210px] flex-col rounded-3xl bg-[#d5ded9] p-[24px_18px_14px] text-center text-[#1b1d18]`}
            >
              <span className="showcase-center-title mt-3.5 font-hero-serif text-[27px] leading-[1.18] font-semibold [&_span]:block">
                <span>All store sizes</span>
                <span>in one ZIP</span>
              </span>
              <span className={`${SHOWCASE_CTA} bg-[rgba(27,29,24,0.09)] text-left text-[#1b1d18]`}>
                <span>See included sizes</span>
                <span
                  className={`${SHOWCASE_ARROW} bg-[#1c1d1b] text-white`}
                  aria-hidden="true"
                >
                  <ArrowUpRight size={17} strokeWidth={2.4} />
                </span>
              </span>
            </a>
          </div>

          {/* Column 4 — Masthead: type specimen + size data, no image. */}
          <div className="showcase-col flex h-full flex-col justify-end gap-2 max-[1100px]:h-auto max-[1100px]:flex-[0_0_245px] max-[1100px]:[scroll-snap-align:start]">
            <Link
              to="/build"
              className={`${SHOWCASE_CARD} showcase-card-data tab-left-photo flex h-80 flex-col bg-[linear-gradient(160deg,#20231d_0%,#111310_65%)] p-[34px_22px_20px] text-left text-white`}
              title="Masthead — open the builder"
            >
              <span
                className="showcase-card-shade pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,rgba(5,8,6,0.36),transparent_32%,transparent_50%,rgba(5,8,6,0.88))]"
                aria-hidden="true"
              />
              <span className="showcase-card-label relative font-[Inter,var(--font-sans)] text-[13.5px] font-semibold text-white [text-shadow:0_1px_10px_rgba(0,0,0,0.45)]">
                Template · Masthead
              </span>
              <span
                className="showcase-aa mt-2.5 font-hero-serif text-[58px] leading-none font-semibold tracking-[-0.01em] text-[#f5efe4]"
                aria-hidden="true"
              >
                A<em className="text-[#d8f36a] italic">a</em>
              </span>
              <span
                className="showcase-spec-rows mt-3.5 flex flex-col [&>span]:flex [&>span]:items-baseline [&>span]:justify-between [&>span]:gap-3 [&>span]:border-t [&>span]:border-white/[0.13] [&>span]:py-[3px] [&>span]:font-[Inter,var(--font-sans)] [&>span]:text-[11px] [&>span]:font-semibold [&>span]:uppercase [&>span]:tracking-[0.14em] [&>span]:text-white/55 [&>span:last-child]:border-b [&_b]:font-semibold [&_i]:text-[#e9e4d2] [&_i]:not-italic [&_i]:tracking-[0.04em]"
                aria-hidden="true"
              >
                <span>
                  <b>iPhone</b>
                  <i>1179×2556</i>
                </span>
                <span>
                  <b>Android</b>
                  <i>1080×1920</i>
                </span>
                <span>
                  <b>Play</b>
                  <i>1024×500</i>
                </span>
              </span>
              <span className="showcase-card-title relative mt-auto pt-3 font-hero-serif text-[23px] leading-[1.14] font-semibold text-white [text-shadow:0_2px_14px_rgba(0,0,0,0.40)]">
                <span className="block">Big headlines that</span>
                <span className="block">make your app</span>
                <span className="block">stand out.</span>
              </span>
            </Link>
          </div>

          {/* Column 5 — abstract sheet fan over the help card. */}
          <div className="showcase-col flex h-full flex-col justify-end gap-2 max-[1100px]:h-auto max-[1100px]:flex-[0_0_245px] max-[1100px]:[scroll-snap-align:start]">
            <a
              href="#good-to-know"
              className={`${SHOWCASE_CARD} showcase-card-fan tab-right-lime flex h-[350px] flex-col bg-[linear-gradient(160deg,#d8f79e_0%,#c9ef8d_55%,#b9e574_100%)] p-[18px_16px_16px] text-left text-[#17300f]`}
              title="Free forever — see what's included"
            >
              <svg
                className="showcase-waves pointer-events-none absolute inset-0 h-full w-full"
                viewBox="0 0 245 350"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path d="M0 66 C70 40 150 92 245 58 L245 96 C150 130 70 78 0 104 Z" fill="rgba(110,165,35,0.30)" />
                <path d="M0 128 C70 102 150 154 245 120 L245 158 C150 192 70 140 0 166 Z" fill="rgba(110,165,35,0.24)" />
                <path d="M0 196 C70 170 150 222 245 188 L245 226 C150 260 70 208 0 234 Z" fill="rgba(255,255,255,0.28)" />
                <path d="M0 268 C70 242 150 294 245 260 L245 298 C150 332 70 280 0 306 Z" fill="rgba(110,165,35,0.20)" />
              </svg>
              <span className="showcase-lime-title relative z-[2] px-2 pt-1 font-hero-serif text-[27px] leading-[1.15] font-semibold text-[#17300f]">
                Free forever.
              </span>
              <SheetFan />
              <span className={`${SHOWCASE_CTA} relative z-[2] bg-[rgba(23,48,15,0.16)] text-[#17300f]`}>
                <span>See what's included</span>
                <span
                  className={`${SHOWCASE_ARROW} bg-[#1c1d1b] text-[#d8f36a]`}
                  aria-hidden="true"
                >
                  <ArrowUpRight size={17} strokeWidth={2.4} />
                </span>
              </span>
            </a>
            <a
              href="#faq"
              className="showcase-card showcase-card-short showcase-card-short-right flex h-28 items-center gap-3.5 rounded-3xl bg-[#1c1d1b] p-[22px_24px] text-left text-white dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.10)]"
            >
              <Heart
                className="showcase-short-icon showcase-short-heart flex-none text-[#d8f36a]"
                size={30}
                strokeWidth={1.8}
                aria-hidden="true"
              />
              <span className="showcase-short-text font-hero-serif text-xl leading-[1.2] font-semibold [&_span]:block [&_span]:whitespace-nowrap">
                <span>Help when you</span>
                <span>need it.</span>
              </span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
