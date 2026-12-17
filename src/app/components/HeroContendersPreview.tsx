/**
 * Dev preview page for the three hero-headline contenders.
 *
 * Open `/hero-contenders` to compare each direction inside the real hero
 * field (eyebrow, subcopy, stickers and fan included). A sticky bar switches
 * the shared light/dark theme, and every section carries a faux nav so the
 * headline is judged in the same optical position as the live landing page.
 * This screen is a design aid, not part of the public marketing flow.
 */

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import LandingHero, { type HeroVariant } from "./LandingHero";

const THEME_KEY = "shotneo.ui.theme";

const CONTENDERS: Array<{
  id: string;
  index: string;
  variant: Exclude<HeroVariant, "current">;
  title: string;
  tag: string;
  blurb: string;
  recommended?: boolean;
}> = [
  {
    id: "cover-story",
    index: "01",
    variant: "cover",
    title: "The Cover Story",
    tag: "Editorial",
    blurb:
      "A slim contents rail sits between the lines — two tiny template crops, then the facts. No boxes, no chips.",
  },
  {
    id: "proof-fan",
    index: "02",
    variant: "proof",
    title: "The Proof Fan",
    tag: "Product art",
    blurb:
      "Three portrait templates fan out after “that”, with a handwritten count and a download dot for a full stop.",
  },
  {
    id: "before-after",
    index: "03",
    variant: "diptych",
    title: "The Before / After",
    tag: "Narrative",
    recommended: true,
    blurb:
      "A raw capture and a finished render bridge the lines, with the 22-template / 1-ZIP caption tucked beside them.",
  },
];

const FAUX_NAV_LINK =
  "inline-flex min-h-10 items-center rounded-full px-5 text-[15px] font-semibold whitespace-nowrap text-hero-pill-fg max-[760px]:text-sm";

const FAUX_NAV_CTA =
  "inline-flex h-8 min-h-8 shrink-0 items-center justify-center rounded-[10px] bg-[image:var(--btn-primary-bg)] px-3 text-[13.5px] font-semibold tracking-[-0.01em] whitespace-nowrap text-[var(--btn-primary-fg)] shadow-[var(--btn-primary-shadow)]";

function readTheme(): "light" | "dark" {
  if (typeof document === "undefined" || typeof window === "undefined") return "light";
  const attr = document.documentElement.getAttribute("data-theme");
  if (attr === "dark" || attr === "light") return attr;
  try {
    const saved = window.localStorage.getItem(THEME_KEY);
    if (saved === "dark" || saved === "light") return saved;
  } catch {
    /* storage blocked: fall through to the OS preference */
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function PreviewThemeToggle() {
  const [theme, setTheme] = useState<"light" | "dark">(readTheme);

  function flip() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    try {
      window.localStorage.setItem(THEME_KEY, next);
    } catch {
      /* theme lasts for this tab only */
    }
  }

  return (
    <button
      type="button"
      onClick={flip}
      aria-label="Toggle light or dark preview"
      className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full border border-[color-mix(in_srgb,var(--hero-fg)_16%,transparent)] bg-[color-mix(in_srgb,var(--hero-bg)_72%,transparent)] px-4 text-[13px] font-semibold text-hero-fg transition-colors hover:border-[color-mix(in_srgb,var(--hero-fg)_32%,transparent)]"
    >
      {theme === "dark" ? <Sun size={15} aria-hidden="true" /> : <Moon size={15} aria-hidden="true" />}
      <span>{theme === "dark" ? "Light preview" : "Dark preview"}</span>
    </button>
  );
}

/** Static landing nav so each contender is framed exactly like the live hero. */
function FauxHeroNav() {
  return (
    <header
      className="relative z-20 mx-auto w-[min(1300px,calc(100%_-_48px))] bg-transparent pt-4 pb-3 text-hero-fg"
      aria-hidden="true"
    >
      <div className="grid min-h-[54px] max-w-none grid-cols-[1fr_auto_1fr] items-center gap-4 px-2 max-[900px]:grid-cols-[1fr_auto]">
        <span className="inline-flex min-h-11 items-center justify-self-start text-xl font-extrabold tracking-[-0.02em] whitespace-nowrap text-hero-fg max-[640px]:text-[18px]">
          shotneo<span className="text-accent-text">.</span>
        </span>
        <nav className="flex justify-self-center gap-2.5 rounded-full bg-hero-pill-bg px-2.5 py-[5px] max-[760px]:gap-3.5 max-[900px]:hidden">
          <span className={FAUX_NAV_LINK}>Templates</span>
          <span className={FAUX_NAV_LINK}>Sizes</span>
          <span className={FAUX_NAV_LINK}>FAQ</span>
          <span className={FAUX_NAV_LINK}>Builder</span>
        </nav>
        <div className="flex items-center justify-self-end gap-3 max-[900px]:col-start-2">
          <span className="inline-flex min-h-11 items-center gap-2 px-1.5 py-2 text-sm font-semibold text-hero-fg">
            <Moon size={16} aria-hidden="true" />
            <span className="max-[641px]:hidden">Dark theme</span>
          </span>
          <span className={FAUX_NAV_CTA}>Make screenshots</span>
        </div>
      </div>
    </header>
  );
}

export default function HeroContendersPreview() {
  // theme-boot.js pre-hides the landing fan for LandingScreen's GSAP intro.
  // This preview has no intro timeline, so show the fan immediately.
  useEffect(() => {
    document.documentElement.classList.remove("fan-intro");
  }, []);

  return (
    <div
      id="top"
      className="landing relative min-h-screen scroll-smooth bg-[var(--hero-bg)] text-hero-fg"
    >
      <header className="sticky top-0 z-50 border-b border-[color-mix(in_srgb,var(--hero-fg)_12%,transparent)] bg-[color-mix(in_srgb,var(--hero-bg)_86%,transparent)] backdrop-blur-xl">
        <div className="mx-auto flex h-[62px] w-[min(1300px,calc(100%_-_32px))] items-center justify-between gap-4">
          <a
            href="#top"
            className="inline-flex min-w-0 items-baseline gap-2.5 text-hero-fg no-underline"
          >
            <span className="text-[19px] font-extrabold tracking-[-0.02em] whitespace-nowrap">
              shotneo<span className="text-accent-text">.</span>
            </span>
            <span className="text-[13px] font-medium text-hero-muted max-[520px]:hidden">
              / Hero contenders
            </span>
          </a>

          <nav
            aria-label="Contenders"
            className="hidden items-center gap-0.5 rounded-full bg-hero-pill-bg p-1 md:flex"
          >
            {CONTENDERS.map((contender) => (
              <a
                key={contender.id}
                href={`#${contender.id}`}
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12.5px] font-semibold whitespace-nowrap text-hero-pill-fg no-underline transition-colors hover:text-hero-fg"
              >
                <span className="font-mono text-[10px] opacity-60">{contender.index}</span>
                {contender.title.replace("The ", "")}
              </a>
            ))}
          </nav>

          <PreviewThemeToggle />
        </div>
      </header>

      {CONTENDERS.map((contender) => (
        <section
          key={contender.id}
          id={contender.id}
          className="landing relative block scroll-mt-[-18px]"
        >
          <div className="border-b border-[color-mix(in_srgb,var(--hero-fg)_10%,transparent)] bg-[color-mix(in_srgb,var(--hero-fg)_2.5%,var(--hero-bg))]">
            <div className="mx-auto flex w-[min(1300px,calc(100%_-_48px))] flex-wrap items-center justify-between gap-x-6 gap-y-2 py-[17px] max-[640px]:w-[calc(100%_-_32px)]">
              <div className="flex min-w-0 items-baseline gap-3.5">
                <span className="font-hero-serif text-[23px] leading-none font-light text-hero-sell italic">
                  {contender.index}
                </span>
                <h2 className="m-0 text-[20px] leading-tight font-bold tracking-[-0.02em] text-hero-fg max-[640px]:text-[18px]">
                  {contender.title}
                </h2>
                {contender.recommended && (
                  <span className="self-center rounded-full bg-[var(--yellow)] px-2.5 py-1 text-[11px] leading-none font-bold whitespace-nowrap text-ink">
                    Our pick
                  </span>
                )}
              </div>
              <p className="m-0 hidden max-w-[720px] text-[13.5px] leading-snug text-hero-muted min-[1200px]:block">
                {contender.blurb}
              </p>
              <span className="font-mono text-[11px] font-medium tracking-[0.12em] whitespace-nowrap text-hero-muted uppercase max-[768px]:hidden">
                {contender.tag}
              </span>
            </div>
          </div>

          <FauxHeroNav />
          <LandingHero variant={contender.variant} />
        </section>
      ))}

      <div className="border-t border-[color-mix(in_srgb,var(--hero-fg)_12%,transparent)] px-6 py-8 text-center">
        <p className="m-0 font-hand text-[22px] leading-none text-hero-muted">
          Same words. Three ways to make them sell.
        </p>
      </div>
    </div>
  );
}
