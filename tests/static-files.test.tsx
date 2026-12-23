import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import LandingScreen from "../src/app/LandingScreen";

/**
 * Static files are easy to break silently: a CSP that blocks the theme script,
 * schema that drifts from the visible FAQ, or redirects that point at the wrong
 * file all pass unit tests and only show up in production.
 */

const html = readFileSync("index.html", "utf-8");
const themeBoot = readFileSync("public/theme-boot.js", "utf-8");
const sitemap = readFileSync("public/sitemap.xml", "utf-8");

type Graph = { "@graph": Array<Record<string, unknown>> };

function graph(): Array<Record<string, unknown>> {
  const match = html.match(
    /<script type="application\/ld\+json">([\s\S]*?)<\/script>/,
  );
  if (!match?.[1]) throw new Error("index.html has no JSON-LD block");
  return (JSON.parse(match[1]) as Graph)["@graph"];
}

describe("static files", () => {
  it("boots the theme from a same-origin file the CSP allows", () => {
    expect(html).toContain('<script src="/theme-boot.js"></script>');
    expect(themeBoot).toContain("data-theme");
    expect(themeBoot).toContain("prefers-color-scheme");

    // script-src 'self' blocks inline scripts, so only the JSON-LD block and
    // the bundled module may sit inline.
    const inline = [...html.matchAll(/<script\b[^>]*>/g)]
      .map((m) => m[0])
      .filter(
        (tag) => !tag.includes("src=") && !tag.includes("application/ld+json"),
      );
    expect(inline).toEqual([]);
  });

  it("describes the visible FAQ in JSON-LD", () => {
    const faq = graph().find((node) => node["@type"] === "FAQPage");
    expect(faq).toBeDefined();
    const questions = (faq?.["mainEntity"] ?? []) as Array<{
      name: string;
      acceptedAnswer: { text: string };
    }>;
    expect(questions).toHaveLength(13);

    const visible = renderToStaticMarkup(
      <MemoryRouter>
        <LandingScreen />
      </MemoryRouter>,
    );
    for (const question of questions) {
      expect(visible).toContain(question.name);
    }
    // Answers must repeat page facts, not invent new ones.
    for (const question of questions) {
      for (const size of question.acceptedAnswer.text.match(/\d{3,4}×\d{3,4}/g) ?? []) {
        expect(visible).toContain(size);
      }
    }
    expect(questions[0]?.acceptedAnswer.text).toContain("landscape, iPad sizes, and iPhone Duo");
  });

  it("lists every prerendered public route in the sitemap (not the builder)", () => {
    const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    expect(locs).toEqual([
      "https://shotneo.com/",
      "https://shotneo.com/validate",
      "https://shotneo.com/privacy",
      "https://shotneo.com/terms",
      "https://shotneo.com/legal/device-frames",
    ]);
  });
});
