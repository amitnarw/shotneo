import { drawCover, createElementSurface, exportElementPng, roundRect } from "./canvas";
import type { Drawable } from "./canvas";
import { drawBackground } from "./backgrounds";
import { FONT_TEXT } from "./fonts";
import { drawFitted } from "./text";
import { accentGlow, themeFromPalette } from "./theme";
import { PLAY_FEATURE_GRAPHIC } from "../specs/play";
import type { FeatureGraphic } from "../export/zip";

/**
 * Play's feature graphic: 1024×500, no alpha, required for every listing.
 *
 * It is the one asset in the package that is not a screenshot, so it cannot be
 * derived from the template's layout. It borrows only the *colour* system and the
 * headline, and shows a tall crop of the hero screen on the right: the format is a
 * wide banner, and a scaled-down phone in the middle of it reads as a mistake.
 */

export interface FeatureGraphicInput {
  appName: string;
  headline: string;
  screenshot: Drawable;
  palette: string[];
  seed: number;
}

export async function renderFeatureGraphic(input: FeatureGraphicInput): Promise<FeatureGraphic> {
  const { width, height } = PLAY_FEATURE_GRAPHIC;
  const theme = themeFromPalette(input.palette, "auto");
  const { canvas, ctx } = createElementSurface(width, height);

  // Background: the app's own colours, so the banner belongs with the set.
  drawBackground(ctx, "mesh", width, height, input.palette, input.seed);

  // Left-aligned copy in the safe area. Play overlays nothing on this asset, but
  // keeping 56 px of margin stops the headline touching the rounded corners.
  const pad = 56;
  const textWidth = 560;

  ctx.fillStyle = "rgba(255,255,255,0.72)";
  ctx.font = `600 15px ${FONT_TEXT}`;
  ctx.textBaseline = "alphabetic";
  ctx.fillText(input.appName.toUpperCase(), pad, 96);

  const glow = ctx.createRadialGradient(pad, 250, 0, pad, 250, 420);
  glow.addColorStop(0, accentGlow(theme, 0.16));
  glow.addColorStop(1, accentGlow(theme, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  const headline = drawFitted(
    ctx,
    input.headline,
    { family: FONT_TEXT, weight: 800, fontSize: 58, lineHeight: 1.08, align: "left" },
    { x: pad, y: 150, w: textWidth, h: 190 },
    { min: 34, max: 62, maxLines: 3, color: "#ffffff" },
  );

  // Accent rule under the measured headline, not at a fixed y.
  const ruleY = 150 + headline.lines.length * headline.fontSize * 1.08 + 26;
  ctx.fillStyle = theme.accent;
  roundRect(ctx, pad, ruleY, 64, 6, 3);
  ctx.fill();

  // Hero screenshot, full height, anchored to the right edge and bleeding off it.
  const shotHeight = height - 64;
  const aspect = input.screenshot.height / Math.max(1, input.screenshot.width);
  const shotWidth = shotHeight / aspect;
  const shotX = width - shotWidth * 0.78;
  const radius = 26;

  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.35)";
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 16;
  ctx.fillStyle = "#000";
  roundRect(ctx, shotX, 32, shotWidth, shotHeight, radius);
  ctx.fill();
  ctx.restore();

  ctx.save();
  roundRect(ctx, shotX, 32, shotWidth, shotHeight, radius);
  ctx.clip();
  drawCover(ctx, input.screenshot, shotX, 32, shotWidth, shotHeight);
  ctx.restore();

  roundRect(ctx, shotX, 32, shotWidth, shotHeight, radius);
  ctx.strokeStyle = "rgba(255,255,255,0.14)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Vignette on the left edge of the phone so the copy and the screen do not collide.
  const fade = ctx.createLinearGradient(shotX - 90, 0, shotX + 40, 0);
  fade.addColorStop(0, "rgba(0,0,0,0.55)");
  fade.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = fade;
  ctx.fillRect(shotX - 90, 0, 130, height);

  const blob = await exportElementPng(canvas, { w: width, h: height });
  return { blob, width, height };
}
