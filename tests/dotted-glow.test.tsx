import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import DottedGlowBackground, {
  MAX_DOTS,
  dotGrid,
  effectiveGap,
} from "../src/app/components/DottedGlowBackground";

/**
 * The dotted glow is a decorative ambient layer on the landing footer
 * brand card: it must pre-render to inert markup (the landing page is
 * static HTML), make no network calls, and keep its dot budget bounded
 * by construction.
 */

describe("DottedGlowBackground server render", () => {
  it("renders an inert decorative layer with a canvas and no content", () => {
    const html = renderToStaticMarkup(
      <DottedGlowBackground
        className="lf-brand-glow"
        gap={11}
        radius={1.4}
        opacity={0.55}
        colorVar="--glow-dot"
        glowColorVar="--glow-hi"
        speedMin={0.18}
        speedMax={0.6}
      />,
    );
    expect(html).toContain("dot-glow");
    expect(html).toContain("lf-brand-glow");
    expect(html).toContain("<canvas");
    expect(html).toContain('aria-hidden="true"');
    // Decorative only: no images, no inline data, nothing external.
    expect(html).not.toContain("<img");
    expect(html).not.toContain("data:");
    expect(html).not.toContain("http");
  });

  it("makes no fetch calls while rendering", () => {
    const calls: unknown[] = [];
    const realFetch = globalThis.fetch;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    globalThis.fetch = ((...args: any[]) => {
      calls.push(args[0]);
      return Promise.resolve(new Response("")) as any;
    }) as typeof fetch;
    try {
      renderToStaticMarkup(<DottedGlowBackground />);
    } finally {
      globalThis.fetch = realFetch;
    }
    expect(calls).toEqual([]);
  });
});

describe("dotGrid", () => {
  it("lays out a centered grid at the requested gap", () => {
    const points = dotGrid(110, 110, 10);
    // 11 columns × 11 rows at a 10px step.
    expect(points.length).toBe(121);
    for (const p of points) {
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x).toBeLessThanOrEqual(110);
      expect(p.y).toBeGreaterThanOrEqual(0);
      expect(p.y).toBeLessThanOrEqual(110);
    }
    // Centered: first and last points are symmetric about the middle.
    const first = points[0]!;
    const last = points[points.length - 1]!;
    expect(first.x + last.x).toBeCloseTo(110, 6);
    expect(first.y + last.y).toBeCloseTo(110, 6);
  });

  it("respects the requested gap when the box is small", () => {
    expect(effectiveGap(100, 100, 10)).toBe(10);
    expect(dotGrid(100, 100, 10)).toHaveLength(100);
  });

  it("widens the gap on huge boxes instead of exceeding the dot cap", () => {
    const points = dotGrid(4000, 4000, 10);
    expect(points.length).toBeLessThanOrEqual(MAX_DOTS);
    expect(points.length).toBeGreaterThan(0);
    expect(effectiveGap(4000, 4000, 10)).toBeGreaterThan(10);
  });

  it("returns no dots for empty or invalid boxes", () => {
    expect(dotGrid(0, 100, 10)).toEqual([]);
    expect(dotGrid(100, 0, 10)).toEqual([]);
    expect(dotGrid(Number.NaN, 100, 10)).toEqual([]);
    // Box smaller than one step still yields no negative coordinates.
    expect(dotGrid(5, 5, 10)).toEqual([]);
  });
});
