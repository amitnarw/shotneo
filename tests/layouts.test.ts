import { describe, expect, it } from "vitest";
import { LAYOUT_KINDS, layoutGeometry } from "../src/core/render/layouts";
import type { LayoutSpec } from "../src/core/render/layouts";
import { layoutRhythm } from "../src/core/copy/rhythm";
import { getFrame } from "../src/core/render/frames";
import type { LayoutKind, Profile } from "../src/core/schema/template";
import type { ScreenKind } from "../src/core/schema/content";

/**
 * Geometry invariants for the shared layout axis.
 *
 * These are the rules that make twelve templates × four layouts safe: the copy box
 * is always on-canvas, the media never covers the copy column in `split`, and
 * `device-top` always leaves a band for the headline.
 */

const IOS = { width: 1320, height: 2868, profile: "ios" as Profile };
const PLAY = { width: 1080, height: 1920, profile: "play" as Profile };
const SHOT = { width: 660, height: 1432 };

function spec(
  kind: LayoutKind,
  canvas: { width: number; height: number; profile: Profile },
  extra: Partial<LayoutSpec> = {},
): LayoutSpec {
  const scale = canvas.width / 1320;
  return {
    kind,
    width: canvas.width,
    height: canvas.height,
    profile: canvas.profile,
    frame: getFrame("generic-iphone"),
    screenshot: SHOT,
    scale,
    pad: 72 * scale,
    ...extra,
  };
}

describe("layout kinds", () => {
  it("is the documented set of four", () => {
    expect(LAYOUT_KINDS).toEqual(["hero", "device-top", "split", "media"]);
  });
});

describe("layoutGeometry", () => {
  const canvases = [IOS, PLAY];

  for (const canvas of canvases) {
    for (const kind of LAYOUT_KINDS) {
      it(`${kind} on ${canvas.profile}: copy stays inside the canvas`, () => {
        const geometry = layoutGeometry(spec(kind, canvas));
        const { head } = geometry;

        expect(head.w).toBeGreaterThan(0);
        expect(head.h).toBeGreaterThan(0);
        expect(head.x).toBeGreaterThanOrEqual(0);
        expect(head.y).toBeGreaterThanOrEqual(0);
        expect(head.x + head.w).toBeLessThanOrEqual(canvas.width);
        expect(head.y + head.h).toBeLessThanOrEqual(canvas.height);
      });
    }
  }

  it("returns no media box for the full-bleed layout", () => {
    const geometry = layoutGeometry(spec("media", IOS));
    expect(geometry.media).toBeNull();
    expect(geometry.mediaMode).toBe("cover");
  });

  it("puts the device below the copy in hero", () => {
    const geometry = layoutGeometry(spec("hero", IOS));
    expect(geometry.media?.y).toBeGreaterThan(geometry.head.y);
    expect(geometry.mediaMode).toBe("device");
  });

  it("leaves a copy band under the media in device-top", () => {
    for (const canvas of canvases) {
      const geometry = layoutGeometry(spec("device-top", canvas));
      const media = geometry.media;
      expect(media).not.toBeNull();
      expect((media?.y ?? 0) + (media?.h ?? 0)).toBeLessThanOrEqual(geometry.head.y);
      expect(geometry.head.h).toBeGreaterThan(canvas.height * 0.08);
    }
  });

  it("keeps split's media clear of the copy column", () => {
    for (const canvas of canvases) {
      const geometry = layoutGeometry(spec("split", canvas));
      const media = geometry.media;
      expect(media).not.toBeNull();
      // A deliberate bleed off the right edge is fine; covering the copy is not.
      expect(media?.x ?? 0).toBeGreaterThanOrEqual(geometry.head.x + geometry.head.w);
      expect(geometry.align).toBe("left");
    }
  });

  it("caps a wide plate in device-top so the headline still fits", () => {
    const geometry = layoutGeometry(
      spec("device-top", IOS, { deviceScale: 0.9, mediaStyle: "plate" }),
    );
    expect(geometry.media?.h).toBeLessThanOrEqual(IOS.height * 0.53);
    expect(geometry.head.y + geometry.head.h).toBeLessThanOrEqual(IOS.height);
  });

  it("uses plates on Play for every non-full-bleed layout", () => {
    for (const kind of ["hero", "device-top", "split"] as LayoutKind[]) {
      expect(layoutGeometry(spec(kind, PLAY)).mediaMode).toBe("plate");
    }
  });

  it("centres copy only when the template asks for it", () => {
    expect(layoutGeometry(spec("hero", IOS, { align: "center" })).align).toBe("center");
    expect(layoutGeometry(spec("split", IOS, { align: "center" })).align).toBe("left");
    expect(layoutGeometry(spec("media", IOS, { align: "center" })).align).toBe("left");
  });
});

describe("layout rhythm", () => {
  it("starts with the hero and never repeats a neighbour", () => {
    const kinds: ScreenKind[] = [
      "list",
      "chart",
      "list",
      "settings",
      "map",
      "detail",
      "chat",
      "list",
    ];
    const layouts = layoutRhythm(kinds);

    expect(layouts).toHaveLength(kinds.length);
    expect(layouts[0]).toBe("hero");
    for (let i = 1; i < layouts.length; i++) {
      expect(layouts[i]).not.toBe(layouts[i - 1]);
      expect(LAYOUT_KINDS).toContain(layouts[i]);
    }
  });

  it("leads with the screenshot for analytical screens", () => {
    expect(layoutRhythm(["list", "chart"])[1]).toBe("device-top");
    expect(layoutRhythm(["list", "map"])[1]).toBe("device-top");
    expect(layoutRhythm(["list", "calendar"])[1]).toBe("device-top");
  });

  it("puts a detail screen beside its copy", () => {
    expect(layoutRhythm(["list", "detail"])[1]).toBe("split");
  });

  it("advances the cycle when two neighbours would repeat", () => {
    const layouts = layoutRhythm(["list", "list", "list"]);
    expect(layouts[0]).toBe("hero");
    expect(layouts[1]).toBe("media");
    expect(layouts[2]).toBe("split");
  });

  it("handles a single screen and an empty set", () => {
    expect(layoutRhythm(["chart"])).toEqual(["hero"]);
    expect(layoutRhythm([])).toEqual([]);
  });

  it("always yields a varied set for eight screens", () => {
    const kinds: ScreenKind[] = [
      "chart",
      "chat",
      "form",
      "calendar",
      "paywall",
      "camera",
      "player",
      "unknown",
    ];
    const layouts = layoutRhythm(kinds);
    expect(layouts).toHaveLength(8);
    expect(new Set(layouts).size).toBeGreaterThanOrEqual(3);
  });
});
