import type { TemplateMeta } from "../schema/template";
import { drawFitted } from "../render/text";
import { FONT_TEXT } from "../render/fonts";
import { saturation, withAlpha } from "../render/color";
import { renderLayout } from "../render/layouts";
import { captionSink } from "./util";

/**
 * "Pulse" — the loud one.
 *
 * Huge type and a saturated disc bleeding behind the device. Built for apps whose
 * screenshots are low-contrast and need the marketing frame to carry the energy.
 *
 * The old fixed kicker ("THE QUICK WAY") was removed in T11: it was a claim printed
 * on every user's listing, and no template should assert something about the app.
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

    renderLayout(
      ctx,
      {
        kind: spec.layout ?? "hero",
        width,
        height,
        profile,
        frame: spec.frame,
        screenshot: spec.screenshot,
        scale: s,
        pad,
        align: "left",
        deviceScale: 0.667,
        tilt: -0.055,
        radius: 26 * s,
        shadow: true,
        scrim: theme.bg,
      },
      (g) => {
        // Saturated disc, centred on wherever the device went.
        if (g.media) {
          const discCx = g.media.x + g.media.w / 2;
          const discCy = g.media.y + g.media.h * 0.5;
          const discR = Math.max(width * 0.72, g.media.w * 1.35);
          const disc = ctx.createRadialGradient(discCx, discCy, discR * 0.1, discCx, discCy, discR);
          disc.addColorStop(0, withAlpha(theme.accent, 0.95));
          disc.addColorStop(0.62, withAlpha(theme.accent, 0.55));
          disc.addColorStop(1, withAlpha(theme.accent, 0));
          ctx.fillStyle = disc;
          ctx.fillRect(0, 0, width, height);
        }

        const headline = drawFitted(
          ctx,
          spec.headline,
          { family: FONT_TEXT, weight: 800, fontSize: 190, lineHeight: 0.96, align: g.align },
          g.head,
          {
            min: 76 * s,
            max: 200 * s,
            maxLines: 2,
            color: theme.fg,
            onMeasure: captionSink(spec, g.head.x, g.head.y),
          },
        );
        const bottom = g.head.y + headline.lines.length * headline.fontSize * 0.96;

        if (!spec.subhead) return bottom;

        const subheadTop = bottom + 28 * s;
        const sub = drawFitted(
          ctx,
          spec.subhead,
          { family: FONT_TEXT, weight: 500, fontSize: 40, lineHeight: 1.35, align: g.align },
          { x: g.head.x, y: subheadTop, w: g.head.w, h: 150 * s },
          { min: 26 * s, max: 40 * s, maxLines: 2, color: withAlpha(theme.fg, 0.8) },
        );
        return subheadTop + sub.lines.length * sub.fontSize * 1.35;
      },
    );

    ctx.restore();
  },
};
