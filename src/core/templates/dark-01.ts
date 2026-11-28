import type { TemplateMeta } from "../schema/template";
import { drawDevice, drawFlat } from "../render/frames";
import { drawBackground } from "../render/backgrounds";
import { drawFitted } from "../render/text";
import { FONT_TEXT } from "../render/fonts";
import { luminance, saturation, withAlpha } from "../render/color";

/**
 * "Afterglow" — the cinematic one.
 *
 * A deterministic mesh gradient in the app's own colours, centred type and the
 * device floating in a pool of light. Best when the screenshots are dark and the
 * app has a strong accent colour.
 */
export const dark01: TemplateMeta = {
  id: "dark-01",
  name: "Afterglow",
  family: "dark",
  typography: "grotesk",
  colour: "accent",
  background: "mesh",
  density: "hero",
  device: "floating",
  profiles: ["ios", "play"],
  paletteAffinity(palette) {
    // Rewards dark palettes with a bright accent.
    if (palette.length === 0) return 0.5;
    const mean = palette.reduce((sum, c) => sum + luminance(c), 0) / palette.length;
    const peak = Math.max(...palette.map(saturation));
    return 0.5 + Math.min(0.3, (1 - mean) * 0.3) + Math.min(0.2, peak * 0.2);
  },

  render(ctx, spec) {
    const { width, height, profile, theme } = spec;
    const s = width / 1320;
    const pad = (profile === "play" ? 64 : 110) * s;

    drawBackground(ctx, "mesh", width, height, spec.palette, spec.seed, spec.screenshot, {
      base: theme.bg,
    });

    ctx.save();

    const headline = drawFitted(
      ctx,
      spec.headline,
      { family: FONT_TEXT, weight: 700, fontSize: 150, lineHeight: 1.02, align: "center" },
      { x: pad, y: 250 * s, w: width - pad * 2, h: 420 * s },
      { min: 72 * s, max: 164 * s, maxLines: 2, color: theme.fg },
    );

    const headlineBottom = 250 * s + headline.lines.length * headline.fontSize * 1.02;

    if (spec.subhead) {
      drawFitted(
        ctx,
        spec.subhead,
        { family: FONT_TEXT, weight: 400, fontSize: 38, lineHeight: 1.4, align: "center" },
        { x: pad, y: headlineBottom + 26 * s, w: width - pad * 2, h: 130 * s },
        { min: 26 * s, max: 40 * s, maxLines: 2, color: withAlpha(theme.fg, 0.68) },
      );
    }

    const deviceW = (profile === "play" ? 780 : 820) * s;
    const shellH = (deviceW * spec.frame.shell.h) / spec.frame.shell.w;
    const deviceY = Math.max(headlineBottom + 180 * s, height - shellH - 150 * s);

    // Pool of light under the device.
    const glowCx = width / 2;
    const glowCy = deviceY + shellH * 0.55;
    const glow = ctx.createRadialGradient(glowCx, glowCy, 0, glowCx, glowCy, deviceW * 0.95);
    glow.addColorStop(0, withAlpha(theme.accent, 0.38));
    glow.addColorStop(1, withAlpha(theme.accent, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);

    if (profile === "play") {
      drawFlat(
        ctx,
        spec.screenshot,
        { x: (width - deviceW) / 2, y: deviceY, w: deviceW, h: shellH, radius: 24 * s },
        { shadow: true },
      );
    } else {
      drawDevice(
        ctx,
        spec.frame,
        spec.screenshot,
        { x: (width - deviceW) / 2, y: deviceY, w: deviceW },
        { shadow: true, tilt: 0.035 },
      );
    }

    ctx.restore();
  },
};
