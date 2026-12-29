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
  HOW_IT_WORKS_STEPS,
  SAMPLE_SET_KEY,
  STEP_VISUALS,
  markSampleSet,
} from "../src/app/components/LandingHowItWorks";
import { SHOWCASE_TEMPLATE_COUNT } from "../src/app/components/LandingShowcase";
import { HERO_TAG_SCENES, HERO_TAG_STYLES } from "../src/app/components/HeroTags";
import {
  TRANSFORM_ASPECT,
  TRANSFORM_CAMERA,
  TRANSFORM_CARD_GAP,
  TRANSFORM_CENTRE_PAIR_INDEX,
  TRANSFORM_FALLBACK_FIGURES,
  TRANSFORM_FIGURES,
  TRANSFORM_FRONT_Z,
  TRANSFORM_PAIRS,
  TRANSFORM_PITCH,
  TRANSFORM_RADIUS,
  TRANSFORM_RETREAT,
  TRANSFORM_STEP,
  transformCardPose,
  transformCardScale,
  transformFigurePairIds,
  transformGreenWeight,
  transformProjectedX,
  transformSplitFraction,
  transformSplitPercent,
  transformWrapU,
} from "../src/app/components/LandingTransform";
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
    expect(html).toMatch(/class="sticker-btn sticker-btn-sm fan-cta/);
    expect(html).not.toContain("fan-cta-arrow");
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

  it("renders the Sizes in the zip bento with no signup language", () => {
    // The scaling reference layout now carries only the sizes section data.
    expect(html).toContain('id="sizes"');
    const sizesText = html.replace(/<[^>]+>/g, "");
    expect(sizesText).toContain("Sizes in the zip");
    expect(sizesText.match(/Sizes in the zip/g)).toHaveLength(1);
    expect(sizesText).not.toContain("Sizes in the ZIP");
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
    // SSR/no-WebGL fallback carries eleven figures (the wrap is past the frame
    // edge), serving the fourteen paired WebPs with cycled duplicates (no
    // inline data, no labels).
    const bandHtml = html.slice(
      html.indexOf('id="raw-to-play"'),
      html.indexOf('id="templates"'),
    );
    expect(bandHtml.length).toBeGreaterThan(0);
    const srcs = bandHtml.match(/\/landing\/transform\/(?:raw|play)-[a-z0-9-]+\.webp/g) ?? [];
    expect(srcs).toHaveLength(22);
    expect(new Set(srcs).size).toBe(14);
    expect(transformFigurePairIds(TRANSFORM_FALLBACK_FIGURES)).toHaveLength(11);
    expect(transformFigurePairIds(TRANSFORM_FALLBACK_FIGURES)[5]).toBe("bold-01");
    expect(bandHtml.match(/class="t-fallback-card"/g)).toHaveLength(11);
    expect(bandHtml).toContain("t-fallback-img--play");
    expect(bandHtml).toContain("clip-path");
    expect(bandHtml).toContain("t-doodle");
    expect(bandHtml).toContain("Elevate");
    expect(bandHtml).toContain("your brand");
    expect(bandHtml).toMatch(/It(?:&#x27;|')s free/);
    // CTA moved below the full-bleed image strip.
    expect(bandHtml.indexOf("t-cta-wrap")).toBeGreaterThan(bandHtml.indexOf("t-stage"));
    expect(bandHtml.indexOf("Make Play screenshots")).toBeGreaterThan(bandHtml.indexOf("t-stage"));
    expect(bandHtml).not.toContain("t-slot-");
    expect(bandHtml).not.toContain("PLAY STORE ·");
    expect(bandHtml).not.toContain("data:");
    expect(html.indexOf('id="raw-to-play"')).toBeLessThan(html.indexOf('id="templates"'));
  });

  it("aligns every requested landing section to the shared shell", () => {
    // The hero fan, the Sizes bento, the showcase head, raw-to-Play copy,
    // how it works, the full-bleed FAQ band, the final CTA, the launch band
    // and the footer.
    const shells = html.match(/class="[^"]*landing-shell[^"]*"/g) ?? [];
    expect(shells).toHaveLength(10);
    expect(html).toContain('class="hero-fan landing-shell');
    expect(html).toContain('class="landing-shell relative z-30 text-center"');
    expect(html).toContain('class="landing-shell relative z-30 flex justify-center"');
    expect(html).toContain('id="how-it-works"');
  });

  it("themes the full-bleed raw-to-Play band and uses real card heights", () => {
    const css = readFileSync("src/styles.css", "utf-8");
    const component = readFileSync("src/app/components/LandingTransform.tsx", "utf-8");
    const scene = readFileSync("src/app/components/landingTransformScene.ts", "utf-8");
    const lightBlock = css.match(/\.transform-band \{([\s\S]*?)\n\}/)?.[1] ?? "";
    const darkBlock =
      css.match(/:root\[data-theme="dark"\] \.transform-band \{([\s\S]*?)\n\}/)?.[1] ?? "";
    // Light: white field, dark text, soft olive glow.
    expect(lightBlock).toContain("--tf-bg: #ffffff;");
    expect(lightBlock).toContain("--t-card-w: clamp(9vw, 17vh, 11vw);");
    expect(lightBlock).toContain("--t-stage-h: calc(var(--t-card-w) * 2.67949);");
    expect(lightBlock).toContain("--tf-fg: #171410;");
    expect(lightBlock).toContain("--tf-muted: #5c574d;");
    expect(lightBlock).toContain("--tf-cta-bg: #171410;");
    expect(lightBlock).toContain("--tf-wash-blend: normal;");
    expect(lightBlock).toContain("--tf-dust-composite: source-over;");
    expect(lightBlock).toContain("--tf-doodle-ink: #4f4a41;");
    // Dark: the sampled black/lime reference, unchanged.
    expect(darkBlock).toContain("--tf-bg: #000;");
    expect(darkBlock).toContain("--tf-fg: #ffffff;");
    expect(darkBlock).toContain("--tf-card-bg: #0c0c0c;");
    expect(darkBlock).toContain("--tf-wash-blend: screen;");
    expect(darkBlock).toContain("--tf-dust-rgb: 214, 240, 170;");
    expect(darkBlock).toContain("--tf-dust-composite: lighter;");
    // Mobile card width lives in the stylesheet token (inline styles would
    // override the media query), scaled with the full-bleed strip.
    expect(css).toContain("--t-card-w: clamp(12vw, 16vh, 26vw);");
    // Full-bleed: no shared-column cap and no edge fade mask.
    expect(lightBlock).not.toContain("1030px");
    expect(lightBlock).not.toContain("--t-card-ar");
    expect(lightBlock).not.toContain("mask-image");
    expect(css).not.toContain(".transform-band .t-fan-strip");
    expect(component).not.toContain("1030px");
    expect(component).not.toContain("t-fan-strip");
    expect(component).not.toContain("aspectRatio");
    // The fallback takes its height from the real image: no aspect-ratio or
    // height on the card, and the raw image is height:auto.
    const fallbackCardBlock =
      css.match(/\.transform-band \.t-fallback-card \{([\s\S]*?)\n\}/)?.[1] ?? "";
    expect(fallbackCardBlock).not.toContain("aspect-ratio");
    expect(fallbackCardBlock).not.toContain("height:");
    const fallbackImgBlock =
      css.match(/\.transform-band \.t-fallback-img \{([\s\S]*?)\n\}/)?.[1] ?? "";
    expect(fallbackImgBlock).toContain("height: auto;");
    // The Three.js scene is lazy, builds real extruded slabs and honours
    // reduced motion / visibility / cleanup.
    expect(component).toContain('import("./landingTransformScene")');
    expect(component).toContain("t-scene-canvas");
    expect(component).toContain("t-fallback");
    expect(component).toContain("t-stage-halo");
    expect(component).toContain("t-stage-beam");
    expect(scene).toContain("WebGLRenderer");
    expect(scene).toContain("ExtrudeGeometry");
    expect(scene).toContain("RoomEnvironment");
    // Cards keep their bevels and lighting but cast no ghost shadows behind
    // the fan (the dark smears below the strip).
    expect(scene).not.toContain("ShadowMaterial");
    expect(scene).not.toContain("shadowMap");
    expect(scene).not.toContain("castShadow");
    expect(scene).toContain("prefers-reduced-motion: reduce");
    expect(scene).toContain("ResizeObserver");
    expect(scene).toContain("IntersectionObserver");
    expect(scene).toContain("transformSplitFraction");
    // The component carries no fixed dark chrome or gradients of its own.
    for (const fixed of ["bg-black", "text-white", "#0c0c0c", "mix-blend-screen", "#cff67f"]) {
      expect(component).not.toContain(fixed);
    }
    expect(css).toContain("var(--tf-halo)");
    expect(css).toContain("var(--tf-beam-bg)");
    expect(css).toContain("var(--tf-card-bg)");
    // Dust and scene re-read their tokens when data-theme flips.
    expect(component).toContain("--tf-dust-rgb");
    expect(component).toContain('attributeFilter: ["data-theme"]');
    expect(component.match(/themeWatch\.disconnect\(\)/g)).toHaveLength(2);
    expect(scene).toContain('attributeFilter: ["data-theme"]');
    // SSR markup: token-driven, full-bleed, no old masked central column.
    const bandHtml = html.slice(
      html.indexOf('id="raw-to-play"'),
      html.indexOf('id="templates"'),
    );
    expect(bandHtml).toContain("transform-band");
    expect(bandHtml).toContain("t-fallback");
    expect(bandHtml).not.toContain("bg-black");
    expect(bandHtml).not.toContain("t-fan-strip");
    expect(bandHtml).not.toContain("aspect-ratio");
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
    expect(contrast("#4f4a41", "#ffffff")).toBeGreaterThan(7);
    expect(contrast("#fffef9", "#171410")).toBeGreaterThan(12);
    expect(contrast("#5e7a1c", "#ffffff")).toBeGreaterThan(3);
  });

  it("curves cards around a circular fan", () => {
    // True 9:16 cards on a cylinder: one card pitch is their chord angle.
    expect(TRANSFORM_ASPECT).toBeCloseTo(9 / 16, 6);
    expect(TRANSFORM_STEP).toBeCloseTo(1 + TRANSFORM_CARD_GAP, 6);
    expect(2 * TRANSFORM_RADIUS * Math.sin(TRANSFORM_PITCH / 2)).toBeCloseTo(
      TRANSFORM_STEP,
      8,
    );
    // Centre card faces straight at the camera and, because the whole
    // cylinder is pushed back, sits behind the beam plane.
    const centre = transformCardPose(0);
    expect(centre.x).toBe(0);
    expect(centre.z).toBe(-TRANSFORM_RETREAT);
    expect(centre.z).toBeLessThan(0);
    expect(centre.rotateY).toBe(0);
    // Left/right neighbours swing toward the camera and turn inward to face
    // the cylinder axis; the fan is mirror-symmetric.
    const left = transformCardPose(-1);
    const right = transformCardPose(1);
    expect(left.x).toBeLessThan(0);
    expect(right.x).toBeGreaterThan(0);
    expect(left.x).toBeCloseTo(-right.x, 8);
    expect(left.z).toBeGreaterThan(centre.z);
    expect(left.z).toBeCloseTo(right.z, 8);
    expect(left.rotateY).toBeGreaterThan(0);
    expect(right.rotateY).toBeLessThan(0);
    expect(left.rotateY).toBeCloseTo(-right.rotateY, 8);
    // Outer cards come even closer and turn further, so they grow on screen.
    const outerLeft = transformCardPose(-3);
    const outerRight = transformCardPose(3);
    expect(outerLeft.z).toBeGreaterThan(left.z);
    expect(outerLeft.rotateY).toBeGreaterThan(left.rotateY);
    expect(outerLeft.x).toBeCloseTo(-outerRight.x, 8);
    expect(outerLeft.z).toBeCloseTo(outerRight.z, 8);
    expect(outerLeft.rotateY).toBeCloseTo(-outerRight.rotateY, 8);
    expect(outerLeft.z).toBeCloseTo(
      TRANSFORM_RADIUS * (1 - Math.cos(3 * TRANSFORM_PITCH)) - TRANSFORM_RETREAT,
      8,
    );
    expect(outerLeft.rotateY).toBeCloseTo(3 * TRANSFORM_PITCH, 8);
    expect(Math.abs(outerLeft.rotateY)).toBeGreaterThan(0.6);
    expect(Math.abs(outerLeft.rotateY)).toBeLessThan(Math.PI / 2);
    // The centre renders smaller than one world card, and the outer cards
    // are noticeably larger than the middle ones: the wall recedes.
    const centreScale = transformCardScale(centre.z);
    expect(centreScale).toBeCloseTo(
      TRANSFORM_CAMERA / (TRANSFORM_CAMERA + TRANSFORM_RETREAT),
      8,
    );
    expect(centreScale).toBeLessThan(1);
    expect(transformCardScale(left.z)).toBeGreaterThan(centreScale);
    expect(transformCardScale(outerLeft.z)).toBeGreaterThan(transformCardScale(left.z));
    expect(transformCardScale(outerLeft.z)).toBeGreaterThan(centreScale * 1.2);
    expect(TRANSFORM_CAMERA).toBeGreaterThan(outerLeft.z);
    // Screen-space centres march outward and their spacing widens like a
    // circular wall, instead of a flat uniform row.
    const projected = [0, 1, 2, 3].map((u) => transformProjectedX(transformCardPose(u)));
    for (let i = 1; i < projected.length; i++) {
      expect(projected[i]!).toBeGreaterThan(projected[i - 1]!);
    }
    const gaps = projected.slice(1).map((x, i) => x - projected[i]!);
    for (let i = 1; i < gaps.length; i++) {
      expect(gaps[i]!).toBeGreaterThan(gaps[i - 1]!);
    }
  });

  it("splits each card exactly at the centre beam", () => {
    const splitAt = (u: number) => {
      const pose = transformCardPose(u);
      return transformSplitFraction(pose.x, pose.rotateY, TRANSFORM_FRONT_Z);
    };
    // Centre card is half raw / half Play.
    expect(splitAt(0)).toBeCloseTo(0.5, 6);
    // Left neighbours are wholly raw, right neighbours wholly Play.
    expect(splitAt(-1)).toBe(1);
    expect(splitAt(1)).toBe(0);
    expect(splitAt(-2)).toBe(1);
    expect(splitAt(2)).toBe(0);
    // The split sweeps monotonically as a card crosses the beam.
    const sweep = [-0.3, -0.15, 0, 0.15, 0.3].map(splitAt);
    for (let i = 1; i < sweep.length; i++) {
      expect(sweep[i]!).toBeLessThan(sweep[i - 1]!);
    }
    expect(sweep[0]!).toBeGreaterThan(0.5);
    expect(sweep[sweep.length - 1]!).toBeLessThan(0.5);
    // The beam crossing follows the card's yaw and proud image-face depth.
    expect(sweep[0]!).toBeCloseTo(
      0.5 +
        (TRANSFORM_RADIUS - TRANSFORM_FRONT_Z) *
          Math.tan(0.3 * TRANSFORM_PITCH),
      6,
    );
    // Percentage helpers clamp instead of diverging.
    expect(transformSplitPercent(0, 0, 0)).toBeCloseTo(50, 6);
    expect(transformSplitPercent(-100, 0, 0)).toBe(100);
    expect(transformSplitPercent(100, 0, 0)).toBe(0);
    expect(transformSplitPercent(-0.25, 0, 0)).toBeCloseTo(75, 6);
    expect(transformSplitPercent(0.25, 0, 0)).toBeCloseTo(25, 6);
    expect(transformSplitPercent(10, 0, 0)).toBe(0);
    // Yaw foreshortens the face: the beam crossing moves toward the inner edge.
    expect(transformSplitFraction(-0.1, 1, 0)).toBeCloseTo(0.1 / Math.cos(1) + 0.5, 6);
    // A proud image face on a turned card shifts the crossing off centre.
    expect(transformSplitFraction(0, 0.5, 0.2)).toBeCloseTo(
      -(0.2 * Math.sin(0.5)) / Math.cos(0.5) + 0.5,
      6,
    );
  });

  it("wraps the circular fan off screen and keeps the beam pair at the centre", () => {
    const span = TRANSFORM_FIGURES;
    expect(span).toBe(11);
    expect(transformWrapU(0, span)).toBe(0);
    expect(transformWrapU(span, span)).toBe(0);
    expect(transformWrapU(span / 2, span)).toBeCloseTo(-span / 2, 6);
    expect(transformWrapU(-span / 2, span)).toBeCloseTo(-span / 2, 6);
    expect(transformWrapU(span + 1, span)).toBeCloseTo(transformWrapU(1, span), 6);
    // At ±5.5 pitches the wrap sits far outside even the widest viewport the
    // 9vw card-width floor allows (11.1 card widths, half width 5.56), so the
    // jump is never seen.
    const wrapPose = transformCardPose(span / 2);
    const wrapScreenX = Math.abs(transformProjectedX(wrapPose));
    expect(wrapScreenX).toBeGreaterThan(8);
    expect(wrapScreenX).toBeGreaterThan(
      11.12 / 2 + transformCardScale(wrapPose.z) * 0.5,
    );
    // Cards still on screen face the camera; the wall has not turned past 90°.
    for (let u = -4.8; u <= 4.8; u += 0.3) {
      expect(Math.abs(transformCardPose(u).rotateY)).toBeLessThan(Math.PI / 2);
    }
    // Pairs cycle with the beam pair at the centre figure.
    expect(TRANSFORM_CENTRE_PAIR_INDEX).toBe(3);
    const ids = transformFigurePairIds(TRANSFORM_FIGURES);
    expect(ids).toHaveLength(11);
    expect(ids[5]).toBe("bold-01");
    expect(new Set(ids).size).toBe(7);
    const fallbackIds = transformFigurePairIds(TRANSFORM_FALLBACK_FIGURES);
    expect(fallbackIds).toHaveLength(11);
    expect(fallbackIds[5]).toBe("bold-01");
    expect(transformFigurePairIds(15)[7]).toBe("bold-01");
    // Olive wash takes the beam card and fades out within one neighbour step.
    expect(transformGreenWeight(0)).toBe(1);
    expect(transformGreenWeight(0.45)).toBe(1);
    expect(transformGreenWeight(1.2)).toBe(0);
    expect(transformGreenWeight(3)).toBe(0);
    const falloff = [0, 0.3, 0.6, 0.9, 1.2].map(transformGreenWeight);
    for (let i = 1; i < falloff.length; i++) {
      expect(falloff[i]!).toBeLessThanOrEqual(falloff[i - 1]!);
    }
    expect(transformGreenWeight(1)).toBeGreaterThan(0);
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
      html.indexOf('id="sizes"'),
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
    expect(showcaseHtml).toMatch(/class="showcase-card showcase-card-short[^"]*\bno-underline\b/);
    expect(html).toMatch(/Help when you/);
    expect(html).toMatch(/need it\./);
    expect(html).not.toContain("good-to-know");
  });

  it("replaces Good to know with How it works and orders the sections", () => {
    expect(html).not.toMatch(/Good to know/);
    expect(html.match(/id="how-it-works"/g)).toHaveLength(1);
    expect(html).not.toContain('id="features"');
    const markers = [
      'id="raw-to-play"',
      'id="templates"',
      'id="sizes"',
      'id="how-it-works"',
      'id="faq"',
      'id="final-cta-heading"',
    ];
    const positions = markers.map((marker) => html.indexOf(marker));
    for (const position of positions) expect(position).toBeGreaterThan(-1);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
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
    // Cards are borderless stages with hooked, looping illustrations.
    const stages = howHtml.match(/<div[^>]*class="how-stage[^"]*"[^>]*>/g) ?? [];
    expect(stages).toHaveLength(3);
    for (const stage of stages) expect(stage).not.toContain("border");
    expect(howHtml).toContain("how-tilt");
    expect(howHtml).toContain("how-drop-ring--a");
    expect(howHtml).toContain("how-look-pick");
    expect(howHtml).toContain("how-palette");
    expect(howHtml).toContain("how-zip-row");
    const howSource = readFileSync("src/app/components/LandingHowItWorks.tsx", "utf-8");
    expect(howSource).toContain("useHowItWorksMotion");
    expect(howSource).not.toContain("border border-edge");
    const motionSource = readFileSync("src/app/components/howItWorksMotion.ts", "utf-8");
    expect(motionSource).toContain("prefers-reduced-motion: reduce");
    expect(motionSource).toContain("IntersectionObserver");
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
    // Primary CTA and the sample-set entry both open the builder. The sample
    // link's label carries the shared squiggle instead of a straight underline.
    expect(howHtml).toMatch(/href="\/build"[^>]*>Make a set/);
    expect(howHtml).toMatch(
      /class="squiggle-trigger[^"]*"[^>]*href="\/build"[^>]*><span class="squiggle">Try the sample set<\/span>/,
    );
    expect(howHtml).toContain("squiggle-trigger");
    expect(howHtml).toContain('<span class="squiggle">Try the sample set</span>');
    expect(howHtml).not.toContain("underline decoration-edge");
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

  it("gives the final CTA a looping capture → launch → tap scene", () => {
    const ctaStart = html.indexOf('class="final-cta ');
    const ctaEnd = html.indexOf("launch-band", ctaStart);
    expect(ctaStart).toBeGreaterThan(-1);
    expect(ctaEnd).toBeGreaterThan(ctaStart);
    const ctaHtml = html.slice(ctaStart, ctaEnd);
    expect(ctaHtml).toContain('id="final-cta-heading"');
    expect(ctaHtml).toContain("data-final-card");
    // The scene owns the entrance now, so the generic section reveal is gone.
    expect(ctaHtml).not.toContain("data-reveal");

    // Decorative motion hooks: raw-tile capture, ready-tile results, the pair
    // FX layer, the headline swash, avatar emote and CTA tap choreography.
    for (const hook of [
      "data-final-raw",
      "data-final-ready",
      "data-final-scan",
      "data-final-flash",
      "data-final-bracket",
      "data-final-selectbox",
      "data-final-handle",
      "data-final-seal",
      'data-final-glyph="pink"',
      'data-final-glyph="violet"',
      'data-final-glyph="lime"',
      "data-final-bar",
      "data-final-trail",
      "data-final-flight",
      "data-final-flight-spark",
      "data-final-ghost",
      "data-final-cta",
      "data-final-cta-sheen",
      "data-final-ripple",
      "data-final-cursor",
      "data-final-cta-burst",
      "data-final-swash",
      "data-final-emote",
      "data-final-sparkle",
      "data-final-sheen",
    ]) {
      expect(ctaHtml, hook).toContain(hook);
    }

    // Rest state stays complete: copy, link, fanned cards and the shipped
    // capture reused by the flight card. No inline data images.
    expect(ctaHtml).toContain("Your first set takes a");
    expect(ctaHtml).toContain("minute.");
    expect(ctaHtml).toContain("It\u2019s free. No account or watermark, and your screenshots stay in this tab.");
    expect(ctaHtml).toMatch(/href="\/build"[^>]*>Make a set/);
    expect(ctaHtml).toContain('fill="#ff6b9a"');
    expect(ctaHtml).toContain('fill="#7c6cf0"');
    expect(ctaHtml).toContain('fill="#e8f51d"');
    expect(ctaHtml).toContain("/landing/transform/raw-today.webp");
    expect(ctaHtml).not.toContain("data:");

    const ctaSource = readFileSync("src/app/components/LandingFinalCta.tsx", "utf-8");
    expect(ctaSource).toContain("useFinalCtaMotion");
    const motionSource = readFileSync("src/app/components/finalCtaMotion.ts", "utf-8");
    expect(motionSource).toContain("prefers-reduced-motion: reduce");
    expect(motionSource).toContain("IntersectionObserver");
    expect(motionSource).toContain("visibilitychange");
    expect(motionSource).toContain("MotionPathPlugin");
    expect(motionSource).toContain("repeat: -1");

    // FX layers start hidden in CSS so SSR / no-JS / reduced motion show the
    // finished static banner until GSAP takes over.
    const css = readFileSync("src/styles.css", "utf-8");
    expect(css).toMatch(/\.fc-seal \{[\s\S]*?opacity: 0;/);
    expect(css).toMatch(/\[data-final-sheen\] \{\s*opacity: 0;\s*\}/);
  });

  it("gives the Sizes in the zip bento a looping spec-check scene", () => {
    const start = html.indexOf('id="sizes"');
    const end = html.indexOf('id="how-it-works"', start);
    expect(start).toBeGreaterThan(-1);
    expect(end).toBeGreaterThan(start);
    const sizesHtml = html.slice(start, end);

    // Decorative motion hooks for the spec-check run: capture, flights,
    // highlights, seals, frames, ghost chips, CTA tap and ambient layers.
    for (const hook of [
      "data-scaling-heading-icon",
      "data-scaling-heading-accent",
      "data-sizes-swash",
      "data-sizes-mosaic",
      "data-sizes-lattice-sheen",
      "data-sizes-scan",
      "data-sizes-flash",
      "data-sizes-selectbox",
      "data-sizes-handle",
      "data-sizes-shot-check",
      "data-sizes-cta",
      "data-sizes-cta-sheen",
      "data-sizes-ripple",
      "data-sizes-cursor",
      "data-sizes-cta-burst",
      "data-sizes-mark",
      "data-sizes-caliper",
      'data-sizes-seal="stat"',
      'data-sizes-seal="optional"',
      'data-sizes-seal="play-0"',
      'data-sizes-seal="play-1"',
      "data-sizes-optional-frame",
      "data-sizes-play-frame",
      "data-sizes-sheen",
      "data-sizes-fx",
      'data-sizes-trail="a"',
      'data-sizes-trail="b"',
      'data-sizes-trail="c"',
      'data-sizes-flight="shot"',
      'data-sizes-flight="token"',
      'data-sizes-flight="check"',
      'data-sizes-flight-spark="a"',
      'data-sizes-ghost="done"',
      'data-sizes-ghost="soon"',
      "data-sizes-sparkle",
    ]) {
      expect(sizesHtml, hook).toContain(hook);
    }

    // Rest state stays complete and unchanged: copy, dimensions, links and the
    // shipped previews (also reused by the capture flight). No inline images.
    expect(sizesHtml).toContain("Sizes in the");
    expect(sizesHtml).toContain("Phone screenshots only.");
    expect(sizesHtml).toContain(
      "The default ZIP has the iPhone sizes Apple requires, the larger iPhone size, and the Google Play sizes.",
    );
    expect(sizesHtml).toContain("Specs checked December 2026");
    expect(sizesHtml).toMatch(/href="\/validate"[^>]*>[\s\S]*?Check sizes/);
    for (const shot of ["bold", "pop", "tint", "bubble"]) {
      expect(sizesHtml).toContain(`/landing/transform/play-${shot}-01.webp`);
    }
    expect(sizesHtml).not.toContain("data:");

    const componentSource = readFileSync("src/app/components/LandingScaling.tsx", "utf-8");
    expect(componentSource).toContain("useScalingMotion");
    const motionSource = readFileSync("src/app/components/scalingMotion.ts", "utf-8");
    expect(motionSource).toContain("prefers-reduced-motion: reduce");
    expect(motionSource).toContain("IntersectionObserver");
    expect(motionSource).toContain("visibilitychange");
    expect(motionSource).toContain("MotionPathPlugin");
    expect(motionSource).toContain("matchMedia");
    expect(motionSource).toContain("repeat: -1");

    // FX layers start hidden in CSS so SSR / no-JS / reduced motion show the
    // finished static bento until GSAP takes over.
    const css = readFileSync("src/styles.css", "utf-8");
    expect(css).toMatch(/\.sz-selectbox \{[\s\S]*?opacity: 0;/);
    expect(css).toMatch(/\.sz-mark \{[\s\S]*?opacity: 0;/);
    expect(css).toMatch(/\.sz-ghost \{[\s\S]*?opacity: 0;/);
    expect(css).toMatch(/\.sz-sparkle \{[\s\S]*?opacity: 0;/);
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

  it("renders the footer badge and layered wordmark for the infinite loops", () => {
    const footer = html.slice(html.lastIndexOf("<footer"));
    // Badge: static positioner > halo + glass tile > marked screen + sheen.
    // The sheen and pulse ring are the motion layers; the mark keeps its
    // dimensions and the badge stays decorative.
    expect(footer).toContain('class="lf-badge ');
    expect(footer).toContain("lf-badge-glow");
    expect(footer).toContain("lf-badge-tile");
    expect(footer).toContain("lf-badge-sheen");
    expect(footer).toContain("lf-mark-dot");
    expect(footer).toContain("lf-mark-pulse");
    // The badge is smaller than the old 14cqw tile.
    expect(footer).toContain("w-[12cqw]");
    expect(footer).not.toContain("w-[14cqw]");

    // Wordmark: the ghost base and the brighter sweep copy each carry one
    // span per letter of "shotneo" so the two layers align exactly.
    expect(footer).toContain("lf-wm-base");
    expect(footer).toContain("lf-wm-shine");
    expect(footer.match(/lf-wm-letter/g) ?? []).toHaveLength("shotneo".length * 2);
    // Watermark stays closed to assistive tech; the real links are intact.
    expect(footer).toMatch(/class="lf-watermark[^"]*"[^>]*aria-hidden="true"/);
    for (const href of ["/build", "/validate", "/privacy", "/terms", "/legal/device-frames"]) {
      expect(footer).toContain(`href="${href}"`);
    }
    // The old CSS bob is gone; motion is GSAP-owned and starts paused.
    const css = readFileSync("src/styles.css", "utf-8");
    expect(css).not.toContain("@keyframes lf-badge-float");
    expect(css).not.toContain("animate-[lf-badge-float");

    // Footer links: the native straight underline is gone. Every label is
    // wrapped for the shared ::after squiggle that wipes left to right on
    // hover or keyboard focus while the padded link row is the trigger.
    expect(footer).not.toContain("hover:underline");
    expect(footer.match(/class="squiggle"/g) ?? []).toHaveLength(9);
    expect(footer).toContain("squiggle-trigger");
    expect(css).not.toContain(".lf-link-label");
    expect(css).toContain(".squiggle::after");
    expect(css).toContain("background-color: currentColor");
    expect(css).toContain("clip-path: inset(0 100% 0 0)");
    expect(css).toContain("clip-path: inset(0 0 0 0)");
    expect(css).toContain(".squiggle-trigger:hover .squiggle::after");
    expect(css).toContain(".squiggle-trigger:focus-visible .squiggle::after");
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
      expect(faqHtml).toContain(`>${label}`);
    }
    // Every category uses the shared button component; only the selected
    // one is visible as a sticker pill (ARIA drives the active styling).
    expect(faqHtml.match(/class="sticker-btn faq-tab"/g)).toHaveLength(4);
    expect(faqHtml.match(/data-tone="green"/g)).toHaveLength(4);
    expect(faqHtml).toMatch(
      /class="sticker-btn faq-tab">General<span class="sticker-btn-arrow"/,
    );
    expect(faqHtml).toContain('role="tab" id="faq-tab-general" aria-selected="true"');
    expect(faqHtml).toContain('role="tab" id="faq-tab-privacy" aria-selected="false"');
    expect(faqHtml.match(/class="sticker-btn-arrow"/g)).toHaveLength(4);
    expect(faqHtml.match(/role="tab"/g)).toHaveLength(4);
    expect(faqHtml.match(/role="tabpanel"/g)).toHaveLength(4);
    expect(faqHtml.match(/<details /g)).toHaveLength(13);
    // Each answer collapses inside the same card as its question.
    expect(faqHtml.match(/class="faq-answer-clip"/g)).toHaveLength(13);
    expect(faqHtml).toContain('name="faq-general" open=""');
    expect(faqHtml).toContain('id="faq-panel-privacy" role="tabpanel" aria-labelledby="faq-tab-privacy" hidden=""');
    for (const question of [
      "Do I need an account or design skills?",
      "How many screenshots can I upload?",
      "Where are my screenshots and project data stored?",
      "What is the Google Play feature graphic?",
      "Will my screenshots pass store review?",
      "What is inside the downloaded ZIP?",
      "Can I save my work and come back later?",
      "Can I use my own logo, photos and branding?",
    ]) {
      expect(faqHtml).toContain(question);
    }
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
