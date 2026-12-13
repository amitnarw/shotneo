import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import LandingScreen from "../src/app/LandingScreen";

/**
 * The landing page is pure marketing copy: it must render without canvas, without
 * network, and without signup language. The "Build a set" CTA is the door into
 * the tool at `#/build`.
 */

describe("landing screen", () => {
  const html = renderToStaticMarkup(<LandingScreen onBuild={() => {}} />);

  it("renders the hero", () => {
    expect(html).toContain("shotneo");
    expect(html).toMatch(/store-ready/i);
    expect(html).toMatch(/Turn raw app screenshots/i);
  });

  it("describes upload → review → download with no signup language", () => {
    expect(html).toMatch(/Upload/i);
    expect(html).toMatch(/Review/i);
    expect(html).toMatch(/Download/i);
    expect(html).not.toMatch(/signup/i);
    expect(html).not.toMatch(/sign ?in/i);
    expect(html).not.toMatch(/create an account/i);
  });

  it("says nothing leaves the device", () => {
    expect(html).toMatch(/Nothing leaves your device/i);
    expect(html).toMatch(/never leave it/i);
  });

  it("links Build a set to #/build", () => {
    expect(html).toContain("Build a set");
    expect(html).toContain('href="#/build"');
  });

  it("links the standalone validator to #/validate", () => {
    expect(html).toContain('href="#/validate"');
    expect(html).toMatch(/Check my sizes/i);
  });

  it("lists real templates", () => {
    for (const name of ["Air", "Editorial", "Bold", "Bubble", "Signal"]) {
      expect(html).toContain(name);
    }
  });

  it("renders on the server with static pre-rendered template images", () => {
    expect(html).toContain("landing-tile");
    expect(html).toContain("/landing/minimal-01.png");
    expect(html).toContain("/landing/before.png");
    expect(html).not.toContain("data:");
  });

  it("names the exact export sizes and answers common questions", () => {
    expect(html).toContain("1320×2868");
    expect(html).toContain("1080×1920");
    expect(html).toMatch(/Which sizes do I get\?/);
    expect(html).toMatch(/Are my screenshots uploaded anywhere\?/);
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
      renderToStaticMarkup(<LandingScreen onBuild={() => {}} />);
    } finally {
      globalThis.fetch = realFetch;
    }
    expect(calls).toEqual([]);
  });
});
