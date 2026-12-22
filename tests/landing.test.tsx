import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import LandingScreen, {
  LAUNCH_PHOTOS,
  LAUNCH_SPIRAL,
  LAUNCH_TILE_ASPECT,
  launchSpiralAlpha,
  launchSpiralPoint,
  launchSpiralScale,
  launchWhirlOffset,
} from "../src/app/LandingScreen";
import {
  FEATURE_VISUALS,
  LANDING_FEATURES,
  LANDING_FEATURE_COUNTS,
} from "../src/app/components/LandingFeatures";
import {
  HOW_IT_WORKS_STEPS,
  SAMPLE_SET_KEY,
  STEP_VISUALS,
  markSampleSet,
} from "../src/app/components/LandingHowItWorks";
import { SHOWCASE_TEMPLATE_COUNT } from "../src/app/components/LandingShowcase";
import { HERO_TAG_SCENES, HERO_TAG_STYLES } from "../src/app/components/HeroTags";
import {
  TRANSFORM_PAIRS,
  TRANSFORM_STEP,
  transformFanGeometry,
  TRANSFORM_CAMERA,
  TRANSFORM_FIGURES,
  TRANSFORM_RADIUS,
  transformFigurePairIds,
  transformSplitPercent,
  transformWrapU,
} from "../src/app/components/LandingTransform";
import { PRESETS } from "../src/core/render/backgrounds/index";
import { PAIRINGS } from "../src/core/render/fonts/catalog";
import { TEMPLATES } from "../src/core/templates/registry";

/**
 * The landing page is pure marketing copy: it must render without canvas, without
 * network, and without signup language. The "Build a set" CTA is the door into
 * the tool at `/build`.
 */

describe("landing screen", () => {
  const html = renderToStaticMarkup(
    <MemoryRouter>
      <LandingScreen />
    </MemoryRouter>,
  );

  it("renders the hero", () => {
    expect(html).toContain("shotneo");
    // "Build Your Identity" hero: bold sans line one, Newsreader italic
    // line two in the theme ink, with inline decorative sticker motifs
    // (3D character avatar trio, lime arrow pill, sparkle). The accessible
    // headline text stays plain: "Screenshots that sell your app."
    expect(html).toContain("hero-inline-avatars");
    expect(html).toContain("hero-inline-arrow");
    expect(html).toContain("hero-inline-spark");
    expect(html).toContain("font-hero-editorial font-medium italic");
    expect(html).toContain("<em>sell</em>");
    const h1Markup = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? "";
    const h1Text = h1Markup
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    expect(h1Text).toBe("Screenshots that sell your app.");
    expect(html).not.toContain("data-hero-poster-pair");
    expect(html).not.toContain("data-hero-poster-card");
    // The old template counter pill and EXPORT tile are retired.
    expect(html).not.toContain(`${SHOWCASE_TEMPLATE_COUNT} templates</span>`);
    expect(html).not.toContain(">EXPORT</span>");
    expect(html).toMatch(/sizes the stores ask for/i);
    // Cursor pills + the white fan CTA pill riding the centre card.
    expect(html).toContain("Raw screenshot");
    expect(html).toContain("Store-ready");
    expect(html).toContain("fan-cta");
    expect(html).toContain("sticker-btn");
    // One persistent tag stage: two actor slots (pill / cursor / mascot /
    // mini CTA forms) plus a shared FX layer. The scene loop lives in
    // HeroTags; static markup composes scene 1 and never includes the
    // dev-only scene picker.
    expect(html).toContain('class="hero-tag-layer"');
    expect(html).toContain('data-style="marker"');
    expect(html).toContain("hero-tag--left");
    expect(html).toContain("hero-tag--right");
    expect(html).toContain("hero-tag-actor--pill");
    expect(html).toContain("hero-tag-actor--cursor");
    expect(html).toContain("hero-tag-actor--mascot");
    expect(html).toContain("hero-tag-actor--cta");
    expect(html).toContain("hero-tag-fx");
    expect(html).toContain("hero-tag-marker");
    expect(html).toContain("hero-tag-trail");
    expect(html).toContain("hero-tag-ring");
    expect(html).toContain("hero-tag-confetti");
    expect(html).toContain("hero-tag-ghost");
    expect(html).toContain("hero-tag-cta-progress");
    expect(html).not.toContain("data-hero-tags");
    expect(html).not.toContain("hero-tag--pinned");
    expect(html).not.toContain("hero-tag-layer--annotated");
    expect(html).not.toContain('class="hero-tag-lab"');
    expect(html).not.toContain("hero-tag-lab-row");
  });

  it("animates the hero inline motifs infinitely and stops for reduced motion", () => {
    const css = readFileSync("src/styles.css", "utf-8");
    const infiniteRules: Array<[string, RegExp]> = [
      [
        "avatar trio",
        /\.hero-inline-avatar\s*\{[^}]*animation:\s*hero-inline-avatar-bob\s+[^;]*\binfinite\b/,
      ],
      [
        "arrow pill",
        /\.hero-inline-arrow\s*\{[^}]*animation:\s*hero-inline-arrow-nudge\s+[^;]*\binfinite\b/,
      ],
      [
        "arrow glyph",
        /\.hero-inline-arrow svg\s*\{[^}]*animation:\s*hero-inline-arrow-glyph\s+[^;]*\binfinite\b/,
      ],
      [
        "main sparkle",
        /\.hero-inline-spark-main\s*\{[^}]*animation:\s*hero-inline-spark-twinkle\s+[^;]*\binfinite\b/,
      ],
      [
        "small sparkle",
        /\.hero-inline-spark-small\s*\{[^}]*animation:\s*hero-inline-spark-twinkle-small\s+[^;]*\binfinite\b/,
      ],
    ];
    for (const [label, rule] of infiniteRules) {
      expect(css, label).toMatch(rule);
    }
    for (const name of [
      "hero-inline-avatar-bob",
      "hero-inline-arrow-nudge",
      "hero-inline-arrow-glyph",
      "hero-inline-spark-twinkle",
      "hero-inline-spark-twinkle-small",
    ]) {
      expect(css).toContain(`@keyframes ${name} {`);
    }
    // Decorative motion must switch off completely with reduced motion.
    const reduced = css.match(
      /@media \(prefers-reduced-motion: reduce\) \{\s*\.hero-inline-avatar,\s*\.hero-inline-arrow,\s*\.hero-inline-arrow svg,\s*\.hero-inline-spark-main,\s*\.hero-inline-spark-small \{\s*animation: none;\s*\}\s*\}/,
    );
    expect(reduced).not.toBeNull();
  });

  it("ships four switchable hero tag skins with one inline glyph per tag", () => {
    expect(HERO_TAG_STYLES.map((style) => style.id)).toEqual([
      "ticket",
      "marker",
      "shipping",
      "glass",
    ]);
    const css = readFileSync("src/styles.css", "utf-8");
    for (const style of HERO_TAG_STYLES) {
      expect(css).toContain(`.hero-tag-layer[data-style="${style.id}"] .hero-tag-pill`);
    }
    expect(css).toMatch(/\.hero-tag-chip \.hero-tag-glyph \{\s+display: none !important;/);
    expect(css).toContain('.hero-tag-layer[data-style="marker"] .hero-tag[data-tone="raw"]');
    expect(css).toContain("--tag-face: #0b766c;");
    expect(css).toContain("color: #fffdf8;");
    expect(css).toContain("url(#hero-marker-rough)");
  });

  it("rotates a curated hero tag scene loop without the retired pinned variant", () => {
    const ids = HERO_TAG_SCENES.map((scene) => scene.id);
    expect(ids).toEqual([
      "click",
      "chips",
      "story",
      "drag-pop",
      "underline",
      "chase",
      "lean-in",
      "cursors",
      "mascot",
      "mini-cta",
    ]);
    expect(ids).not.toContain("pinned");
    expect(HERO_TAG_SCENES.every((scene) => scene.dwell >= 6.5 && scene.dwell <= 8.5)).toBe(true);
    expect(HERO_TAG_SCENES.some((scene) => scene.left.form === "cursor")).toBe(true);
    expect(HERO_TAG_SCENES.some((scene) => scene.left.form === "mascot")).toBe(true);
    expect(HERO_TAG_SCENES.some((scene) => scene.left.form === "cta")).toBe(true);
  });

  it("themes the hero selling line in both palettes", () => {
    const css = readFileSync("src/styles.css", "utf-8");
    const tailwind = readFileSync("src/tailwind.css", "utf-8");
    const light = css.match(/\.landing \{([\s\S]*?)\n\}/)?.[1] ?? "";
    const dark = css.match(/:root\[data-theme="dark"\] \.landing \{([\s\S]*?)\n\}/)?.[1] ?? "";
    expect(light).toContain("--hero-sell: #c2410c;");
    expect(dark).toContain("--hero-sell: #ffb37a;");
    expect(tailwind).toContain("--color-hero-sell: var(--hero-sell);");
  });

  it("leaves the hero and template showcase surfaces transparent", () => {
    const heroClass = html.match(/class="(hero-ref [^"]*)"/)?.[1] ?? "";
    expect(heroClass).not.toBe("");
    expect(heroClass).not.toContain("bg-hero-bg");
    const tailwind = readFileSync("src/tailwind.css", "utf-8");
    const showcaseUtility = tailwind.match(/@utility showcase \{([\s\S]*?)\n\}/)?.[1] ?? "";
    expect(showcaseUtility).not.toBe("");
    expect(showcaseUtility).toContain("overflow-x-clip");
    expect(showcaseUtility).not.toContain("bg-show-bg");
  });

  it("renders the Sizes in the ZIP bento with no signup language", () => {
    // The scaling reference layout now carries only the sizes section data.
    expect(html).toContain('id="sizes"');
    const sizesText = html.replace(/<[^>]+>/g, "");
    expect(sizesText).toContain("Sizes in the ZIP");
    expect(sizesText.match(/Sizes in the ZIP/g)).toHaveLength(1);
    expect(html).toContain('id="sizes-heading"');
    expect(html).toContain('aria-labelledby="sizes-heading"');
    expect(html).not.toContain("sizes-band");
    expect(html).not.toContain("Scaling Successful Companies");
    // The old agency content and its assets are gone.
    for (const old of [
      "Get to know our dream team",
      "Chat with Manu",
      "100+",
      "Companies served",
      "Acebuilder",
      "Aceternity UI",
      "Algochurn",
      "Primer",
      "James Finley",
      "Technologies we use",
      "/scaling/portrait-",
      "/scaling/logos/",
    ]) {
      expect(html).not.toContain(old);
    }
    // Lede, phone-only note, spec stamp and checker CTA.
    expect(html).toMatch(
      /The default ZIP has the iPhone sizes Apple requires, the larger iPhone size, and the Google Play sizes\./,
    );
    expect(html).toContain("Phone screenshots only.");
    expect(html).toContain("Coming soon");
    expect(html).toMatch(
      /iPad, tablet, and desktop sets are coming soon\. The checker already handles those sizes\./,
    );
    expect(html).toContain("Specs checked December 2026");
    expect(html).toContain("Check sizes");
    expect(html).toContain('href="/validate"');
    // The mosaic uses real finished screenshot previews already on the page.
    for (const shot of ["bold", "pop", "tint", "bubble"]) {
      expect(html).toContain(`/landing/transform/play-${shot}-01.webp`);
    }
    // All four size entries keep their labels and pixel dimensions together.
    expect(html).toContain("iPhone medium · required");
    expect(html).toContain("1179×2556");
    expect(html).toContain("1206×2622");
    // Check grouping inside the bento itself: earlier sections also mention
    // dimensions in showcase art, so ordering must be scoped to #sizes.
    const bento = html.slice(html.indexOf('id="sizes"'), html.indexOf('id="how-it-works"'));
    expect(bento).toContain("iPhone medium · required");
    expect(bento).toContain("iPhone large · optional");
    expect(bento).toContain("1320×2868");
    expect(bento).toContain("Google Play sizes");
    expect(bento).toContain("Android phone");
    expect(bento).toContain("1080×1920");
    expect(bento).toContain("Feature graphic");
    expect(bento).toContain("1024×500");
    expect(bento.indexOf("iPhone large · optional")).toBeLessThan(bento.indexOf("1320×2868"));
    expect(bento.indexOf("Android phone")).toBeLessThan(bento.indexOf("1080×1920"));
    expect(bento.indexOf("Feature graphic")).toBeLessThan(bento.indexOf("1024×500"));
    // The flow is still described in the hero subcopy.
    expect(html).toMatch(/Add your phone screenshots, pick a template/);
    expect(html).not.toMatch(/signup/i);
    expect(html).not.toMatch(/sign ?in/i);
    expect(html).not.toMatch(/create an account/i);
  });

  it("says nothing leaves the device", () => {
    expect(html).toMatch(/screenshots stay in this tab/i);
    expect(html).toMatch(/never leave it/i);
  });

  it("links the primary CTA to /build", () => {
    expect(html).toContain("Make a set");
    expect(html).toContain('href="/build"');
  });

  it("links the standalone validator to /validate", () => {
    expect(html).toContain('href="/validate"');
    expect(html).toMatch(/Check sizes/i);
  });

  it("names templates as the builder does, under an icon-only rail", () => {
    // The old text marquee under the hero is gone (owner call): store marks
    // and feature icons drift past with no visible words, and the meaning
    // is carried by one sr-only sentence. Template names are no longer
    // listed as text here; the showcase still names Masthead, and the
    // template count is pinned to the real registry above.
    expect(html).toContain("icon-rail");
    expect(html).toContain("Template · Masthead");
    expect(html).toMatch(/nothing uploaded, no watermark, free forever/i);
    expect(html).not.toContain("marquee");
    expect(html).not.toMatch(/Preview of the Editorial template/);
    expect(html).not.toMatch(/Preview of the Bold template/);
  });

  it("renders on the server with static pre-rendered template images", () => {
    expect(html).toContain("showcase-card");
    expect(html).not.toContain("landing-tile");
    // The showcase mosaic carries no images; only the hero fan does.
    expect(html).not.toContain("/landing/minimal-01.png");
    expect(html).not.toContain("/landing/editorial-01.png");
    // Hero fan serves the bespoke poster renders (3D-character WebPs).
    expect(html).toContain("/landing/fan/bold-01.webp");
    expect(html).toContain("/landing/fan/pop-01.webp");
    expect(html).toContain("/landing/fan/bubble-01.webp");
    expect(html).toContain("/landing/fan/tint-01.webp");
    expect(html).toContain("/landing/fan/signal-01.webp");
    expect(html).not.toContain("/landing/fan/bold-01.png");
    expect(html).not.toContain("data:");
  });

  it("renders the raw-to-Play conveyor before the showcase", () => {
    // Seven matched pairs: every card carries the raw capture and the
    // finished render built from that same screen, in conveyor order.
    expect(TRANSFORM_PAIRS).toHaveLength(7);
    expect(TRANSFORM_PAIRS.map((p) => p.id)).toEqual([
      "dark-01",
      "editorial-01",
      "tint-01",
      "bold-01",
      "signal-01",
      "pop-01",
      "bubble-01",
    ]);
    for (const pair of TRANSFORM_PAIRS) {
      expect(pair.rawSrc).toContain("/landing/transform/raw-");
      expect(pair.playSrc).toContain("/landing/transform/play-");
      expect(pair.rawSrc).not.toBe(pair.playSrc);
    }
    expect(html).toContain('id="raw-to-play"');
    expect(html).toMatch(/From raw screenshots/);
    expect(html).toContain(
      'font-display text-[min(5.6vw,6.6vh)] font-bold',
    );
    expect(html).toContain(
      '<em class="font-hero-editorial font-medium italic tracking-[-0.012em]">Play Store</em>',
    );
    expect(html).toMatch(/to\s*<em[^>]*>Play Store<\/em>\s*ready\./);
    expect(html).toContain("Make Play screenshots");
    // The three feature columns under the fan are gone (owner call).
    for (const title of ["Raw shots in", "Store design, applied", "Sized for Google Play"]) {
      expect(html).not.toContain(title);
    }
    expect(html).not.toContain("transform-features");
    // The band sits between the icon rail and the templates showcase. The
    // wall carries nine figures (the wrap is past the frame edge), serving the fourteen paired
    // WebPs with cycled duplicates (no inline data, no labels).
    const bandHtml = html.slice(
      html.indexOf('id="raw-to-play"'),
      html.indexOf('id="templates"'),
    );
    expect(bandHtml.length).toBeGreaterThan(0);
    const srcs = bandHtml.match(/\/landing\/transform\/(?:raw|play)-[a-z0-9-]+\.webp/g) ?? [];
    expect(srcs).toHaveLength(18);
    expect(new Set(srcs).size).toBe(14);
    expect(transformFigurePairIds(9)).toHaveLength(9);
    expect(transformFigurePairIds(9)[4]).toBe("bold-01");
    expect(bandHtml.match(/class="t-card\s/g)).toHaveLength(9);
    expect(bandHtml).toContain("t-img--play");
    expect(bandHtml).toContain("clip-path");
    expect(bandHtml).not.toContain("t-slot-");
    expect(bandHtml).not.toContain("PLAY STORE ·");
    expect(bandHtml).not.toContain("data:");
    expect(html.indexOf('id="raw-to-play"')).toBeLessThan(html.indexOf('id="templates"'));
  });

  it("aligns every requested landing section to the shared shell", () => {
    // The hero fan, the Sizes bento, the showcase head, raw-to-Play copy,
    // builder features, how it works, the full-bleed FAQ band, the final CTA,
    // the launch band and the footer.
    const shells = html.match(/class="[^"]*landing-shell[^"]*"/g) ?? [];
    expect(shells).toHaveLength(10);
    expect(html).toContain('class="hero-fan landing-shell');
    expect(html).toContain('class="landing-shell relative z-3 text-center"');
    expect(html).toContain('id="features"');
    expect(html).toContain('id="how-it-works"');
  });

  it("themes the raw-to-Play band for light and dark", () => {
    const css = readFileSync("src/styles.css", "utf-8");
    const component = readFileSync("src/app/components/LandingTransform.tsx", "utf-8");
    const lightBlock = css.match(/\.transform-band \{([\s\S]*?)\n\}/)?.[1] ?? "";
    const darkBlock =
      css.match(/:root\[data-theme="dark"\] \.transform-band \{([\s\S]*?)\n\}/)?.[1] ?? "";
    // Light: white field, dark text, soft olive glow.
    expect(lightBlock).toContain("--tf-bg: #ffffff;");
    // The whole fan scales off this one token (~20% smaller than the
    // original full-bleed sizing; every band size is a multiple of it).
    // The 1030px / 7.63 cap keeps the full composition inside the shared
    // landing column on wide desktops.
    expect(lightBlock).toContain("--t-card-w: min(10.5vw, 26vh, calc(1030px / 7.63));");
    expect(lightBlock).toContain("--tf-fg: #171410;");
    expect(lightBlock).toContain("--tf-muted: #5c574d;");
    expect(lightBlock).toContain("--tf-cta-bg: #171410;");
    expect(lightBlock).toContain("--tf-wash-blend: normal;");
    expect(lightBlock).toContain("--tf-dust-composite: source-over;");
    // Dark: the sampled black/lime reference, unchanged.
    expect(darkBlock).toContain("--tf-bg: #000;");
    expect(darkBlock).toContain("--tf-fg: #ffffff;");
    expect(darkBlock).toContain("--tf-card-bg: #0c0c0c;");
    expect(darkBlock).toContain("--tf-wash-blend: screen;");
    expect(darkBlock).toContain("--tf-dust-rgb: 214, 240, 170;");
    expect(darkBlock).toContain("--tf-dust-composite: lighter;");
    // Mobile card width lives in the stylesheet token (inline styles
    // would override the media query), scaled down with the desktop fan.
    expect(css).toContain("--t-card-w: min(21.6vw, 13.6vh);");
    // Both ends of the fan strip dissolve into the field via an alpha
    // mask (with the -webkit- prefix for Safari), in both themes.
    expect(css).toContain(".transform-band .t-fan-strip");
    expect(css).toContain("-webkit-mask-image: linear-gradient(");
    expect(css).toContain("mask-image: linear-gradient(");
    expect(css).toMatch(/transparent 0%[^}]*transparent 100%/);
    expect(component).toContain("t-fan-strip");
    // The component carries no fixed dark chrome or gradients of its own.
    for (const fixed of ["bg-black", "text-white", "#0c0c0c", "mix-blend-screen", "#cff67f"]) {
      expect(component).not.toContain(fixed);
    }
    expect(component).toContain("transform-band");
    expect(component).toContain("var(--tf-halo)");
    expect(component).toContain("var(--tf-beam-bg)");
    expect(component).toContain("var(--tf-card-bg)");
    // Canvas dust re-reads its tokens when data-theme flips, with the
    // observer disconnected on both cleanup paths (animated + reduced).
    expect(component).toContain("--tf-dust-rgb");
    expect(component).toContain('attributeFilter: ["data-theme"]');
    expect(component.match(/themeWatch\.disconnect\(\)/g)).toHaveLength(2);
    // SSR markup: the band is token-driven, not a black utility field.
    const bandHtml = html.slice(
      html.indexOf('id="raw-to-play"'),
      html.indexOf('id="templates"'),
    );
    expect(bandHtml).toContain("transform-band");
    expect(bandHtml).toContain("t-fan-strip");
    expect(bandHtml).not.toContain("bg-black");
    // Light text tokens clear their contrast floors on the white field:
    // heading/muted copy at text level, beam mid at the 3:1 non-text floor.
    const contrast = (a: string, b: string) => {
      const lum = (hex: string) => {
        const channels = [1, 3, 5].map((i) => {
          const c = parseInt(hex.slice(i, i + 2), 16) / 255;
          return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * channels[0]! + 0.7152 * channels[1]! + 0.0722 * channels[2]!;
      };
      const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
      return (hi! + 0.05) / (lo! + 0.05);
    };
    expect(contrast("#171410", "#ffffff")).toBeGreaterThan(12);
    expect(contrast("#5c574d", "#ffffff")).toBeGreaterThan(4.5);
    expect(contrast("#fffef9", "#171410")).toBeGreaterThan(12);
    expect(contrast("#5e7a1c", "#ffffff")).toBeGreaterThan(3);
  });

  it("drifts continuously and converts at the beam", () => {
    // Geometry is a pure function of loop coordinate u: cards stand on the
    // inside of a cylinder facing its axis, so the centre card is farthest
    // and the wall's sides swing toward the camera.
    const centre = transformFanGeometry(0);
    expect(centre.x).toBe(0);
    expect(centre.z).toBe(0);
    expect(centre.rotateY).toBe(0);
    // The centre card sits on the beam: raw left half, play right half.
    expect(centre.split).toBeCloseTo(50, 6);
    const left = transformFanGeometry(-TRANSFORM_STEP);
    const right = transformFanGeometry(TRANSFORM_STEP);
    const outer = transformFanGeometry(-3 * TRANSFORM_STEP);
    // Neighbours are entirely on their own side of the beam.
    expect(left.split).toBe(100);
    expect(right.split).toBe(0);
    expect(outer.split).toBe(100);
    expect(left.x).toBeCloseTo(-right.x, 6);
    expect(left.z).toBeCloseTo(right.z, 6);
    // Outer cards are nearer (painted over) and turned harder.
    expect(outer.z).toBeGreaterThan(left.z);
    expect(left.zIndex).toBeGreaterThan(centre.zIndex);
    // A left card turns so its inner (right) edge recedes — positive
    // rotateY — and the right side mirrors with a negative one.
    expect(left.rotateY).toBeGreaterThan(0);
    expect(right.rotateY).toBeLessThan(0);
    expect(outer.rotateY).toBeGreaterThan(left.rotateY);
    // Projected through the camera, the wall matches the reference's
    // measured card edges (px from the beam in a 736px frame, centre card
    // 96.5px wide and 131.7px tall): each card is a trapezoid, its outer edge
    // taller than its inner one, and the heights swell smoothly outward.
    const W = 96.5;
    const H = 131.7;
    const edge = (k: number, side: -1 | 1) => {
      const g = transformFanGeometry(k * TRANSFORM_STEP);
      const th = (-g.rotateY * Math.PI) / 180;
      const lx = (side * 0.5);
      const X = g.x + lx * Math.cos(th);
      const Z = g.z + lx * Math.sin(th);
      const s = TRANSFORM_CAMERA / (TRANSFORM_CAMERA - Z);
      return { x: X * s * W, h: s * H };
    };
    const measured: Array<[number, -1 | 1, number, number]> = [
      [0, 1, 45, 129],
      [1, -1, 51, 130],
      [1, 1, 147, 143],
      [2, -1, 154, 160],
      [2, 1, 272, 191],
      [3, -1, 282, 181],
    ];
    for (const [k, side, x, h] of measured) {
      const e = edge(k, side);
      expect(Math.abs(e.x - x)).toBeLessThan(13);
      expect(Math.abs(e.h - h)).toBeLessThan(14);
    }
    for (const k of [1, 2, 3]) {
      expect(edge(k, 1).h).toBeGreaterThan(edge(k, -1).h);
    }
    // Smooth: apparent height grows monotonically and without kinks as a
    // card travels outward across the visible frame.
    const heights = Array.from({ length: 61 }, (_, i) => {
      const g = transformFanGeometry((i / 20) * TRANSFORM_STEP);
      return TRANSFORM_CAMERA / (TRANSFORM_CAMERA - g.z);
    });
    for (let i = 1; i < heights.length; i++) {
      expect(heights[i]!).toBeGreaterThan(heights[i - 1]!);
    }
    for (let i = 1; i < heights.length - 1; i++) {
      const curve = heights[i + 1]! - 2 * heights[i]! + heights[i - 1]!;
      expect(curve).toBeGreaterThanOrEqual(0);
      expect(curve).toBeLessThan(0.01);
    }
    // Offsets grow monotonically outward (separate cards, small gaps).
    const offsets = [-3, -2, -1, 0, 1, 2, 3].map(
      (k) => transformFanGeometry(k * TRANSFORM_STEP).x,
    );
    for (let i = 1; i < offsets.length; i++) {
      expect(offsets[i]!).toBeGreaterThan(offsets[i - 1]!);
    }
    // The olive wash takes the beam card but not its neighbours.
    expect(transformFanGeometry(0).filter).toContain("sepia(1.00)");
    expect(transformFanGeometry(-2 * TRANSFORM_STEP).filter).toContain("sepia(0.00)");
    expect(transformFanGeometry(3 * TRANSFORM_STEP).filter).toContain("sepia(0.00)");
    // Wrap is seamless: just past the right edge re-enters off the left.
    expect(transformWrapU(4.3, 4.3)).toBeCloseTo(-4.3, 6);
    expect(transformWrapU(-4.3, 4.3)).toBeCloseTo(-4.3, 6);
    expect(transformWrapU(0, 4.3)).toBeCloseTo(0, 6);
    expect(transformWrapU(5.4, 4.3)).toBeCloseTo(-3.2, 6);
  });

  it("splits each card exactly at the beam", () => {
    // On the beam -> half raw, half play. Left of it the play region
    // shrinks, right of it the raw region shrinks; both clamp.
    expect(transformSplitPercent(0, 0.62, 0, 230)).toBeCloseTo(50, 6);
    expect(transformSplitPercent(-100, 1, 0, 200)).toBe(100);
    expect(transformSplitPercent(100, 1, 0, 200)).toBe(0);
    expect(transformSplitPercent(-25, 1, 0, 200)).toBeCloseTo(62.5, 6);
    expect(transformSplitPercent(25, 1, 0, 200)).toBeCloseTo(37.5, 6);
    // Rotation foreshortens: the same offset crosses further along the
    // card's local x when the card is turned.
    expect(transformSplitPercent(-25, 1, 60, 200)).toBeCloseTo(75, 6);
    expect(transformSplitPercent(25, 1, 60, 200)).toBeCloseTo(25, 6);
    // Scale widens the apparent card, so the crossing moves inward.
    expect(transformSplitPercent(-50, 2, 0, 200)).toBeCloseTo(62.5, 6);
    // Degenerate inputs clamp instead of diverging.
    expect(transformSplitPercent(10, 0, 0, 200)).toBe(0);
    expect(transformSplitPercent(10, 1, 90, 200)).toBe(0);
    // A card straddling the beam mid-drift splits between its neighbours'
    // extremes, and the split sweeps monotonically as it crosses.
    const sweep = [-0.6, -0.3, 0, 0.3, 0.6].map(
      (u) => transformFanGeometry(u * TRANSFORM_STEP).split,
    );
    for (let i = 1; i < sweep.length; i++) {
      expect(sweep[i]!).toBeLessThan(sweep[i - 1]!);
    }
    expect(sweep[0]!).toBeGreaterThan(50);
    expect(sweep[sweep.length - 1]!).toBeLessThan(50);
  });

  it("wraps each card only once it has left the frame", () => {
    // A card turns its back on the camera (backface hidden) at the angle
    // where its normal stops facing it; at that moment it must already be
    // past the frame edge (7.63 card widths wide, so ±3.82), or it would
    // visibly vanish. The wrap at ±half the loop comes after that.
    const facing = (th: number) =>
      TRANSFORM_RADIUS + Math.cos(th) * (TRANSFORM_CAMERA - TRANSFORM_RADIUS);
    const flip = Math.acos(-TRANSFORM_RADIUS / (TRANSFORM_CAMERA - TRANSFORM_RADIUS));
    for (const lx of [-0.5, 0.5]) {
      const X = TRANSFORM_RADIUS * Math.sin(flip) + lx * Math.cos(flip);
      const Z = TRANSFORM_RADIUS * (1 - Math.cos(flip)) + lx * Math.sin(flip);
      expect(Z).toBeLessThan(TRANSFORM_CAMERA);
      expect((X * TRANSFORM_CAMERA) / (TRANSFORM_CAMERA - Z)).toBeGreaterThan(3.82);
    }
    const halfLoop = (TRANSFORM_FIGURES * TRANSFORM_STEP) / 2;
    const g = transformFanGeometry(halfLoop - 1e-6);
    expect(facing((-g.rotateY * Math.PI) / 180)).toBeLessThan(0);
    // Pairs cycle with the beam pair at the centre figure.
    const ids = transformFigurePairIds(TRANSFORM_FIGURES);
    expect(ids).toHaveLength(9);
    expect(ids[4]).toBe("bold-01");
    expect(new Set(ids).size).toBe(7);
  });

  it("showcases the template library in the second section", () => {
    expect(html.replace(/<[^>]+>/g, "")).toContain("Pick a template.");
    expect(html).toMatch(/Drop in your screenshots\. Download the ZIP\./);
    expect(html).toContain('href="#how-it-works"');
    // The green stat card advertises the real template count.
    expect(SHOWCASE_TEMPLATE_COUNT).toBe(TEMPLATES.length);
    expect(html).toMatch(new RegExp(`showcase-stat">${SHOWCASE_TEMPLATE_COUNT}<`));
    expect(html).toMatch(/templates for every kind of app/);
    expect(html).toMatch(/Browse templates/);
    expect(html).toMatch(/Nothing leaves/);
    expect(html).toMatch(/this tab\./);
    // Shape card (Air) and data card (Masthead): copy, shapes and data only.
    expect(html).toMatch(/In the builder/);
    expect(html.replace(/<[^>]+>/g, "")).toContain("Pick a template.");
    expect(html).toMatch(/Add your shots\./);
    expect(html).toMatch(/Template · Masthead/);
    expect(html).toMatch(/Big headlines that/);
    expect(html).toContain("showcase-aa");
    expect(html).toContain("showcase-spec-rows");
    // One composition: the actions overlay the mosaic stage between the
    // tall outer cards instead of sitting in a block above it.
    expect(html).toContain("showcase-stage");
    expect(html).toContain("showcase-actions-anchor");
    // The mosaic itself contains no <img> at all (hero fan is outside it).
    const showcaseHtml = html.slice(
      html.indexOf('class="showcase"'),
      html.indexOf('id="features"'),
    );
    expect(showcaseHtml.length).toBeGreaterThan(0);
    expect(showcaseHtml).not.toContain("<img");
    // Centre card links to the sizes band.
    expect(html).toMatch(/All store sizes/);
    expect(html).toMatch(/in one ZIP/);
    expect(html).toContain('href="#sizes"');
    // Lime card carries the free message (the green card owns the builder
    // link) and fans abstract sheets — no preview images.
    expect(showcaseHtml).toContain("showcase-sheet-fan");
    expect(html).toMatch(/Free forever\./);
    expect(html).toMatch(/See what.{0,6}s included/);
    // Lime card and right-hand short card both open the FAQ.
    expect(showcaseHtml).toMatch(/href="#faq"[^>]*showcase-card-fan/);
    expect(showcaseHtml.match(/href="#faq"/g)).toHaveLength(2);
    expect(html).toMatch(/Help when you/);
    expect(html).toMatch(/need it\./);
    expect(html).not.toContain("good-to-know");
  });

  it("replaces Good to know with How it works and orders the sections", () => {
    expect(html).not.toMatch(/Good to know/);
    expect(html.match(/id="how-it-works"/g)).toHaveLength(1);
    expect(html.match(/id="features"/g)).toHaveLength(1);
    const markers = [
      'id="raw-to-play"',
      'id="templates"',
      'id="features"',
      'id="sizes"',
      'id="how-it-works"',
      'id="faq"',
      'id="final-cta-heading"',
    ];
    const positions = markers.map((marker) => html.indexOf(marker));
    for (const position of positions) expect(position).toBeGreaterThan(-1);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  });

  it("renders the Builder features bento with counts pinned to real registries", () => {
    const featuresStart = html.indexOf('id="features"');
    const featuresHtml = html.slice(
      html.lastIndexOf("<section", featuresStart),
      html.lastIndexOf("<section", html.indexOf('id="sizes"')),
    );
    expect(featuresHtml.length).toBeGreaterThan(0);
    expect(featuresHtml).toContain('aria-labelledby="features-heading"');
    const text = featuresHtml
      .replace(/<[^>]+>/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/\s+/g, " ")
      .trim();
    expect(text).toContain("Make it yours.");
    expect(text).toContain("Change the background, words, colours or logo.");
    expect(LANDING_FEATURES).toHaveLength(4);
    for (const feature of LANDING_FEATURES) {
      expect(featuresHtml).toContain(`data-feature="${feature.id}"`);
      expect(text).toContain(feature.title);
      expect(text).toContain(feature.body);
    }
    expect(Object.keys(FEATURE_VISUALS)).toEqual(LANDING_FEATURES.map((f) => f.id));
    // Counts shown in the copy must match the shipped registries.
    expect(LANDING_FEATURE_COUNTS.backgrounds).toBe(PRESETS.length);
    expect(LANDING_FEATURE_COUNTS.fontPairings).toBe(PAIRINGS.length);
    expect(text).toContain(`${PRESETS.length} backgrounds`);
    expect(text).toContain(`${PAIRINGS.length} font pairings`);
    expect(LANDING_FEATURES.find((f) => f.id === "panels")?.body).toMatch(
      /statement, feature, stat, proof, compare or call to action/,
    );
    // The bento is built from CSS/SVG, type and named tokens only.
    expect(featuresHtml).not.toContain("<img");
    expect(featuresHtml).not.toContain("data:");
    expect(featuresHtml).not.toMatch(/auto.?capture|ADB|cloud|APK/i);
  });

  it("renders How it works with three steps and the sample-set entry", () => {
    const howStart = html.indexOf('id="how-it-works"');
    const howHtml = html.slice(
      html.lastIndexOf("<section", howStart),
      html.lastIndexOf("<section", html.indexOf('id="faq"')),
    );
    expect(howHtml.length).toBeGreaterThan(0);
    expect(howHtml).toContain('aria-labelledby="how-it-works-heading"');
    const text = howHtml
      .replace(/<[^>]+>/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/\s+/g, " ")
      .trim();
    expect(text).toContain("How it works");
    expect(text).toContain("Add your screenshots, pick a look, download the ZIP.");
    expect(HOW_IT_WORKS_STEPS).toHaveLength(3);
    for (const step of HOW_IT_WORKS_STEPS) {
      expect(howHtml).toContain(`data-step="${step.id}"`);
      expect(text).toContain(step.title);
      expect(text).toContain(step.body);
    }
    expect(Object.keys(STEP_VISUALS)).toEqual(HOW_IT_WORKS_STEPS.map((s) => s.id));
    // Template count in the copy stays pinned to the registry.
    expect(SHOWCASE_TEMPLATE_COUNT).toBe(TEMPLATES.length);
    expect(text).toContain(`${TEMPLATES.length} templates`);
    // Existing raw/play renders are reused for the step illustrations.
    for (const file of [
      "raw-today.webp",
      "raw-goals.webp",
      "play-pop-01.webp",
      "play-bold-01.webp",
      "play-tint-01.webp",
    ]) {
      expect(howHtml).toContain(`/landing/transform/${file}`);
    }
    expect(howHtml).toContain("1179×2556");
    expect(howHtml).toContain("1320×2868");
    expect(howHtml).toContain("1080×1920");
    expect(howHtml).toContain("1024×500");
    expect(howHtml).toContain("README.txt");
    expect(howHtml).not.toContain("data:");
    // Primary CTA and the sample-set entry both open the builder.
    expect(howHtml).toMatch(/href="\/build"[^>]*>Make a set/);
    expect(howHtml).toMatch(/href="\/build"[^>]*>Try the sample set/);
    expect(SAMPLE_SET_KEY).toBe("shotneo.ui.samples");
    expect(readFileSync("src/app/components/LandingHowItWorks.tsx", "utf-8")).toContain(
      'to="/build"',
    );
  });

  it("marks the sample set before sending the visitor to the builder", () => {
    const setItem = vi.fn();
    vi.stubGlobal("window", { localStorage: { setItem } });
    try {
      markSampleSet();
    } finally {
      vi.unstubAllGlobals();
    }
    expect(setItem).toHaveBeenCalledWith("shotneo.ui.samples", "1");

    // Blocked storage must not throw or stop the link navigating.
    vi.stubGlobal("window", {
      localStorage: {
        setItem: () => {
          throw new Error("storage blocked");
        },
      },
    });
    try {
      expect(() => markSampleSet()).not.toThrow();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("renders the launch band above the footer with a spiral whirl", () => {
    expect(html).toContain("Announcing our Launch");
    expect(html).toMatch(/Connecting you to/);
    expect(html).toMatch(/experiences/);
    expect(html).toContain("Browse Venues");
    expect(html).toContain("Contact Us");
    expect(html).toContain("launch-band");
    // Migrated launch band: Tailwind utilities provide the two-theme
    // surface (light white/ink, dark night/white) and section spacing.
    expect(html).toContain("dark:bg-night");
    // Live whirl canvas over a static fallback layer of DOM tiles
    // under two fade masks (radial around the text, vertical at the
    // band's top/bottom edges).
    expect(html).toContain("<canvas");
    expect(html).toContain("launch-whirl");
    expect(html).toContain("launch-whirl-fade");
    expect(html).toContain("launch-card");
    expect(html).toContain("launch-orbit");
    expect(html).toContain("launch-fade-center");
    expect(html).toContain("launch-fade-y");
    expect(html).not.toContain("launch-lane-");
    expect(html).not.toContain("launch-ring");
    // Fallback tiles are the photographic /launch thumbnails,
    // nothing inline. Exactly the 26 photos, each used once.
    expect(html).toContain("/launch/party-dance.webp");
    expect(html).toContain("/launch/dj.webp");
    expect(html).toContain("/launch/wedding-dance.webp");
    const srcs = html.match(/\/launch\/[a-z-]+\.webp/g) ?? [];
    expect(srcs).toHaveLength(26);
    expect(new Set(srcs).size).toBe(26);
    expect(html).not.toContain("data:");
  });

  it("samples the spiral by arc length from the outer edge to the centre", () => {
    expect(LAUNCH_PHOTOS).toHaveLength(26);
    expect(new Set(LAUNCH_PHOTOS).size).toBe(26);
    // Exactly three visible circles, one slot per photo.
    expect(LAUNCH_SPIRAL.turns).toBe(3);
    expect(LAUNCH_SPIRAL.slots).toBe(26);
    expect(LAUNCH_SPIRAL.slots).toBe(LAUNCH_PHOTOS.length);
    // Tiles are portrait (3:4), cover-cropping the landscape photos.
    expect(LAUNCH_TILE_ASPECT).toBeLessThan(1);
    expect(LAUNCH_TILE_ASPECT).toBeCloseTo(0.75, 6);
    // Frac 0 is the outer edge at angle 0 (right, y down); the last
    // fraction lands essentially on the centre.
    const start = launchSpiralPoint(0);
    expect(start.x).toBeCloseTo(1, 6);
    expect(start.y).toBeCloseTo(0, 6);
    expect(start.radius).toBeCloseTo(1, 6);
    expect(launchSpiralPoint(0.999999).radius).toBeLessThan(0.001);
    // Radius shrinks monotonically along the path.
    let prevRadius = Number.POSITIVE_INFINITY;
    for (let i = 0; i < 100; i++) {
      const p = launchSpiralPoint(i / 100);
      expect(p.radius).toBeLessThanOrEqual(prevRadius + 1e-9);
      expect(Math.hypot(p.x, p.y)).toBeCloseTo(p.radius, 6);
      prevRadius = p.radius;
    }
    // Equal arc fractions cover equal path length: slots spaced by
    // arc length keep even pitch all the way in.
    const arcLength = (a: number, b: number, steps = 240) => {
      let length = 0;
      let prev = launchSpiralPoint(a);
      for (let i = 1; i <= steps; i++) {
        // Frac 1 wraps to the outer edge; stop just short of it.
        const f = Math.min(a + ((b - a) * i) / steps, 1 - 1e-9);
        const p = launchSpiralPoint(f);
        length += Math.hypot(p.x - prev.x, p.y - prev.y);
        prev = p;
      }
      return length;
    };
    const total = arcLength(0, 1);
    for (const [a, b] of [
      [0, 0.25],
      [0.25, 0.5],
      [0.5, 0.75],
      [0.75, 1],
    ] as const) {
      expect(Math.abs(arcLength(a, b) - total / 4)).toBeLessThan(total * 0.03);
    }
    // Fractions wrap around the loop.
    const wrapped = launchSpiralPoint(0.25);
    for (const f of [1.25, -0.75, 2.25]) {
      const p = launchSpiralPoint(f);
      expect(p.x).toBeCloseTo(wrapped.x, 6);
      expect(p.y).toBeCloseTo(wrapped.y, 6);
    }
    // Tiles orient along the tangent: unit tangent everywhere, and
    // at the rightmost entry point travel is clockwise (downward).
    for (let i = 0; i < 40; i++) {
      const p = launchSpiralPoint(i / 40);
      expect(Math.hypot(p.tx, p.ty)).toBeCloseTo(1, 6);
    }
    expect(start.ty).toBeGreaterThan(0.95);
  });

  it("shrinks and fades tiles toward the centre as the whirl advances", () => {
    // Size attenuation: full size at the edge, strictly smaller
    // inward, vanishing at the centre.
    expect(launchSpiralScale(1)).toBeCloseTo(1, 6);
    expect(launchSpiralScale(0.5)).toBeCloseTo(0.5 ** LAUNCH_SPIRAL.attenuation, 6);
    expect(launchSpiralScale(0.25)).toBeLessThan(launchSpiralScale(0.5));
    expect(launchSpiralScale(0)).toBe(0);
    // Alpha: invisible at both ends of the path, solid in between,
    // half-way through each fade window.
    const { fade } = LAUNCH_SPIRAL;
    expect(launchSpiralAlpha(0)).toBe(0);
    expect(launchSpiralAlpha(fade / 2)).toBeCloseTo(0.5, 6);
    expect(launchSpiralAlpha(0.5)).toBe(1);
    expect(launchSpiralAlpha(1 - fade / 2)).toBeCloseTo(0.5, 6);
    // The whirl is a rigid advance along the path: one full period
    // returns every tile to its start, and intermediate offsets
    // move every slot by the same arc amount.
    expect(launchWhirlOffset(0)).toBeCloseTo(LAUNCH_SPIRAL.start, 6);
    expect(launchWhirlOffset(LAUNCH_SPIRAL.period)).toBeCloseTo(
      LAUNCH_SPIRAL.start,
      6,
    );
    for (const t of [0, 3.7, 41.9, 200.5]) {
      const at = launchSpiralPoint(0.3 + launchWhirlOffset(t));
      const expected = launchSpiralPoint(0.3 + LAUNCH_SPIRAL.start + t / LAUNCH_SPIRAL.period);
      expect(at.x).toBeCloseTo(expected.x, 6);
      expect(at.y).toBeCloseTo(expected.y, 6);
    }
  });

  it("names the exact export sizes and answers common questions", () => {
    // Required medium is led by 1206×2622; 1320×2868 is the optional large class.
    expect(html).toContain("1206×2622");
    expect(html).toContain("1320×2868");
    expect(html).toMatch(/iPhone medium · required/);
    expect(html).toMatch(/iPhone large · optional/);
    expect(html).toContain("1080×1920");
    expect(html).toMatch(/Which sizes do I get\?/);
    expect(html).toMatch(/Are my screenshots uploaded anywhere\?/);
  });

  it("renders the redesigned FAQ with four category tabs and all answers", () => {
    const faqHtml = html.slice(
      html.indexOf('id="faq"'),
      html.indexOf('id="final-cta-heading"'),
    );
    expect(faqHtml).toContain('role="tablist"');
    expect(faqHtml).toContain("Questions? Look here.");
    expect(faqHtml).toContain("faq-title-outline");
    for (const label of ["General", "Privacy", "Sizes", "Publishing"]) {
      expect(faqHtml).toContain(`>${label}</button>`);
    }
    expect(faqHtml.match(/role="tab"/g)).toHaveLength(4);
    expect(faqHtml.match(/role="tabpanel"/g)).toHaveLength(4);
    expect(faqHtml.match(/<details /g)).toHaveLength(5);
    // Each answer collapses inside the same card as its question.
    expect(faqHtml.match(/class="faq-answer-clip"/g)).toHaveLength(5);
    expect(faqHtml).toContain('name="faq-general" open=""');
    expect(faqHtml).toContain('id="faq-panel-privacy" role="tabpanel" aria-labelledby="faq-tab-privacy" hidden=""');
  });
});

describe("landing screen network", () => {
  it("makes no fetch calls while rendering", () => {
    const calls: unknown[] = [];
    const realFetch = globalThis.fetch;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    globalThis.fetch = ((...args: any[]) => {
      calls.push(args[0]);
      return Promise.resolve(new Response("")) as any;
    }) as typeof fetch;
    try {
      renderToStaticMarkup(
        <MemoryRouter>
          <LandingScreen />
        </MemoryRouter>,
      );
    } finally {
      globalThis.fetch = realFetch;
    }
    expect(calls).toEqual([]);
  });
});
