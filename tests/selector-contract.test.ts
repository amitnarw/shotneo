import { describe, expect, it } from "vitest";
import source from "../src/app/SetBuilder.tsx?raw";

/**
 * Eight headless scripts drive the build route through these exact selectors.
 * P7 touched the rail heavily, so this test is the tripwire that keeps the
 * contract from drifting: `.tiles` owns one `.tile` per panel, each with an
 * image, a headline input and a `.badge`; app tiles also carry a `.link`
 * remove control (non-app panels have no screenshot to remove).
 */

describe("build-route selector contract", () => {
  it("keeps the tiles container and per-panel tile class", () => {
    expect(source).toContain('className="tiles"');
    expect(source).toContain("className={`tile${selected ? \" selected\" : \"\"}`}");
  });

  it("keeps one image, one remove link, one headline input and one badge per app tile", () => {
    expect(source).toMatch(/<img\s+src=\{preview\.url\}/);
    expect(source).toContain('className="link"');
    expect(source).toContain("className={`tile-headline");
    expect(source).toContain("className={`badge");
  });

  it("keeps store as select[0] and template as select[1]", () => {
    const store = source.indexOf("value={store}");
    const template = source.indexOf("value={templateId}");
    expect(store).toBeGreaterThan(-1);
    expect(template).toBeGreaterThan(store);
  });
});
