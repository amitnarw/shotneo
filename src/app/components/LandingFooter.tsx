/**
 * Landing footer — a literal clone of the reference design (Kresna), built
 * first and rebranded later.
 *
 * EVERYTHING that changes when this gets rebranded lives in the FOOTER
 * CONFIG block below: brand name, logo/badge glyphs, tagline, link labels
 * and hrefs, socials, subscribe copy, copyright and watermark text. Swap
 * those (and the two glyph components) and the layout stays untouched.
 *
 * Link destinations: anchors/routes that exist today are wired to the real
 * sections (#how-it-works, #templates, #faq, /terms, /privacy). Labels
 * with no page yet (Pricing, Testimonials, Blog, About) point at the nearest
 * real section for now and are marked TODO — repoint them here when those
 * pages exist. Social hrefs are placeholders until the profiles are linked.
 * Subscribe is client-only (no endpoint): it validates and confirms in
 * place, sending nothing anywhere.
 */
import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import DottedGlowBackground from "./DottedGlowBackground";

/* -------------------------------------------------- FOOTER CONFIG (rebrand here)
   TODO(rebrand): every string below. `href: "#"` = placeholder (clicks are
   neutralised in the render below); fill in real destinations here.        */
const BRAND = {
  name: "Kresna",
  wordmarkSuffix: "", // render a "."-style suffix only if the brand has one
  taglineLine1: "Smarter sales automation,",
  taglineLine2: "powered by AI.",
  stayInTouch: "Stay in touch!",
  subscribeLine1: "AI moves fast.",
  subscribeLine2: "Stay ahead with Kresna.",
  emailPlaceholder: "Enter email address",
  subscribeButton: "Subscribe",
  subscribeDone: "Thanks — you’re on the list.",
  copyright: "© 2025 Kresna. All rights reserved.",
  watermark: "Kresna",
  badgeCaption: "Feeling dusty?",
} as const;

const NAV_LINKS: Array<{ label: string; href: string }> = [
  { label: "How it works", href: "#how-it-works" },
  { label: "Features", href: "#templates" },
  { label: "Pricing", href: "#faq" }, // TODO(rebrand): real pricing page
  { label: "Testimonials", href: "#templates" }, // TODO(rebrand): real testimonials section
  { label: "FAQ", href: "#faq" },
];

const COMPANY_LINKS: Array<{ label: string; href: string }> = [
  { label: "Blog", href: "#" }, // TODO(rebrand): blog index
  { label: "About", href: "#how-it-works" }, // TODO(rebrand): about page
  { label: "Terms and Condition", href: "/terms" },
  { label: "Privacy Policy", href: "/privacy" },
];

const COLUMN_TITLES = { nav: "Navigation", company: "Company" } as const;

/* Real profile URLs slot in here. */
const SOCIALS: Array<{ label: string; href: string; path: string }> = [
  {
    label: "Discord",
    href: "#",
    path: "M20.317 4.37a19.79 19.79 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128c.126-.094.252-.192.372-.291a.074.074 0 0 1 .078-.01c3.928 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .079.01c.12.099.246.198.373.292a.077.077 0 0 1-.006.127 12.3 12.3 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.699.772 1.362 1.225 1.993a.076.076 0 0 0 .084.029 19.84 19.84 0 0 0 6.002-3.03.077.077 0 0 0 .032-.055c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.029zM8.02 15.331c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.418 2.157-2.418 1.21 0 2.176 1.095 2.157 2.418 0 1.334-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.418 2.157-2.418 1.21 0 2.176 1.095 2.157 2.418 0 1.334-.947 2.418-2.157 2.418z",
  },
  {
    label: "X",
    href: "#",
    path: "M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z",
  },
  {
    label: "LinkedIn",
    href: "#",
    path: "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z",
  },
  {
    label: "GitHub",
    href: "#",
    path: "M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12",
  },
];
/* ---------------------------------------------- end FOOTER CONFIG */

/** Chunky X traced from the reference badge: flat terminals with rounded
 *  corners (the round stroke join rounds the corners and its width is
 *  compensated in the path), concave waists between the arms. */
const X_PATH = "M8 6H18L22.7 14.1L27 6H39L28.5 24L39 42H28L23.1 33.2L18 42H8L17.7 23.5Z";

function XMark({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="0 0 48 48" aria-hidden="true">
      <path
        d={X_PATH}
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function BadgeX() {
  return (
    <svg
      className="lf-badge-x h-[92%] w-[92%] filter-[drop-shadow(0_3px_4px_rgba(8,52,110,0.28))]"
      viewBox="0 0 48 48"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="lf-badge-x-shade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#e6f1ff" />
        </linearGradient>
      </defs>
      <path
        d={X_PATH}
        fill="url(#lf-badge-x-shade)"
        stroke="url(#lf-badge-x-shade)"
        strokeWidth="4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function placeholderClick(event: { preventDefault(): void }) {
  event.preventDefault();
}

const FOOTER_LINK =
  "inline-flex min-h-[2.67cqw] items-center text-[1.48cqw] leading-[1.15] font-medium text-ink no-underline hover:underline hover:underline-offset-4 focus-visible:[outline:3px_solid_#171410] focus-visible:outline-offset-2 max-[900px]:min-h-6.75 max-[900px]:text-[15px]";

export default function LandingFooter() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);

  function subscribe(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!email.trim()) return;
    /* TODO(rebrand): wire to the real subscribe endpoint. Until then this
       only confirms in place and sends nothing anywhere. */
    setSubmitted(true);
  }

  return (
    <footer className="landing-footer relative overflow-hidden pt-16 font-[Inter,var(--font-sans)] max-[560px]:pt-13">
      <div className="landing-shell @container">
        <div className="lf-cards relative z-1 grid aspect-850/360 grid-cols-[32%_1fr] gap-[1.2cqw] max-[900px]:aspect-auto max-[900px]:grid-cols-1 max-[900px]:gap-3">
          <div className="lf-brand-card relative flex flex-col overflow-hidden rounded-[2cqw] bg-[radial-gradient(120%_80%_at_100%_100%,#1a5cff_0%,rgba(26,92,255,0)_60%),linear-gradient(160deg,#0b0b0d_0%,#0c1638_55%,#0a4bff_120%)] p-[2.2cqw_2cqw_1.8cqw] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_24px_48px_-24px_rgba(10,75,255,0.45)] [--glow-dot:rgba(255,255,255,0.42)] [--glow-hi:#7da9ff] max-[900px]:min-h-75 max-[900px]:rounded-[20px] max-[900px]:p-[22px_20px_18px]">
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
              <XMark className="lf-brand-mark h-[2.97cqw] w-[2.97cqw] flex-none text-white max-[900px]:h-7.5 max-[900px]:w-7.5" />
              <span className="lf-word font-display text-[3.06cqw] leading-none font-semibold tracking-[-0.015em] max-[900px]:text-[31px]">
                {BRAND.name}
                {BRAND.wordmarkSuffix && (
                  <span className="lf-word-dot text-tape" aria-hidden="true">
                    {BRAND.wordmarkSuffix}
                  </span>
                )}
              </span>
            </p>
            <div className="lf-brand-bottom relative z-1 mt-auto">
              <p className="lf-tagline m-0 mb-[1.19cqw] text-[1.98cqw] leading-[1.3] font-semibold tracking-[-0.005em] max-[900px]:mb-3 max-[900px]:text-[20px]">
                {BRAND.taglineLine1}
                <br />
                <span className="text-[rgba(174,205,246,0.85)]">{BRAND.taglineLine2}</span>
              </p>
              <div className="lf-stay flex flex-wrap items-center justify-between gap-[0.8cqw_1cqw] max-[900px]:gap-[8px_10px]">
                <span className="lf-stay-script inline-block font-hero-editorial italic font-medium text-[1.98cqw] leading-none -rotate-3 max-[900px]:text-[20px]">{BRAND.stayInTouch}</span>
                <span className="lf-socials inline-flex gap-[0.6cqw] max-[900px]:gap-1.5">
                  {SOCIALS.map((social) => (
                    <a
                      key={social.label}
                      href={social.href}
                      className="grid h-[3.16cqw] w-[3.16cqw] place-items-center rounded-[0.89cqw] bg-(--sticker-yellow) text-ink shadow-[0_0.26cqw_0_var(--sticker-yellow-lip)] transition-[translate,filter] duration-150 hover:-translate-y-px hover:brightness-[1.05] active:translate-y-[0.12cqw] active:shadow-[0_0.1cqw_0_var(--sticker-yellow-lip)] focus-visible:[outline:3px_solid_#ffffff] focus-visible:outline-offset-2 motion-reduce:transition-none max-[900px]:h-8 max-[900px]:w-8 max-[900px]:rounded-[9px]"
                      aria-label={`${BRAND.name} on ${social.label}`}
                      onClick={social.href === "#" ? placeholderClick : undefined}
                    >
                      <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true">
                        <path d={social.path} fill="currentColor" />
                      </svg>
                    </a>
                  ))}
                </span>
              </div>
            </div>
          </div>

          <div className="lf-link-card relative flex flex-col rounded-[2cqw] bg-[#f4f4f3] p-[2.37cqw_2.57cqw_1.78cqw] text-ink max-[900px]:min-h-0 max-[900px]:rounded-[20px] max-[900px]:p-[24px_26px_18px]">
            <span
              className="lf-badge absolute top-[-3.2cqw] right-[3cqw] z-3 grid aspect-square w-[14cqw] place-items-center rounded-[27%] bg-[linear-gradient(145deg,#cfeaff_0%,#4aa8f5_32%,#1473dc_68%,#0a4cb0_100%)] shadow-[inset_0_3px_6px_rgba(255,255,255,0.65),inset_0_-10px_18px_rgba(4,40,90,0.35),0_10px_24px_rgba(10,50,110,0.35)] animate-[lf-badge-float_5s_ease-in-out_infinite_alternate] after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:bg-[radial-gradient(130%_100%_at_40%_25%,rgba(255,255,255,0.25),rgba(255,255,255,0)_70%),linear-gradient(158deg,rgba(255,255,255,0.2),transparent_46%)] motion-reduce:animate-none motion-reduce:transform-[rotate(11deg)] max-[900px]:-top-8 max-[900px]:right-6.5 max-[900px]:w-27.5 max-[560px]:-top-6.5 max-[560px]:right-3.5 max-[560px]:w-21.5"
              aria-hidden="true"
            >
              <BadgeX />
              <span className="lf-badge-caption absolute -right-1 bottom-[-2.87cqw] font-hero-editorial italic font-medium text-[1.55cqw] whitespace-nowrap text-[#b5b0a4] -rotate-3 max-[900px]:-bottom-6.5 max-[900px]:text-[15px] max-[560px]:hidden">{BRAND.badgeCaption}</span>
            </span>

            <div className="lf-cols flex flex-wrap gap-[1.19cqw_6.52cqw] max-[900px]:gap-[12px_66px] max-[560px]:gap-[12px_44px]">
              <nav aria-label="Footer">
                <h3 className="lf-col-title m-0 mb-[0.1cqw] origin-left font-hero-editorial italic font-medium text-[1.7cqw] leading-[0.9] text-[#a8a294] -rotate-2 max-[900px]:mb-px max-[900px]:text-[18px]">{COLUMN_TITLES.nav}</h3>
                <ul className="m-0 flex list-none flex-col gap-0 p-0 leading-[1.15]">
                  {NAV_LINKS.map((link) =>
                    link.href.startsWith("/") ? (
                      <li key={link.label} className="m-0 leading-[1.15]">
                        <Link to={link.href} className={FOOTER_LINK}>{link.label}</Link>
                      </li>
                    ) : (
                      <li key={link.label} className="m-0 leading-[1.15]">
                        <a
                          href={link.href}
                          className={FOOTER_LINK}
                          onClick={link.href === "#" ? placeholderClick : undefined}
                        >
                          {link.label}
                        </a>
                      </li>
                    ),
                  )}
                </ul>
              </nav>
              <nav aria-label="Company">
                <h3 className="lf-col-title m-0 mb-[0.1cqw] origin-left font-hero-editorial italic font-medium text-[1.7cqw] leading-[0.9] text-[#a8a294] -rotate-2 max-[900px]:mb-px max-[900px]:text-[18px]">{COLUMN_TITLES.company}</h3>
                <ul className="m-0 flex list-none flex-col gap-0 p-0 leading-[1.15]">
                  {COMPANY_LINKS.map((link) =>
                    link.href.startsWith("/") ? (
                      <li key={link.label} className="m-0 leading-[1.15]">
                        <Link to={link.href} className={FOOTER_LINK}>{link.label}</Link>
                      </li>
                    ) : (
                      <li key={link.label} className="m-0 leading-[1.15]">
                        <a
                          href={link.href}
                          className={FOOTER_LINK}
                          onClick={link.href === "#" ? placeholderClick : undefined}
                        >
                          {link.label}
                        </a>
                      </li>
                    ),
                  )}
                </ul>
              </nav>
            </div>

            <div className="lf-card-bottom mt-auto flex flex-wrap items-end justify-between gap-[1.58cqw_2.37cqw] pt-[1.98cqw] max-[900px]:gap-[16px_24px] max-[900px]:pt-5 max-[560px]:flex-col max-[560px]:items-stretch">
              <p className="lf-copy m-0 text-[1.09cqw] text-[#8f8a7d] max-[900px]:text-[11px]">{BRAND.copyright}</p>
              <div className="lf-subscribe w-[min(26.5cqw,100%)] max-[900px]:w-[min(268px,100%)] max-[560px]:w-full">
                <p className="lf-subscribe-lede m-0 mb-[0.69cqw] text-[1.53cqw] leading-[1.32] max-[900px]:mb-1.75 max-[900px]:text-[15.5px]">
                  <span className="font-normal text-[#8f8a7d]">{BRAND.subscribeLine1}</span>
                  <br />
                  <strong className="font-bold text-ink">{BRAND.subscribeLine2}</strong>
                </p>
                {submitted ? (
                  <p className="lf-subscribe-done m-0 px-[0.4cqw] py-[0.89cqw] font-semibold text-[#1a7f37] max-[900px]:px-1 max-[900px]:py-2.25" role="status">
                    {BRAND.subscribeDone}
                  </p>
                ) : (
                  <form
                    className="lf-subscribe-form flex gap-[0.4cqw] rounded-full bg-white p-[0.4cqw] shadow-[0_2px_8px_rgba(23,20,16,0.07)] focus-within:[outline:3px_solid_#171410] focus-within:outline-offset-2 max-[900px]:gap-1 max-[900px]:p-1"
                    onSubmit={subscribe}
                  >
                    <label className="sr-only" htmlFor="lf-email">
                      {BRAND.emailPlaceholder}
                    </label>
                    <input
                      id="lf-email"
                      className="min-h-[2.97cqw] min-w-0 flex-1 border-0 bg-transparent px-[1.19cqw] text-[1.28cqw] text-ink font-[inherit] placeholder:text-[#9a958a] focus:outline-none max-[900px]:min-h-7.5 max-[900px]:px-3 max-[900px]:text-[13px]"
                      type="email"
                      required
                      autoComplete="email"
                      placeholder={BRAND.emailPlaceholder}
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                    />
                    <button
                      className="min-h-[2.97cqw] flex-none cursor-pointer rounded-full border-0 bg-(--sticker-yellow) px-[1cqw] text-[1.05cqw] font-bold text-ink shadow-[0_0.26cqw_0_var(--sticker-yellow-lip)] transition-[translate,filter] duration-150 hover:-translate-y-px hover:brightness-[1.05] active:translate-y-[0.12cqw] active:shadow-[0_0.1cqw_0_var(--sticker-yellow-lip)] motion-reduce:transition-none max-[900px]:min-h-7.5 max-[900px]:px-3 max-[900px]:text-[11.5px]"
                      type="submit"
                    >
                      {BRAND.subscribeButton}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="lf-watermark pointer-events-none relative z-0 mt-[-1cqw] h-[17cqw] overflow-hidden" aria-hidden="true">
          <span className="block text-center font-display text-[34.4cqw] leading-[0.68] font-semibold tracking-[-0.03em] whitespace-nowrap text-[rgba(23,20,16,0.06)] select-none transform-[translateY(4%)] dark:text-[rgba(255,255,255,0.07)]">{BRAND.watermark}</span>
        </div>
      </div>
    </footer>
  );
}
