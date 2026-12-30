import { createRef } from "react";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import Button from "../src/app/components/Button";
import LandingScreen from "../src/app/LandingScreen";

// Vitest stubs CSS imports, so read the stylesheet as text (same pattern
// as tests/static-files.test.tsx) to assert on the theme tokens.
const css = readFileSync("src/styles.css", "utf-8");

/**
 * The shared button component: a native <button> by default (type="button"
 * so it never submits a form by accident) and a native <a> when `href` is
 * given, so CTA links keep link semantics. The landing navbar's
 * "Make screenshots" is the first (currently only) consumer.
 */

describe("Button component", () => {
  it("renders a native button defaulting to type=button", () => {
    const html = renderToStaticMarkup(<Button>Save</Button>);
    expect(html).toContain('<button type="button" class="btn btn-primary">Save</button>');
  });

  it("honours type=submit and disabled on the button form", () => {
    const html = renderToStaticMarkup(
      <Button type="submit" disabled>
        Send
      </Button>,
    );
    expect(html).toContain('type="submit"');
    expect(html).toContain("disabled");
    expect(html).toContain("Send");
  });

  it("renders a native anchor when href is given", () => {
    const html = renderToStaticMarkup(
      <Button href="/build" aria-label="Start designing">
        Make screenshots
      </Button>,
    );
    expect(html).toContain('href="/build"');
    expect(html).toContain('aria-label="Start designing"');
    expect(html).toContain('class="btn btn-primary"');
    expect(html).toContain("Make screenshots");
    expect(html).not.toContain("<button");
  });

  it("merges a caller className after the component classes", () => {
    const html = renderToStaticMarkup(<Button className="extra">X</Button>);
    expect(html).toContain('class="btn btn-primary extra"');
  });

  it("switches to the Sticker Tile pill variants when asked", () => {
    const sun = renderToStaticMarkup(
      <Button variant="sun" size="sm" href="/build">
        Go
      </Button>,
    );
    expect(sun).toContain('class="sticker-btn sticker-btn-sm"');
    expect(sun).toContain('data-tone="yellow"');
    expect(sun).not.toContain("btn-primary");
    const ink = renderToStaticMarkup(<Button variant="ink">Next</Button>);
    expect(ink).toContain('data-tone="ink"');
    expect(ink).not.toContain("variant=");
    expect(ink).not.toContain("size=");
    const green = renderToStaticMarkup(<Button variant="green">Done</Button>);
    expect(green).toContain('data-tone="green"');
    expect(green).toContain('class="sticker-btn"');
    const orange = renderToStaticMarkup(
      <Button variant="orange" href="/build">
        Make screenshots
      </Button>,
    );
    expect(orange).toContain('data-tone="orange"');
    expect(orange).toContain('class="sticker-btn"');
    expect(orange).not.toContain("btn-primary");
  });

  it("forwards a ref without crashing static rendering", () => {
    const ref = createRef<HTMLButtonElement>();
    expect(() =>
      renderToStaticMarkup(<Button ref={ref}>Ref</Button>),
    ).not.toThrow();
  });
});

/** WCAG relative luminance / contrast for #rrggbb pairs. */
function luminance(hex: string): number {
  const channels = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * channels[0]! + 0.7152 * channels[1]! + 0.0722 * channels[2]!;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

describe("button theme tokens", () => {
  const gradients = [...css.matchAll(/--btn-primary-bg:\s*linear-gradient\((#[0-9a-f]{6}),\s*(#[0-9a-f]{6})\)/g)]
    .map((m) => [m[1]!, m[2]!]);
  const hovers = [...css.matchAll(/--btn-primary-hover-filter:\s*brightness\(([\d.]+)\)/g)].map((m) => m[1]!);

  it("defines ONE vivid gradient for both themes, with no dark override", () => {
    expect(gradients).toEqual([["#ff8a2a", "#f04d12"]]);
    expect(hovers).toEqual(["1.06"]);
    const darkBlock = css.match(/:root\[data-theme="dark"\] \{([\s\S]*?)\n\}/)?.[1] ?? "";
    expect(darkBlock).not.toContain("--btn-");
    expect(darkBlock).not.toContain("--brand");
  });

  it("keeps the label white (owner choice over the 4.5:1 floor on vivid orange)", () => {
    const fgs = [...css.matchAll(/--btn-primary-fg:\s*(#[0-9a-f]{6})/g)].map((m) => m[1]);
    expect(fgs).toEqual(["#ffffff"]);
  });

  it("gives the button a hard lighter bottom lip and a sinking press", () => {
    // The single --btn-primary-shadow stack: 1px edge + 3px lip in #d9480f.
    const shadows = [...css.matchAll(/--btn-primary-shadow:\s*\n([^;]+);/g)].map((m) => m[1]!);
    expect(shadows).toHaveLength(1);
    expect(shadows[0]).toContain("0 0 0 1px #d9480f");
    expect(shadows[0]).toContain("0 3px 0 #d9480f");
    const pressY = [...css.matchAll(/--btn-press-y:\s*([^;]+);/g)].map((m) => m[1]);
    const pressScale = [...css.matchAll(/--btn-press-scale:\s*([^;]+);/g)].map((m) => m[1]);
    expect(pressY).toEqual(["2px"]);
    expect(pressScale).toEqual(["1"]);
    expect(css).toContain("box-shadow: var(--btn-primary-active-shadow)");
    expect(css).toContain("box-shadow: var(--btn-primary-active-focus-shadow)");
  });

  it("keeps the lip/ring colour visible (>= 3:1) on both page backgrounds", () => {
    expect(contrast("#d9480f", "#faf6ef")).toBeGreaterThanOrEqual(3);
    expect(contrast("#d9480f", "#0a0a0b")).toBeGreaterThanOrEqual(3);
  });

  it("paints .btn-primary only through the theme tokens", () => {
    const rule = css.match(/\.btn-primary \{[^}]+\}/)?.[0] ?? "";
    expect(rule).toContain("var(--btn-primary-bg)");
    expect(rule).toContain("var(--btn-primary-fg)");
    expect(rule).toContain("var(--btn-primary-shadow)");
    expect(rule).not.toMatch(/#[0-9a-f]{6}/i);
    expect(css).toContain("filter: var(--btn-primary-hover-filter)");
    expect(css).toContain("box-shadow: var(--btn-primary-focus-shadow)");
  });
});

describe("landing navbar CTA", () => {
  it('styles "Make screenshots" as the neutral ink header button linking to /build', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <LandingScreen />
      </MemoryRouter>,
    );
    expect(html).toContain('href="/build"');
    // Header CTA is the shared Button component's ink tone: neutral chrome
    // (ink / type, never orange) so the peach hero CTA stays the only
    // accent in the viewport, with a plain inline arrow (no bespoke
    // gloss/sheen/disc classes around it).
    expect(html).toContain('data-tone="ink"');
    expect(html).toContain("Make screenshots");
    expect(html).not.toContain("landing-nav-cta");
    expect(html).not.toContain('class="btn btn-primary"');
    expect(html).not.toContain('class="nav-cta');
  });
});
