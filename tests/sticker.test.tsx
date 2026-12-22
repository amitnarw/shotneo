import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import LandingScreen from "../src/app/LandingScreen";
import { StickerDot, StickerGlyph, StickerTile } from "../src/app/components/Sticker";

const css = readFileSync("src/styles.css", "utf-8");
const tailwind = readFileSync("src/tailwind.css", "utf-8");
const router = readFileSync("src/router.tsx", "utf-8");

/**
 * Sticker Tiles are the shared chunky app-icon language: tokens + CSS
 * primitives live in styles.css and the React wrappers in Sticker.tsx.
 */

describe("sticker tile tokens and primitives", () => {
  it("defines every tone face and lip as tokens", () => {
    for (const token of [
      "--sticker-yellow: #ffc700;",
      "--sticker-yellow-lip: #d9a400;",
      "--sticker-teal: #00a3b4;",
      "--sticker-teal-lip: #007d8a;",
      "--sticker-green: #12a150;",
      "--sticker-green-lip: #0b6f37;",
      "--sticker-violet: #6c5ce7;",
      "--sticker-violet-lip: #4d40b5;",
      "--sticker-pink: #fb6f92;",
      "--sticker-orange-lip: #d9480f;",
    ]) {
      expect(css).toContain(token);
    }
  });

  it("provides tile, pill, button, choice and stepper primitives with a hard lip", () => {
    for (const rule of [
      ".sticker-tile {",
      ".sticker-pill {",
      ".sticker-btn {",
      ".sticker-choice {",
      ".sticker-step {",
      ".sticker-dot {",
    ]) {
      expect(css).toContain(rule);
    }
    expect(css).toMatch(/box-shadow:\s*0 4px 0 var\(--sticker-lip\),/);
    expect(css).toContain(".sticker-btn:active:not(:disabled):not([aria-disabled=\"true\"])");
    expect(css).toContain(".sticker-choice.selected,");
    expect(css).toContain(".current .sticker-step {");
    expect(css).toContain(".done .sticker-step {");
    // Sticker rules sit after the base .file/button defaults so class rules win.
    expect(css.indexOf(".file {")).toBeLessThan(css.indexOf(".sticker-btn {"));
  });

  it("renders a tile and dot with tones and glyphs", () => {
    const html = renderToStaticMarkup(
      <>
        <StickerTile tone="teal" size={40} tilt={-6} aria-hidden="true">
          <StickerGlyph name="poster" />
        </StickerTile>
        <StickerDot tone="pink" />
      </>,
    );
    expect(html).toContain('class="sticker-tile"');
    expect(html).toContain('data-tone="teal"');
    expect(html).toContain("--sticker-tilt:-6deg");
    expect(html).toContain('class="sticker-dot"');
    expect(html).toContain('data-tone="pink"');
  });
});

describe("sticker tiles rolled across the site", () => {
  const html = renderToStaticMarkup(
    <MemoryRouter>
      <LandingScreen />
    </MemoryRouter>,
  );

  it("uses sticker pills and tiles across the landing page", () => {
    expect(html).toContain("sticker-btn");
    expect(html).toContain("sticker-tile");
    // Section headings carry decorative tile markers.
    const text = html.replace(/<[^>]+>/g, "");
    expect(text).toMatch(/How it works/);
    expect(text).toMatch(/Make it yours\./);
    expect(text).toMatch(/Sizes in the ZIP/);
    expect(text).toMatch(/Pick a template\./);
    // Showcase, sizes and final CTA all use the shared button recipe.
    expect(html).toContain("Make Play screenshots");
    expect(html).toContain("Make a set");
    expect(html).toContain("Check sizes");
  });

  it("keeps the theme toggle and nav options on the sticker system in the app shell", () => {
    expect(router).toContain("theme-toggle sticker-choice");
    expect(router).toContain("sticker-choice inline-flex min-h-11 items-center rounded-full");
    // The temporary contender preview route is gone.
    expect(router).not.toContain("hero-contenders");
    expect(router).not.toContain("HeroContendersPreview");
  });

  it("styles selected panel previews with the yellow sticker treatment", () => {
    expect(tailwind).toContain("sticker-yellow-lip");
    expect(tailwind).toContain("shadow-[0_0_0_2px_var(--sticker-yellow)");
  });
});
