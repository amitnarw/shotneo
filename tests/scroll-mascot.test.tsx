import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import ScrollMascot from "../src/app/components/ScrollMascot";
import {
  clamp,
  computeScrollMascotMetrics,
  resolveThumbGrab,
  scrollTopForThumbOffset,
} from "../src/app/components/scrollMascotGeometry";

/**
 * T75: the landing scrollbar mascot's geometry and SSR behaviour.
 *
 * The overlay is a thin DOM wrapper around these pure helpers, so the
 * important contracts are: the thumb stays inside its track, it fills
 * proportionally with a usable minimum, and drag/click offsets map back to
 * the right document position.
 */

const BASE = {
  scrollTop: 0,
  scrollHeight: 10000,
  viewportHeight: 1000,
  trackHeight: 800,
  minThumbHeight: 64,
} as const;

describe("scroll mascot metrics", () => {
  it("sizes the thumb proportionally and maps progress along the track", () => {
    const top = computeScrollMascotMetrics(BASE);
    expect(top.scrollable).toBe(true);
    expect(top.maxScroll).toBe(9000);
    expect(top.thumbHeight).toBe(80);
    expect(top.thumbRange).toBe(720);
    expect(top.thumbOffset).toBe(0);
    expect(top.progress).toBe(0);

    const middle = computeScrollMascotMetrics({ ...BASE, scrollTop: 4500 });
    expect(middle.progress).toBe(0.5);
    expect(middle.thumbOffset).toBe(360);

    const bottom = computeScrollMascotMetrics({ ...BASE, scrollTop: 9000 });
    expect(bottom.progress).toBe(1);
    expect(bottom.thumbOffset).toBe(720);
  });

  it("clamps scroll progress and keeps the thumb inside the track", () => {
    const under = computeScrollMascotMetrics({ ...BASE, scrollTop: -400 });
    expect(under.progress).toBe(0);
    expect(under.thumbOffset).toBe(0);

    const over = computeScrollMascotMetrics({ ...BASE, scrollTop: 50000 });
    expect(over.progress).toBe(1);
    expect(over.thumbHeight + over.thumbOffset).toBeLessThanOrEqual(BASE.trackHeight + 1e-9);
  });

  it("enforces a grabbable minimum thumb height on very long pages", () => {
    const metrics = computeScrollMascotMetrics({
      ...BASE,
      scrollHeight: 1_000_000,
    });
    expect(metrics.thumbHeight).toBe(64);
    expect(metrics.thumbRange).toBe(800 - 64);
  });

  it("reports no scrollbar for short pages or a collapsed track", () => {
    for (const input of [
      { ...BASE, scrollHeight: 1000 },
      { ...BASE, scrollHeight: 900 },
      { ...BASE, trackHeight: 0 },
      { ...BASE, viewportHeight: 0 },
    ]) {
      const metrics = computeScrollMascotMetrics(input);
      expect(metrics.scrollable).toBe(false);
      expect(metrics.thumbHeight).toBe(0);
      expect(metrics.thumbOffset).toBe(0);
      expect(metrics.thumbRange).toBe(0);
      expect(metrics.maxScroll).toBe(0);
    }
  });

  it("sanitises non-finite inputs instead of poisoning the transform", () => {
    const metrics = computeScrollMascotMetrics({
      scrollTop: Number.NaN,
      scrollHeight: Number.POSITIVE_INFINITY,
      viewportHeight: Number.NaN,
      trackHeight: 800,
    });
    expect(Number.isFinite(metrics.thumbOffset)).toBe(true);
    expect(Number.isFinite(metrics.progress)).toBe(true);
    expect(metrics.scrollable).toBe(false);
  });
});

describe("scroll mascot drag mapping", () => {
  const metrics = computeScrollMascotMetrics({ ...BASE, scrollTop: 4500 });

  it("round-trips a thumb offset through the document scroll position", () => {
    expect(scrollTopForThumbOffset(0, metrics)).toBe(0);
    expect(scrollTopForThumbOffset(360, metrics)).toBeCloseTo(4500, 6);
    expect(scrollTopForThumbOffset(metrics.thumbRange, metrics)).toBeCloseTo(9000, 6);
    expect(scrollTopForThumbOffset(99999, metrics)).toBeCloseTo(9000, 6);
    expect(scrollTopForThumbOffset(-50, metrics)).toBe(0);
  });

  it("returns zero when there is nothing to scroll", () => {
    expect(scrollTopForThumbOffset(100, { thumbRange: 0, maxScroll: 0 })).toBe(0);
    expect(scrollTopForThumbOffset(100, { thumbRange: 100, maxScroll: 0 })).toBe(0);
  });

  it("keeps the grab point under the pointer when grabbing the thumb", () => {
    const grab = resolveThumbGrab(metrics.thumbOffset + 20, metrics);
    expect(grab.movedThumb).toBe(false);
    expect(grab.thumbOffset).toBe(metrics.thumbOffset);
    expect(grab.grabOffset).toBe(20);
  });

  it("accepts a couple of pixels of hit slop around the thumb", () => {
    const above = resolveThumbGrab(metrics.thumbOffset - 1.5, metrics);
    expect(above.movedThumb).toBe(false);
    const below = resolveThumbGrab(metrics.thumbOffset + metrics.thumbHeight + 1.5, metrics);
    expect(below.movedThumb).toBe(false);
  });

  it("centres the thumb on a bare-track press and clamps it to the ends", () => {
    const trackAbove = resolveThumbGrab(10, metrics);
    expect(trackAbove.movedThumb).toBe(true);
    expect(trackAbove.thumbOffset).toBe(0);
    expect(trackAbove.grabOffset).toBe(10);

    const trackMiddle = resolveThumbGrab(500, metrics);
    expect(trackMiddle.movedThumb).toBe(true);
    expect(trackMiddle.thumbOffset).toBe(500 - metrics.thumbHeight / 2);
    expect(trackMiddle.grabOffset).toBe(metrics.thumbHeight / 2);

    const trackBelow = resolveThumbGrab(900, metrics);
    expect(trackBelow.movedThumb).toBe(true);
    expect(trackBelow.thumbOffset).toBe(metrics.thumbRange);
  });

  it("clamps pointer coordinates that fall outside the track", () => {
    expect(resolveThumbGrab(-100, metrics).thumbOffset).toBe(0);
    expect(resolveThumbGrab(5000, metrics).thumbOffset).toBe(metrics.thumbRange);
  });
});

describe("scroll mascot helper bounds", () => {
  it("clamps values to the requested interval", () => {
    expect(clamp(-5, 0, 10)).toBe(0);
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(50, 0, 10)).toBe(10);
  });
});

describe("scroll mascot rendering", () => {
  it("renders nothing on the server so prerender and no-JS keep the native scrollbar", () => {
    const html = renderToStaticMarkup(<ScrollMascot lenisRef={{ current: null }} />);
    expect(html).toBe("");
  });
});

describe("scroll mascot landing wiring", () => {
  const landing = readFileSync("src/app/LandingScreen.tsx", "utf-8");
  const component = readFileSync("src/app/components/ScrollMascot.tsx", "utf-8");
  const css = readFileSync("src/styles.css", "utf-8");

  it("mounts only from the landing page and shares its Lenis instance", () => {
    expect(landing).toContain("<ScrollMascot lenisRef={lenisRef} />");
    expect(landing).toContain("lenisRef.current = lenis;");
    expect(landing).toContain("if (lenisRef.current === lenis) lenisRef.current = null;");
  });

  it("gates the overlay to wide fine-pointer desktops outside forced colours", () => {
    expect(component).toContain('window.matchMedia("(min-width: 1200px)")');
    expect(component).toContain('window.matchMedia("(hover: hover) and (pointer: fine)")');
    expect(component).toContain('window.matchMedia("(forced-colors: active)")');
    expect(component).toContain('aria-hidden="true"');
    expect(component).toContain("createPortal(");
  });

  it("keeps the scrollbar hidden natively, preserves layout and honours reduced motion", () => {
    expect(css).toContain("html.scroll-mascot-on {");
    expect(css).toContain("scrollbar-width: none;");
    expect(css).toContain("--scroll-mascot-gutter");
    expect(css).toContain("margin-right: calc(-1 * var(--scroll-mascot-gutter, 0px));");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media (forced-colors: active)");
  });

  it("slides the mascot away on click and back out after a few seconds", () => {
    expect(component).toContain("const HIDE_RETURN_MS = 3200;");
    expect(component).toContain("const CLICK_SLOP = 5;");
    expect(component).toContain('root.dataset.buddy = "hidden";');
    expect(component).toContain('root.dataset.buddy = "visible";');
    expect(component).toContain("if (clickedBuddy) hideBuddy();");
    expect(component).toContain('data-buddy="visible"');
    expect(css).toContain('.scroll-mascot[data-buddy="hidden"] .scroll-mascot__buddy');
    expect(css).toContain("transform: translateX(var(--sm-hide));");
    expect(css).toContain("transform 1.7s cubic-bezier(0.16, 1, 0.3, 1)");
    expect(css).toContain("0.26s, 0.18s, 0.28s");
  });
});
