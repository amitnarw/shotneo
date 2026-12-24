/**
 * Landing footer — shotneo's footer.
 *
 * Every brand string lives in the FOOTER CONFIG block below so a copy change
 * stays in one place. The brand mark mirrors public/favicon.svg.
 *
 * Link destinations: every href points at a real route (/build, /validate,
 * /privacy, /terms, /legal/device-frames) or landing section (#templates,
 * #how-it-works, #sizes, #faq). No placeholders.
 */
import { Link } from "react-router";
import DottedGlowBackground from "./DottedGlowBackground";

/* -------------------------------------------------- FOOTER CONFIG */
const BRAND = {
  name: "shotneo",
  wordmarkSuffix: ".", // accent dot, matching the header wordmark
  taglineLine1: "Screenshots that sell",
  taglineLine2: "your app.",
  copyright: "© 2026 shotneo. All rights reserved.",
  watermark: "shotneo",
} as const;

/* Every destination below exists today: builder/validator routes, landing
   sections and the legal pages. No placeholders, no stale reference links. */
const LINK_GROUPS: Array<{
  title: string;
  links: Array<{ label: string; href: string }>;
}> = [
  {
    title: "Make",
    links: [
      { label: "Make screenshots", href: "/build" },
      { label: "Check sizes", href: "/validate" },
      { label: "Templates", href: "#templates" },
    ],
  },
  {
    title: "Learn",
    links: [
      { label: "How it works", href: "#how-it-works" },
      { label: "Store sizes", href: "#sizes" },
      { label: "FAQ", href: "#faq" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy", href: "/privacy" },
      { label: "Terms", href: "/terms" },
      { label: "Device frames", href: "/legal/device-frames" },
    ],
  },
];
/* ---------------------------------------------- end FOOTER CONFIG */

/** shotneo mark: the rounded dark tile holding the light screen and its two
 *  status dots (same geometry as public/favicon.svg, scaled to fit the box). */
function BrandMark({ className, id }: { className: string; id: string }) {
  return (
    <svg className={className} viewBox="0 0 34 34" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f3f3f0" />
          <stop offset="100%" stopColor="#d9d9d2" />
        </linearGradient>
      </defs>
      <g transform="translate(-6.1 -6.1) scale(1.45)">
        <rect
          x="6"
          y="6"
          width="20"
          height="20"
          rx="6"
          fill="#101016"
          stroke="rgba(255,255,255,0.24)"
          strokeWidth="0.5"
        />
        <rect x="7.5" y="7.5" width="17" height="15" rx="3" fill={`url(#${id})`} />
        <circle cx="22" cy="10.5" r="1.25" fill="#7c6cf0" />
        <circle cx="26" cy="10.5" r="0.9" fill="#101016" />
      </g>
    </svg>
  );
}

const FOOTER_LINK =
  "inline-flex min-h-[2.67cqw] items-center text-[1.48cqw] leading-[1.15] font-medium text-ink no-underline hover:underline hover:underline-offset-4 focus-visible:[outline:3px_solid_#171410] focus-visible:outline-offset-2 max-[900px]:min-h-6.75 max-[900px]:text-[15px]";

export default function LandingFooter() {
  return (
    <footer className="landing-footer relative overflow-hidden pt-16 font-[Inter,var(--font-sans)] max-[560px]:pt-13">
      <div className="landing-shell @container">
        <div className="lf-cards relative z-1 grid grid-cols-[32%_1fr] gap-[1.2cqw] max-[900px]:grid-cols-1 max-[900px]:gap-3">
          <div className="lf-brand-card relative flex flex-col overflow-hidden rounded-[2cqw] bg-[radial-gradient(120%_80%_at_100%_100%,#1a5cff_0%,rgba(26,92,255,0)_60%),linear-gradient(160deg,#0b0b0d_0%,#0c1638_55%,#0a4bff_120%)] p-[2.2cqw_2cqw_1.8cqw] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_24px_48px_-24px_rgba(10,75,255,0.45)] [--glow-dot:rgba(255,255,255,0.42)] [--glow-hi:#7da9ff] max-[900px]:min-h-[230px] max-[900px]:rounded-[20px] max-[900px]:p-[22px_20px_18px]">
            {/* Ambient dotted-glow layer behind the brand content (see
                DottedGlowBackground). Tokens live on .lf-brand-card. */}
            <DottedGlowBackground
              className="lf-brand-glow z-0 [-webkit-mask-image:radial-gradient(ellipse_95%_75%_at_32%_34%,#000_0%,#000_42%,transparent_74%)] mask-[radial-gradient(ellipse_95%_75%_at_32%_34%,#000_0%,#000_42%,transparent_74%)]"
              gap={11}
              radius={1.4}
              opacity={0.55}
              backgroundOpacity={0}
              colorVar="--glow-dot"
              glowColorVar="--glow-hi"
              speedMin={0.18}
              speedMax={0.6}
              speedScale={1}
            />
            <p className="lf-brand-row relative z-1 m-0 flex items-center gap-[0.9cqw] max-[900px]:gap-2.25">
              <BrandMark
                id="lf-brand-mark-screen"
                className="lf-brand-mark h-[2.97cqw] w-[2.97cqw] flex-none max-[900px]:h-7.5 max-[900px]:w-7.5"
              />
              <span className="lf-word font-display text-[3.06cqw] leading-none font-semibold tracking-[-0.015em] max-[900px]:text-[31px]">
                {BRAND.name}
                {BRAND.wordmarkSuffix && (
                  <span className="lf-word-dot text-tape" aria-hidden="true">
                    {BRAND.wordmarkSuffix}
                  </span>
                )}
              </span>
            </p>
            <p className="lf-tagline relative z-1 m-0 mt-auto text-[1.98cqw] leading-[1.3] font-semibold tracking-[-0.005em] max-[900px]:text-[20px]">
              {BRAND.taglineLine1}
              <br />
              <span className="text-[rgba(174,205,246,0.85)]">{BRAND.taglineLine2}</span>
            </p>
          </div>

          <div className="lf-link-card relative flex flex-col rounded-[2cqw] bg-[#f4f4f3] p-[2.37cqw_2.57cqw_1.78cqw] text-ink max-[900px]:min-h-0 max-[900px]:rounded-[20px] max-[900px]:p-[24px_26px_18px]">
            <span
              className="lf-badge absolute top-[-3.2cqw] right-[3cqw] z-3 grid aspect-square w-[14cqw] place-items-center rounded-[27%] bg-[linear-gradient(145deg,#cfeaff_0%,#4aa8f5_32%,#1473dc_68%,#0a4cb0_100%)] shadow-[inset_0_3px_6px_rgba(255,255,255,0.65),inset_0_-10px_18px_rgba(4,40,90,0.35),0_10px_24px_rgba(10,50,110,0.35)] animate-[lf-badge-float_5s_ease-in-out_infinite_alternate] after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:bg-[radial-gradient(130%_100%_at_40%_25%,rgba(255,255,255,0.25),rgba(255,255,255,0)_70%),linear-gradient(158deg,rgba(255,255,255,0.2),transparent_46%)] motion-reduce:animate-none motion-reduce:transform-[rotate(11deg)] max-[900px]:-top-8 max-[900px]:right-6.5 max-[900px]:w-27.5 max-[560px]:-top-6.5 max-[560px]:right-3.5 max-[560px]:w-21.5"
              aria-hidden="true"
            >
              <BrandMark
                id="lf-badge-mark-screen"
                className="lf-badge-mark h-[78%] w-[78%] filter-[drop-shadow(0_3px_4px_rgba(8,52,110,0.28))]"
              />
            </span>

            <div className="lf-cols grid grid-cols-2 gap-x-7 gap-y-5 min-[901px]:flex min-[901px]:flex-wrap min-[901px]:gap-[1.19cqw_4.5cqw]">
              {LINK_GROUPS.map((group) => (
                <nav key={group.title} aria-label={group.title}>
                  <h3 className="lf-col-title m-0 mb-[0.55cqw] text-[1.02cqw] leading-none font-semibold tracking-[0.14em] text-[#8f8a7d] uppercase max-[900px]:mb-1.75 max-[900px]:text-[11px]">
                    {group.title}
                  </h3>
                  <ul className="m-0 flex list-none flex-col gap-0 p-0 leading-[1.15]">
                    {group.links.map((link) =>
                      link.href.startsWith("/") ? (
                        <li key={link.label} className="m-0 leading-[1.15]">
                          <Link to={link.href} className={FOOTER_LINK}>{link.label}</Link>
                        </li>
                      ) : (
                        <li key={link.label} className="m-0 leading-[1.15]">
                          <a href={link.href} className={FOOTER_LINK}>
                            {link.label}
                          </a>
                        </li>
                      ),
                    )}
                  </ul>
                </nav>
              ))}
            </div>

            <div className="lf-card-bottom mt-auto flex flex-wrap items-end justify-between gap-[1.58cqw_2.37cqw] pt-[1.98cqw] max-[900px]:gap-[16px_24px] max-[900px]:pt-5 max-[560px]:flex-col max-[560px]:items-stretch">
              <p className="lf-copy m-0 text-[1.09cqw] text-[#8f8a7d] max-[900px]:text-[11px]">{BRAND.copyright}</p>
            </div>
          </div>
        </div>

        <div className="lf-watermark pointer-events-none relative z-0 mt-[-1cqw] h-[12.85cqw] overflow-hidden" aria-hidden="true">
          <span className="block text-center font-display text-[26cqw] leading-[0.68] font-semibold tracking-[-0.03em] whitespace-nowrap text-[rgba(23,20,16,0.06)] select-none transform-[translateY(4%)] dark:text-[rgba(255,255,255,0.07)]">{BRAND.watermark}</span>
        </div>
      </div>
    </footer>
  );
}
