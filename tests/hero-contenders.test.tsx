import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import HeroContendersPreview from "../src/app/components/HeroContendersPreview";
import { SHOWCASE_TEMPLATE_COUNT } from "../src/app/components/LandingShowcase";

describe("hero contenders preview", () => {
  const html = renderToStaticMarkup(
    <MemoryRouter>
      <HeroContendersPreview />
    </MemoryRouter>,
  );

  it("renders all three contenders in one browser preview", () => {
    expect(html).toContain('id="cover-story"');
    expect(html).toContain('id="proof-fan"');
    expect(html).toContain('id="before-after"');
    expect(html).toContain("The Cover Story");
    expect(html).toContain("The Proof Fan");
    expect(html).toContain("The Before / After");
    expect(html.match(/<h1/g) ?? []).toHaveLength(3);
    expect(html.match(/<em>sell<\/em>/g) ?? []).toHaveLength(3);
  });

  it("uses the real template count and product art in the inline details", () => {
    expect(html).toContain(`${SHOWCASE_TEMPLATE_COUNT} templates`);
    expect(html).toContain("Exact store sizes");
    expect(html).toContain("1 ZIP");
    // Proof Fan and Before / After both reuse the hero fan renders and the
    // raw-to-play pair rather than introducing new assets.
    expect(html).toContain("/landing/fan/bold-01.png");
    expect(html).toContain("/landing/transform/raw-today.webp");
    expect(html).toContain("/landing/transform/play-bold-01.webp");
    // The download arrow sits inside a decorative full stop, so the heading
    // still ends with the real period for assistive tech.
    expect(html).toContain('<span class="sr-only">.</span>');
  });
});
