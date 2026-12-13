import { describe, expect, it } from "vitest";
import source from "../src/app/SetBuilder.tsx?raw";

/**
 * Headless scripts drive the build route through these exact hooks.
 * Wave 4 (Gate 3) restructured the builder stage-first: tiles are now
 * read-only captions (the one headline field lives at the stage), the store
 * is a segmented pill group, and templates are picked from the visual strip
 * — the old store <select> / template <select> contract is gone on purpose.
 * `.tiles` still owns one `.tile` per panel with an image, a mono slot chip,
 * and a sibling Remove button on app tiles (Wave 4.5: tiles are real
 * <button aria-pressed> thumbnails, not tabs).
 */

describe("build-route selector contract", () => {
  it("keeps the tiles container and per-panel tile class", () => {
    expect(source).toContain('className="tiles"');
    expect(source).toContain("className={`tile${selected ? \" selected\" : \"\"}`}");
  });

  it("keeps one image, one remove button, one mono chip and a read-only headline per tile", () => {
    expect(source).toMatch(/<img\s+src=\{preview\.url\}/);
    expect(source).toContain('className="tile-remove"');
    expect(source).toContain('className="tile-main"');
    expect(source).toContain('className="mono-chip"');
    expect(source).toContain('className="tile-headline-text"');
    expect(source).not.toContain("tile-headline${");
    expect(source).not.toContain('role="tab"');
  });

  it("keeps store pills before the template strip, with no template select", () => {
    const store = source.indexOf('name="builder-store"');
    const strip = source.indexOf("stripTemplates.map(renderTemplateThumb)");
    expect(store).toBeGreaterThan(-1);
    expect(strip).toBeGreaterThan(store);
    expect(source).not.toContain("value={templateId}");
    expect(source).not.toContain("value={store}");
  });
});
