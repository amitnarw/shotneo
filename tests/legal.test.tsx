import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { DeviceFramesPage, PrivacyPage, TermsPage } from "../src/app/LegalPages";
import AdSlot, { SponsorSlot } from "../src/app/components/AdSlot";

/**
 * The legal pages are claims about the code. These tests tie the two together: the
 * privacy page must mention the one network call and what it does not send, and the
 * device-frames page must keep saying the shells are ours.
 */

describe("privacy page", () => {
  const html = renderToStaticMarkup(
    <MemoryRouter>
      <PrivacyPage />
    </MemoryRouter>,
  );

  it("says images stay on the device", () => {
    expect(html).toMatch(/never uploaded/i);
    expect(html).toMatch(/runs in your browser/i);
  });

  it("describes the one network call and its payload", () => {
    expect(html).toContain("/ai/copy");
    expect(html).toMatch(/screen summaries/i);
    expect(html).toMatch(/never contains images/i);
    expect(html).toMatch(/file names/i);
    expect(html).toMatch(/only if you typed it/i);
  });

  it("does not pretend there are no network calls", () => {
    expect(html).not.toMatch(/no network calls/i);
    expect(html).not.toMatch(/nothing ever leaves/i);
  });

  it("states the current ad and analytics position", () => {
    expect(html).toMatch(/No analytics/i);
    expect(html).toMatch(/No advertising network/i);
  });
});

describe("device frames page", () => {
  const html = renderToStaticMarkup(
    <MemoryRouter>
      <DeviceFramesPage />
    </MemoryRouter>,
  );

  it("explains the generic shells", () => {
    expect(html).toMatch(/simple shape drawn in code/i);
    expect(html).toMatch(/None of it is Apple artwork/i);
  });

  it("explains the Play exception", () => {
    expect(html).toMatch(/Play has no frame/i);
    expect(html).toMatch(/flat crops with no device shell/i);
  });

  it("disclaims affiliation", () => {
    expect(html).toMatch(/not affiliated/i);
  });
});

describe("legal page links", () => {
  const pages = [
    ["privacy", PrivacyPage, 1],
    ["device frames", DeviceFramesPage, 1],
    ["terms", TermsPage, 2],
  ] as const;

  for (const [name, Page, linkCount] of pages) {
    it(`uses the animated squiggle underline on ${name} links`, () => {
      const html = renderToStaticMarkup(
        <MemoryRouter>
          <Page />
        </MemoryRouter>,
      );
      expect(html).not.toContain("[&_a]:underline");
      const anchors = html.match(/<a\b[^>]*>/g) ?? [];
      expect(anchors).toHaveLength(linkCount);
      for (const tag of anchors) {
        expect(tag).toMatch(/class="[^"]*\bsquiggle\b/);
        expect(tag).not.toMatch(/class="[^"]*\bunderline\b/);
      }
    });
  }

  it("uses the squiggle underline in the error boundary fallback", () => {
    const source = readFileSync("src/app/ErrorBoundary.tsx", "utf-8");
    expect(source).toContain('<a href="mailto:hello@shotneo.com" className="squiggle">');
    expect(source).not.toMatch(/\bunderline\b/);
  });

  it("uses the squiggle underline in the shared non-landing footer", () => {
    const source = readFileSync("src/router.tsx", "utf-8");
    expect(source.match(/<span className="squiggle">/g) ?? []).toHaveLength(3);
    // No standalone `underline` utility (allow the `no-underline` reset used
    // by the skip link and sticker-choice nav pills elsewhere in the file).
    expect(source).not.toMatch(/(?<![\w-])underline(?![\w-])/);
  });
});

describe("ad slots", () => {
  it("render nothing when disabled or unsold", () => {
    expect(renderToStaticMarkup(<AdSlot enabled={false} />)).toBe("");
    expect(renderToStaticMarkup(<SponsorSlot sponsor={null} />)).toBe("");
  });

  it("reserve a labelled display slot without loading a network", () => {
    const html = renderToStaticMarkup(<AdSlot enabled />);
    expect(html).toContain("Advertisement");
    expect(html).toContain("No ad network is loaded");
    expect(html).not.toContain("<script");
    expect(html).not.toContain("<iframe");
  });

  it("labels and attributes a sponsor link", () => {
    const html = renderToStaticMarkup(
      <SponsorSlot
        sponsor={{ name: "Example", blurb: "A useful thing", url: "https://example.com" }}
      />,
    );
    expect(html).toContain("Sponsored");
    expect(html).toContain("Example");
    expect(html).toContain('rel="sponsored noopener noreferrer"');
    // Sponsor links carry the shared animated squiggle, not the UA underline.
    expect(html).toMatch(/<a\b[^>]*class="squiggle"[^>]*>Example<\/a>/);
  });
});
