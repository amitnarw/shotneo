/**
 * The landing page — shotneo's front door (Direction C, docs/19).
 *
 * Everything below is static: pre-rendered template images in /landing (made by
 * scripts/make-landing-assets.ts), no canvas work and no network calls, so first
 * paint is instant and the page reads correctly even before/without JavaScript
 * doing anything clever. Clicking a template tile remembers the choice and the
 * builder opens with it preselected; the sample link does the same with sample
 * screenshots loaded. Both keys are consumed once by the builder.
 */

import { useEffect, useRef, useState } from "react";
import { Moon, Sun } from "lucide-react";

interface LandingScreenProps {
  onBuild: () => void;
}

interface FeaturedTemplate {
  id: string;
  name: string;
  family: string;
}

const FEATURED: FeaturedTemplate[] = [
  { id: "minimal-01", name: "Air", family: "minimal" },
  { id: "editorial-01", name: "Masthead", family: "editorial" },
  { id: "bold-01", name: "Pulse", family: "bold" },
  { id: "bubble-01", name: "Bubble", family: "playful" },
  { id: "signal-01", name: "Signal", family: "dark" },
];

const PRESELECT_KEY = "shotneo.template.preselect";
const SAMPLE_KEY = "shotneo.ui.samples";
export const THEME_KEY = "shotneo.ui.theme";

/** Landing hero pair, regenerated at ~2× by the landing-assets script. */
const HERO_BEFORE = { src: "/landing/before.png", width: 952, height: 2064 };
const HERO_FRONT = { src: "/landing/minimal-01.png", width: 660, height: 1434 };
const TILE_W = 330;
const TILE_H = 717;

function preselectAndBuild(id: string, onBuild: () => void) {
  try {
    window.localStorage.setItem(PRESELECT_KEY, id);
  } catch {
    /* storage blocked: builder will use the taste default */
  }
  onBuild();
}

function sampleAndBuild(onBuild: () => void) {
  try {
    window.localStorage.setItem(SAMPLE_KEY, "1");
  } catch {
    /* storage blocked: builder opens empty, same as Browse */
  }
  onBuild();
}

function initialTheme(): "light" | "dark" {
  if (typeof document === "undefined" || typeof window === "undefined") return "light";
  const attr = document.documentElement.getAttribute("data-theme");
  if (attr === "dark" || attr === "light") return attr;
  try {
    const saved = window.localStorage.getItem(THEME_KEY);
    if (saved === "dark" || saved === "light") return saved;
  } catch {
    /* storage blocked: follow the OS below */
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function ThemeToggle() {
  const [theme, setTheme] = useState<"light" | "dark">(initialTheme);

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
      className="theme-toggle"
      aria-pressed={theme === "dark"}
      aria-label="Dark theme"
      onClick={flip}
    >
      {theme === "dark" ? (
        <Sun size={16} aria-hidden="true" />
      ) : (
        <Moon size={16} aria-hidden="true" />
      )}
      <span className="toggle-label">Dark theme</span>
    </button>
  );
}

const SIZES: Array<[string, string]> = [
  ["iPhone medium · required", "1179×2556 or 1206×2622"],
  ["iPhone large · optional", "1320×2868"],
  ["Android phone", "1080×1920"],
  ["Feature graphic", "1024×500"],
];

const STEPS: Array<[string, string, string]> = [
  ["1", "Add screenshots", "Add your phone screenshots. They stay in this tab and nothing gets uploaded."],
  ["2", "Pick a look", "Pick a template. Fix the headlines if you need to. Check the sizes look right."],
  ["3", "Download the ZIP", "Download one ZIP. Every PNG in it is the exact size the stores want."],
];

const PROOF: Array<[string, string]> = [
  [
    "Free, with no account and no watermark",
    "No account needed, no watermark, and no limit on exports. It renders on your device, so there's no server cost to charge you for.",
  ],
  [
    "Your screenshots never leave this tab",
    "Your images are opened and drawn right here. Close the tab and they're gone. Nothing is stored anywhere else.",
  ],
  [
    "Exact pixels, no alpha channel",
    "Apple quietly rejects PNGs with transparency. We check every file before saving the ZIP, and the README says which folder goes in which slot.",
  ],
  [
    "Specs checked December 2026",
    "We checked these sizes against Apple's and Google's help pages in December 2026. The size checker covers the full list if you want to check your own files.",
  ],
];

const FAQ: Array<[string, string]> = [
  [
    "Which sizes do I get?",
    "The default ZIP has iPhone medium (required: 1179×2556 or 1206×2622) and iPhone large (optional: 1320×2868) for the App Store. For Google Play you get 1080×1920 screenshots and the 1024×500 feature graphic. Every PNG is the exact size, with no transparency. The README in the ZIP says which folder goes where. The checker covers the rest of Apple's list too, including landscape, iPad sizes, and iPhone Duo.",
  ],
  [
    "Is it really free?",
    "Yes. There is no account needed, no watermark and no export limit. Rendering happens on your device, so there is no server cost to pass on to you.",
  ],
  [
    "Are my screenshots uploaded anywhere?",
    "No. Your images stay in this browser tab and never leave it. If you use the optional AI headline button in dev builds, only text summaries are sent. Never images.",
  ],
  [
    "Does it work for iPad, tablets or Mac?",
    "Not yet. The builder only does iPhone and Android phone screenshots. The checker already handles iPad, tablet, and desktop sizes, and exports for those are next.",
  ],
  [
    "How do I publish the result?",
    "Download the ZIP and upload each folder to the matching slot in App Store Connect or Play Console. The README.txt inside the ZIP names every folder.",
  ],
];

const MARQUEE: string[] = [
  ...FEATURED.map((item) => item.name),
  "1206×2622",
  "1320×2868",
  "1080×1920",
  "1024×500",
  "No watermark",
  "Nothing uploaded",
];

export default function LandingScreen({ onBuild }: LandingScreenProps) {
  const rootRef = useRef<HTMLElement | null>(null);

  // Motion (docs/24): GSAP + ScrollTrigger + Lenis, loaded only here so the
  // builder never pays for it. Phones lead the intro, then type, then chrome.
  // Nothing is hidden in CSS: with no JS (or reduced motion) the page is
  // simply fully visible, which also keeps the future prerender honest.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let cancelled = false;
    let cleanup: (() => void) | undefined;

    void (async () => {
      const [{ gsap }, { ScrollTrigger }, { default: Lenis }] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger"),
        import("lenis"),
      ]);
      if (cancelled || !rootRef.current) return;

      gsap.registerPlugin(ScrollTrigger);
      const lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
      const raf = (time: number) => lenis.raf(time * 1000);
      gsap.ticker.add(raf);
      gsap.ticker.lagSmoothing(0);
      const onScroll = () => ScrollTrigger.update();
      lenis.on("scroll", onScroll);

      const ctx = gsap.context(() => {
        // Intro: object first, then type, then small chrome. ~1.4s total.
        const intro = gsap.timeline({ defaults: { ease: "power3.out" } });
        intro
          .from(".hero-phone-front", { y: 56, opacity: 0, rotate: 2, duration: 0.9 }, 0)
          .from(".hero-phone-back", { x: -36, opacity: 0, duration: 0.85 }, 0.12)
          .from(".hero-band h1", { y: 34, opacity: 0, duration: 0.7 }, 0.18)
          .from(".hero-sub", { y: 22, opacity: 0, duration: 0.55 }, 0.38)
          .from(".hero-actions", { y: 18, opacity: 0, duration: 0.5 }, 0.52)
          .from(".hero-proof", { opacity: 0, duration: 0.45 }, 0.66)
          .from(".hero-chip", { scale: 0.7, opacity: 0, duration: 0.45, ease: "back.out(1.8)", stagger: 0.12 }, 0.72);

        // Gentle parallax as the hero leaves the viewport.
        gsap.to(".hero-phone-front", {
          y: -28,
          ease: "none",
          scrollTrigger: { trigger: ".hero-band", start: "top top", end: "bottom top", scrub: 1 },
        });
        gsap.to(".hero-phone-back", {
          y: 36,
          ease: "none",
          scrollTrigger: { trigger: ".hero-band", start: "top top", end: "bottom top", scrub: 1 },
        });

        // Section reveals and staggered groups.
        gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) => {
          gsap.from(el, {
            y: 28,
            opacity: 0,
            duration: 0.7,
            ease: "power3.out",
            scrollTrigger: { trigger: el, start: "top 88%", once: true },
          });
        });
        gsap.utils.toArray<HTMLElement>("[data-reveal-group]").forEach((group) => {
          gsap.from(group.children, {
            y: 26,
            opacity: 0,
            duration: 0.6,
            ease: "power3.out",
            stagger: 0.08,
            scrollTrigger: { trigger: group, start: "top 86%", once: true },
          });
        });

        // Template tiles: quiet tilt toward the cursor (fine pointers only).
        if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
          gsap.utils.toArray<HTMLElement>(".landing-tile").forEach((tile) => {
            const rx = gsap.quickTo(tile, "rotationX", { duration: 0.4, ease: "power2.out" });
            const ry = gsap.quickTo(tile, "rotationY", { duration: 0.4, ease: "power2.out" });
            gsap.set(tile, { transformPerspective: 700 });
            tile.addEventListener("mousemove", (event) => {
              const rect = tile.getBoundingClientRect();
              ry(((event.clientX - rect.left) / rect.width - 0.5) * 5);
              rx(-((event.clientY - rect.top) / rect.height - 0.5) * 5);
            });
            tile.addEventListener("mouseleave", () => {
              rx(0);
              ry(0);
            });
          });
        }
      }, root);

      // In-page anchors (#templates etc.) glide via Lenis; route hashes
      // (#/build) are the router's business, not ours.
      const onClick = (event: MouseEvent) => {
        const anchor = (event.target as HTMLElement).closest<HTMLAnchorElement>(
          'a[href^="#"]',
        );
        const href = anchor?.getAttribute("href") ?? "";
        if (!href || href === "#" || href.startsWith("#/")) return;
        const target = root.querySelector(href);
        if (!target) return;
        event.preventDefault();
        lenis.scrollTo(target as HTMLElement, { offset: -76, duration: 1.2 });
        window.history.replaceState(null, "", href);
      };
      root.addEventListener("click", onClick);

      cleanup = () => {
        root.removeEventListener("click", onClick);
        ctx.revert();
        lenis.off("scroll", onScroll);
        gsap.ticker.remove(raf);
        lenis.destroy();
      };
      if (cancelled) cleanup();
    })();

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, []);

  return (
    <section className="landing" ref={rootRef}>
      <header className="landing-nav">
        <div className="container nav-inner">
          <a className="wordmark" href="#/" aria-label="shotneo home">
            shotneo
          </a>
          <nav aria-label="Landing">
            <a href="#templates">Templates</a>
            <a href="#sizes">Sizes</a>
            <a href="#faq">FAQ</a>
          </nav>
          <ThemeToggle />
        </div>
      </header>

      <div className="hero-band">
        <div className="container hero-grid">
          <div>
            <h1>Make App Store screenshots in one ZIP.</h1>
            <p className="hero-sub">
              Add your app screenshots, pick a template, then download one ZIP at the sizes
              the stores ask for. Nothing leaves this tab.
            </p>
            <div className="hero-actions">
              <a href="#/build" onClick={() => onBuild()} className="button primary">
                Make a set
              </a>
              <button
                type="button"
                className="hero-sample"
                onClick={() => sampleAndBuild(onBuild)}
              >
                See it with sample screenshots
              </button>
            </div>
            <p className="hero-proof">
              It&rsquo;s free. No account or watermark, and your screenshots stay in this tab.
            </p>
          </div>

          <figure className="hero-output">
            <div className="hero-phone hero-phone-back">
              <span className="hero-chip chip-back" aria-hidden="true">
                Raw screenshot
              </span>
              <picture>
                <source type="image/webp" srcSet="/landing/hero-back.webp 480w" sizes="190px" />
                <img
                  src={HERO_BEFORE.src}
                  srcSet="/landing/before.png 952w"
                  sizes="190px"
                  width={HERO_BEFORE.width}
                  height={HERO_BEFORE.height}
                  alt="A raw app screenshot before styling"
                  loading="lazy"
                  decoding="async"
                />
              </picture>
            </div>
            <div className="hero-phone hero-phone-front">
              <div className="phone-wrap">
                <span className="crop-corner tl" aria-hidden="true" />
                <span className="crop-corner tr" aria-hidden="true" />
                <span className="crop-corner bl" aria-hidden="true" />
                <span className="crop-corner br" aria-hidden="true" />
                <picture>
                  <source
                    type="image/webp"
                    srcSet="/landing/hero-front.webp 660w"
                    sizes="(max-width:640px) 260px, 360px"
                  />
                  <img
                    src={HERO_FRONT.src}
                    srcSet="/landing/minimal-01.png 660w"
                    sizes="(max-width:640px) 260px, 360px"
                    width={HERO_FRONT.width}
                    height={HERO_FRONT.height}
                    alt="The same screenshot styled as a store-ready listing image, 1206×2622 pixels"
                    loading="eager"
                    fetchPriority="high"
                    decoding="async"
                  />
                </picture>
                <span className="hero-dim" aria-hidden="true">
                  1206×2622
                </span>
                <span className="hero-chip chip-front" aria-hidden="true">
                  Store-ready
                </span>
              </div>
            </div>
          </figure>
        </div>
      </div>

      <div className="marquee" aria-hidden="true">
        <div className="marquee-track">
          {[0, 1].map((copy) => (
            <div className="marquee-group" key={copy}>
              {MARQUEE.map((item) => (
                <span className="marquee-item" key={`${copy}-${item}`}>
                  {item}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="container">
        <section className="section-pad" id="templates" aria-labelledby="templates-heading">
          <h2 id="templates-heading" data-reveal>Templates</h2>
          <p className="section-lede" data-reveal>
            Five templates to start with. Pick one and the builder opens with it selected.
            Everything renders on your device at the exact store size.
          </p>
          <div className="landing-tiles" data-reveal-group>
            {FEATURED.map((item, index) => (
              <a
                key={item.id}
                href="#/build"
                onClick={() => preselectAndBuild(item.id, onBuild)}
                className="landing-tile"
                title={`${item.name} — open in the builder`}
              >
                <img
                  src={`/landing/${item.id}.png`}
                  width={TILE_W}
                  height={TILE_H}
                  alt={`Preview of the ${item.name} template`}
                  loading="lazy"
                  decoding="async"
                />
                <span className="tile-name">
                  {item.name}
                  {index === 0 && <span className="rec-badge">Recommended</span>}
                </span>
              </a>
            ))}
          </div>
        </section>

        <section className="section-pad" aria-labelledby="steps-heading">
          <h2 id="steps-heading" data-reveal>How it works</h2>
          <p className="section-lede" data-reveal>Three steps. All of them in this tab.</p>
          <ol className="steps3" data-reveal-group>
            {STEPS.map(([n, title, body]) => (
              <li key={n} className="step">
                <span className="step-num" aria-hidden="true">
                  {n}
                </span>
                <h3>{title}</h3>
                <p>{body}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <section className="sizes-band" id="sizes" aria-labelledby="sizes-heading">
        <div className="container">
          <h2 id="sizes-heading" data-reveal>Sizes in the ZIP</h2>
          <p className="section-lede" style={{ color: "inherit" }} data-reveal>
            The default ZIP has the iPhone sizes Apple requires, the larger iPhone size,
            and the Google Play sizes.
          </p>
          <ul className="sizes-list" data-reveal-group>
            {SIZES.map(([label, px]) => (
              <li key={label}>
                <span>{label}</span>
                <span className="px">{px}</span>
              </li>
            ))}
          </ul>
          <div className="sizes-foot">
            <span className="sizes-stamp">Specs checked December 2026</span>
            <a href="#/validate">Check sizes</a>
          </div>
          <p className="sizes-note">
            Phone screenshots only. iPad, tablet, and desktop sets are coming soon. The
            checker already handles those sizes.
          </p>
        </div>
      </section>

      <div className="container">
        <section className="section-pad" aria-labelledby="proof-heading">
          <h2 id="proof-heading" data-reveal>Good to know</h2>
          <p className="section-lede" data-reveal>What it does, and what it doesn't.</p>
          <ul className="proof-rows" data-reveal-group>
            {PROOF.map(([title, body]) => (
              <li key={title}>
                <strong>{title}</strong>
                <span>{body}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="section-pad" id="faq" aria-labelledby="faq-heading">
          <h2 id="faq-heading" data-reveal>Questions</h2>
          <p className="section-lede" data-reveal>Short answers, no fine print.</p>
          <div className="landing-faq2" data-reveal-group>
            {FAQ.map(([q, a]) => (
              <details key={q}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>
      </div>

      <div className="final-cta">
        <div className="container">
          <div className="final-cta-inner" data-reveal>
            <h2>Your first set takes a minute.</h2>
            <a href="#/build" onClick={() => onBuild()} className="button primary">
              Make a set
            </a>
            <p className="final-proof">
              It&rsquo;s free. No account or watermark, and your screenshots stay in this tab.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
