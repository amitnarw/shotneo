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
    // Hero-A headline (owner-picked direction): inline tile + serif "sell".
    expect(html).toMatch(/Screenshots that/);
    expect(html).toMatch(/<em>sell<\/em> the app\./);
    expect(html).toMatch(/sizes the stores ask for/i);
  });

  it("describes upload → review → download with no signup language", () => {
    expect(html).toMatch(/Add screenshots/i);
    expect(html).toMatch(/Pick a look/i);
    expect(html).toMatch(/Download the ZIP/i);
    expect(html).not.toMatch(/signup/i);
    expect(html).not.toMatch(/sign ?in/i);
    expect(html).not.toMatch(/create an account/i);
  });

  it("says nothing leaves the device", () => {
    expect(html).toMatch(/screenshots stay in this tab/i);
    expect(html).toMatch(/never leave it/i);
  });

  it("links the primary CTA to #/build", () => {
    expect(html).toContain("Make a set");
    expect(html).toContain('href="#/build"');
  });

  it("links the standalone validator to #/validate", () => {
    expect(html).toContain('href="#/validate"');
    expect(html).toMatch(/Check sizes/i);
  });

  it("lists real templates with the names the builder uses", () => {
    for (const name of ["Air", "Masthead", "Pulse", "Bubble", "Signal"]) {
      expect(html).toContain(name);
    }
    expect(html).not.toMatch(/Preview of the Editorial template/);
    expect(html).not.toMatch(/Preview of the Bold template/);
  });

  it("renders on the server with static pre-rendered template images", () => {
    expect(html).toContain("landing-tile");
    expect(html).toContain("/landing/minimal-01.png");
    // Hero-A fan + inline tile serve the 2x WebP; no raw before.png hero.
    expect(html).toContain("/landing/hero-front.webp");
    expect(html).toContain("/landing/burst-01.png");
    expect(html).not.toContain("data:");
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
