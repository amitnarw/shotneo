import type { TemplateMeta } from "../schema/template";
import { drawBackground } from "../render/backgrounds";
import { drawFitted } from "../render/text";
import { FONT_TEXT } from "../render/fonts";
import { saturation, withAlpha } from "../render/color";
import { renderLayout } from "../render/layouts";
import { roundRect } from "../render/canvas";
import { captionSink } from "./util";

/**
 * "Signal" — bold with a broadcast motif.
 *
 * Rounded bars step down from the top-right like a level meter. Straight device,
 * no tilt: where Pulse is a loud disc, Signal is a loud graph. The bars live above
 * the headline so they never cross the copy.
 */
export const signal01: TemplateMeta = {
  id: "signal-01",
  name: "Signal",
  family: "bold",
  typography: "geometric",
  colour: "accent",
  background: "mesh",
  density: "hero",
  device: "straight",
  profiles: ["ios", "play"],
  paletteAffinity(palette) {
    const strong = palette.some((c) => saturation(c) > 0.4);
    return 0.5 + (strong ? 0.25 : 0.05);
  },

  render(ctx, spec) {
    const { width, height, profile, theme } = spec;
    const s = width / 1320;
    const pad = (profile === "play" ? 56 : 88) * s;

    ctx.save();
    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, width, height);
    drawBackground(ctx, "mesh", width, height, spec.palette, spec.seed, spec.screenshot, {
      base: theme.bg,
    });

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
        deviceScale: 0.62,
        radius: 22 * s,
        shadow: true,
        scrim: theme.bg,
      },
      (g) => {
        if (g.kind === "hero" || g.kind === "device-top") {
          for (let i = 0; i < 5; i++) {
            const barW = width * (0.26 - i * 0.04);
            ctx.fillStyle = withAlpha(theme.accent, 0.5 - i * 0.07);
            roundRect(
              ctx,
              width - pad - barW,
              height * 0.045 + i * 24 * s,
              barW,
              9 * s,
              4.5 * s,
            );
            ctx.fill();
          }
        }

        const headline = drawFitted(
          ctx,
          spec.headline,
          { family: FONT_TEXT, weight: 800, fontSize: 170, lineHeight: 1.0, align: g.align },
          g.head,
          {
            min: 64 * s,
            max: 184 * s,
            maxLines: 2,
            color: theme.fg,
            onMeasure: captionSink(spec, g.head.x, g.head.y),
          },
        );
        const bottom = g.head.y + headline.lines.length * headline.fontSize * 1.0;

        if (!spec.subhead) return bottom;

        const top = bottom + 26 * s;
        const sub = drawFitted(
          ctx,
          spec.subhead,
          { family: FONT_TEXT, weight: 500, fontSize: 36, lineHeight: 1.4, align: g.align },
          { x: g.head.x, y: top, w: g.head.w, h: 140 * s },
          { min: 24 * s, max: 38 * s, maxLines: 2, color: withAlpha(theme.fg, 0.8) },
        );
        return top + sub.lines.length * sub.fontSize * 1.4;
      },
    );

    ctx.restore();
  },
};
