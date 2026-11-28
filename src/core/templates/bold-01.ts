import type { TemplateMeta } from "../schema/template";
import { drawDevice, drawFlat } from "../render/frames";
import { drawFitted } from "../render/text";
import { FONT_TEXT } from "../render/fonts";
import { saturation } from "../render/color";
import { withAlpha } from "../render/color";

/**
 * "Pulse" — the loud one.
 *
 * Huge type, a saturated disc bleeding behind the device, and the phone cropped
 * by the bottom edge. Built for apps whose screenshots are low-contrast and need
 * the marketing frame to carry the energy.
 */
export const bold01: TemplateMeta = {
  id: "bold-01",
  name: "Pulse",
  family: "bold",
  typography: "geometric",
  colour: "full",
  background: "solid",
  density: "hero",
  device: "tilt3d",
  profiles: ["ios", "play"],
  paletteAffinity(palette) {
    const strong = palette.filter((c) => saturation(c) > 0.35).length;
    return 0.45 + Math.min(0.45, strong * 0.15);
  },

  render(ctx, spec) {
    const { width, height, profile, theme } = spec;
    const s = width / 1320;
    const pad = (profile === "play" ? 64 : 90) * s;

    ctx.save();
    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, width, height);

    // Saturated disc, offset so the curve reads as deliberate rather than centred.
    const discCx = width * 0.5;
    const discCy = height * (profile === "play" ? 0.62 : 0.6);
    const discR = width * 0.78;
    const disc = ctx.createRadialGradient(discCx, discCy, discR * 0.1, discCx, discCy, discR);
    disc.addColorStop(0, withAlpha(theme.accent, 0.95));
    disc.addColorStop(0.62, withAlpha(theme.accent, 0.55));
    disc.addColorStop(1, withAlpha(theme.accent, 0));
    ctx.fillStyle = disc;
    ctx.fillRect(0, 0, width, height);

    // Kicker.
    drawFitted(
      ctx,
      "THE QUICK WAY",
      { family: FONT_TEXT, weight: 700, fontSize: 28, lineHeight: 1.2, align: "left" },
      { x: pad, y: 150 * s, w: width - pad * 2, h: 60 * s },
      { min: 20 * s, max: 32 * s, maxLines: 1, color: withAlpha(theme.fg, 0.72) },
    );

    const headline = drawFitted(
      ctx,
      spec.headline,
      { family: FONT_TEXT, weight: 800, fontSize: 190, lineHeight: 0.96, align: "left" },
      { x: pad, y: 226 * s, w: width - pad * 2, h: 520 * s },
      { min: 88 * s, max: 200 * s, maxLines: 2, color: theme.fg },
    );

    const headlineBottom = 226 * s + headline.lines.length * headline.fontSize * 0.96;

    if (spec.subhead) {
      drawFitted(
        ctx,
        spec.subhead,
        { family: FONT_TEXT, weight: 500, fontSize: 40, lineHeight: 1.35, align: "left" },
        { x: pad, y: headlineBottom + 28 * s, w: width - pad * 2, h: 150 * s },
        { min: 28 * s, max: 42 * s, maxLines: 2, color: withAlpha(theme.fg, 0.78) },
      );
    }

    // Device deliberately bleeds past the bottom edge. Play gets the same
    // treatment but without a bezel: Play listings read better frameless.
    const deviceW = (profile === "play" ? 780 : 880) * s;
    const shellH = (deviceW * spec.frame.shell.h) / spec.frame.shell.w;

    if (profile === "play") {
      const plateTop = Math.min(
        height * 0.46,
        headlineBottom + (spec.subhead ? 150 : 70) * s,
      );
      drawFlat(
        ctx,
        spec.screenshot,
        {
          x: (width - deviceW) / 2,
          y: plateTop,
          w: deviceW,
          h: height - plateTop + 40 * s,
          radius: 26 * s,
        },
        { shadow: true },
      );
    } else {
      const deviceY = height - shellH + 90 * s;
      drawDevice(
        ctx,
        spec.frame,
        spec.screenshot,
        { x: (width - deviceW) / 2, y: deviceY, w: deviceW },
        { shadow: true, tilt: -0.055 },
      );
    }

    ctx.restore();
  },
};
