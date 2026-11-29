import { describe, expect, it } from "vitest";
import { createCanvas } from "@napi-rs/canvas";
import {
  LOGO_MAX_BYTES,
  drawLogo,
  fitLogoSize,
  logoFileError,
} from "../src/core/render/logo";
import { themeFromPalette } from "../src/core/render/theme";
import { getFrame } from "../src/core/render/frames";
import type { Ctx2D } from "../src/core/render/frames";
import type { RenderSpec } from "../src/core/schema/template";

const spec: RenderSpec = {
  width: 1320,
  height: 2868,
  profile: "ios",
  headline: "Build the streak",
  screenshot: { width: 2, height: 2 },
  palette: ["#111116", "#7c6cf0"],
  theme: themeFromPalette(["#111116", "#7c6cf0"], "auto"),
  seed: 7,
  frame: getFrame("generic-iphone"),
};

describe("logo upload guardrails", () => {
  it("rejects files over 8 MB with a visible reason", () => {
    const error = logoFileError({
      name: "huge.png",
      type: "image/png",
      size: LOGO_MAX_BYTES + 1,
    });
    expect(error).toMatch(/8 MB/);
    expect(error).toMatch(/nothing changed/i);
  });

  it("rejects non-images", () => {
    expect(logoFileError({ name: "notes.txt", type: "text/plain", size: 100 })).toMatch(
      /not an image/i,
    );
  });

  it("rejects image formats the exporter would have to transcode unexpectedly", () => {
    expect(logoFileError({ name: "mark.svg", type: "image/svg+xml", size: 100 })).toMatch(
      /PNG, JPEG or WebP/,
    );
  });

  it("accepts a normal PNG", () => {
    expect(logoFileError({ name: "mark.png", type: "image/png", size: 1024 })).toBeNull();
  });
});

describe("logo geometry", () => {
  it("caps the long edge at 512 px and never upscales", () => {
    expect(fitLogoSize(1024, 512)).toEqual({ width: 512, height: 256 });
    expect(fitLogoSize(512, 1024)).toEqual({ width: 256, height: 512 });
    expect(fitLogoSize(100, 50)).toEqual({ width: 100, height: 50 });
  });

  it("draws nothing when no logo is set", () => {
    const canvas = createCanvas(1320, 2868);
    expect(drawLogo(canvas.getContext("2d") as unknown as Ctx2D, spec)).toBeNull();
  });

  it("keeps the aspect ratio and the 6% height cap", () => {
    const canvas = createCanvas(1320, 2868);
    const ctx = canvas.getContext("2d");
    const logo = createCanvas(200, 100);
    const logoCtx = logo.getContext("2d");
    logoCtx.fillStyle = "#ff0000";
    logoCtx.fillRect(0, 0, 200, 100);

    const rect = drawLogo(ctx as unknown as Ctx2D, { ...spec, logo });
    expect(rect).not.toBeNull();
    if (!rect) return;
    expect(rect.h).toBeLessThanOrEqual(2868 * 0.06 + 0.001);
    expect(rect.w / rect.h).toBeCloseTo(2, 5);
  });

  it("stays clear of the device in a device-top layout", () => {
    const canvas = createCanvas(1320, 2868);
    const ctx = canvas.getContext("2d");
    const logo = createCanvas(200, 100);
    logo.getContext("2d").fillRect(0, 0, 200, 100);

    const rect = drawLogo(ctx as unknown as Ctx2D, { ...spec, layout: "device-top", logo });
    expect(rect).not.toBeNull();
    if (!rect) return;
    // iOS device-top puts the screenshot at 5.5% of the canvas height.
    const mediaTop = 2868 * 0.055;
    expect(rect.y + rect.h).toBeLessThanOrEqual(mediaTop);
    expect(rect.w / rect.h).toBeCloseTo(2, 5);
  });
});
