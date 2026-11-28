import type { TemplateMeta } from "../schema/template";
import { drawFitted } from "../render/text";
import { FONT_TEXT } from "../render/fonts";
import { mix, saturation, withAlpha } from "../render/color";
import { renderLayout } from "../render/layouts";
import { mulberry32 } from "../render/rng";
import { captionSink } from "./util";

/**
 * "Bubble" — playful with depth.
 *
 * Large translucent circles drift behind a floating device. The circles are drawn
 * from the seed, so a set looks composed rather than random, and each slot keeps the
 * identical field — which is what makes a set feel designed as a set.
 */
export const bubble01: TemplateMeta = {
  id: "bubble-01",
  name: "Bubble",
  family: "playful",
  typography: "rounded",
  colour: "full",
  background: "solid",
  density: "collage",
  device: "floating",
  profiles: ["ios", "play"],
  paletteAffinity(palette) {
    const peak = Math.max(0, ...palette.map(saturation));
    return 0.5 + Math.min(0.3, peak * 0.3);
  },

  render(ctx, spec) {
    const { width, height, profile, theme } = spec;
    const s = width / 1320;
    const pad = (profile === "play" ? 56 : 88) * s;
    const ground = mix(theme.bg, theme.accent, 0.3);

    ctx.save();
    ctx.fillStyle = ground;
    ctx.fillRect(0, 0, width, height);

    const random = mulberry32(spec.seed + 29);
    const tints = [theme.accent, "#ffffff", mix(theme.accent, "#ffffff", 0.4)];
    for (let i = 0; i < 7; i++) {
      const cx = random() * width;
      const cy = random() * height;
      const r = (0.12 + random() * 0.22) * width;
      ctx.fillStyle = withAlpha(tints[i % tints.length] as string, 0.1 + random() * 0.1);
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }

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
        deviceScale: 0.6,
        tilt: 0,
        radius: 28 * s,
        shadow: true,
        scrim: ground,
      },
      (g) => {
        const headline = drawFitted(
          ctx,
          spec.headline,
          { family: FONT_TEXT, weight: 800, fontSize: 150, lineHeight: 1.02, align: g.align },
          g.head,
          {
            min: 56 * s,
            max: 164 * s,
            maxLines: 2,
            color: theme.fg,
            onMeasure: captionSink(spec, g.head.x, g.head.y),
          },
        );
        const bottom = g.head.y + headline.lines.length * headline.fontSize * 1.02;

        if (!spec.subhead) return bottom;

        const top = bottom + 24 * s;
        const sub = drawFitted(
          ctx,
          spec.subhead,
          { family: FONT_TEXT, weight: 500, fontSize: 34, lineHeight: 1.4, align: g.align },
          { x: g.head.x, y: top, w: g.head.w, h: 130 * s },
          { min: 22 * s, max: 36 * s, maxLines: 2, color: withAlpha(theme.fg, 0.82) },
        );
        return top + sub.lines.length * sub.fontSize * 1.4;
      },
    );

    ctx.restore();
  },
};
