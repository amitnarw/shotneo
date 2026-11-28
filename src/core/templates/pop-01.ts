import type { TemplateMeta } from "../schema/template";
import { drawBackground } from "../render/backgrounds";
import { drawFitted } from "../render/text";
import { FONT_TEXT } from "../render/fonts";
import { luminance, saturation, withAlpha } from "../render/color";
import { renderLayout } from "../render/layouts";
import { roundRect } from "../render/canvas";
import { mulberry32 } from "../render/rng";
import { captionSink } from "./util";

/**
 * "Pop" — playful, tilted, confetti.
 *
 * A saturated panel behind a tilted device and a scatter of confetti drawn from the
 * seed. The type stays Inter (no rounded family is bundled) but the weight and the
 * tight tracking give it the chunky feel the style needs.
 */
export const pop01: TemplateMeta = {
  id: "pop-01",
  name: "Pop",
  family: "playful",
  typography: "rounded",
  colour: "full",
  background: "mesh",
  density: "hero",
  device: "tilt3d",
  profiles: ["ios"],
  paletteAffinity(palette) {
    if (palette.length === 0) return 0.5;
    const peak = Math.max(...palette.map(saturation));
    const mean = palette.reduce((sum, c) => sum + luminance(c), 0) / palette.length;
    return 0.5 + Math.min(0.3, peak * 0.3) - Math.min(0.15, mean * 0.15);
  },

  render(ctx, spec) {
    const { width, height, theme } = spec;
    const s = width / 1320;
    const pad = 86 * s;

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
        profile: "ios",
        frame: spec.frame,
        screenshot: spec.screenshot,
        scale: s,
        pad,
        align: "left",
        deviceScale: 0.6,
        tilt: -0.045,
        radius: 26 * s,
        shadow: true,
        scrim: theme.bg,
      },
      (g) => {
        // Saturated panel, rotated against the device tilt.
        if (g.media) {
          ctx.save();
          ctx.translate(g.media.x + g.media.w / 2, g.media.y + g.media.h / 2);
          ctx.rotate(-0.035);
          ctx.fillStyle = withAlpha(theme.accent, 0.95);
          roundRect(
            ctx,
            -g.media.w * 0.62,
            -g.media.h * 0.54,
            g.media.w * 1.24,
            g.media.h * 1.08,
            44 * s,
          );
          ctx.fill();
          ctx.restore();
        }

        // Confetti, deterministic per seed, kept out of the copy band.
        const random = mulberry32(spec.seed + 11);
        const colours = [theme.accent, "#ffffff", withAlpha(theme.fg, 0.55)];
        ctx.save();
        for (let i = 0; i < 20; i++) {
          const x = random() * width;
          const inTop = i % 3 === 0;
          const y = inTop ? random() * height * 0.2 : height * (0.72 + random() * 0.26);
          const r = (4 + random() * 8) * s;
          ctx.fillStyle = colours[i % colours.length] as string;
          ctx.globalAlpha = 0.55 + random() * 0.4;
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        const headline = drawFitted(
          ctx,
          spec.headline,
          { family: FONT_TEXT, weight: 800, fontSize: 170, lineHeight: 0.98, align: g.align },
          g.head,
          {
            min: 60 * s,
            max: 176 * s,
            maxLines: 2,
            color: theme.fg,
            onMeasure: captionSink(spec, g.head.x, g.head.y),
          },
        );
        const bottom = g.head.y + headline.lines.length * headline.fontSize * 0.98;

        if (!spec.subhead) return bottom;

        const top = bottom + 24 * s;
        const sub = drawFitted(
          ctx,
          spec.subhead,
          { family: FONT_TEXT, weight: 600, fontSize: 36, lineHeight: 1.35, align: g.align },
          { x: g.head.x, y: top, w: g.head.w, h: 130 * s },
          { min: 24 * s, max: 38 * s, maxLines: 2, color: withAlpha(theme.fg, 0.85) },
        );
        return top + sub.lines.length * sub.fontSize * 1.35;
      },
    );

    ctx.restore();
  },
};
