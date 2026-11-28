import type { TemplateMeta } from "../schema/template";
import { drawFitted } from "../render/text";
import { FONT_TEXT } from "../render/fonts";
import { withAlpha } from "../render/color";
import { roundRect } from "../render/canvas";
import { renderLayout } from "../render/layouts";
import { captionSink } from "./util";

/**
 * "Air" — the minimal baseline.
 *
 * Left-aligned, generous whitespace, one accent rule, the device as the only
 * focal point. Deliberately restrained: this is the template that must never
 * look wrong regardless of what the app's screenshots contain.
 *
 * Since T11 the composition comes from `renderLayout`, so the same template
 * renders four layouts without owning any of the band maths.
 */
export const minimal01: TemplateMeta = {
  id: "minimal-01",
  name: "Air",
  family: "minimal",
  typography: "grotesk",
  colour: "accent",
  background: "solid",
  density: "hero",
  device: "straight",
  profiles: ["ios", "play"],
  paletteAffinity: () => 0.75,

  render(ctx, spec) {
    const { width, height, profile, theme } = spec;
    const s = width / 1320;
    const pad = (profile === "play" ? 48 : 96) * s;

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
        deviceScale: 0.606,
        radius: 28 * s,
        shadow: false,
        scrim: theme.bg,
      },
      (g) => {
        // Soft accent glow behind the device.
        if (profile === "ios" && g.media) {
          const cx = g.media.x + g.media.w / 2;
          const cy = g.media.y + g.media.h * 0.55;
          const radius = Math.max(g.media.w, g.media.h) * 0.62;
          const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
          glow.addColorStop(0, withAlpha(theme.accent, 0.22));
          glow.addColorStop(1, withAlpha(theme.accent, 0));
          ctx.fillStyle = glow;
          ctx.fillRect(0, 0, width, height);
        }

        // Accent rule. Omitted when the headline starts at the very top.
        const ruleY = g.head.y - 52 * s;
        if (ruleY > 20 * s) {
          ctx.fillStyle = theme.accent;
          roundRect(ctx, g.head.x, ruleY, 84 * s, 7 * s, 3.5 * s);
          ctx.fill();
        }

        const headline = drawFitted(
          ctx,
          spec.headline,
          { family: FONT_TEXT, weight: 800, fontSize: 120, lineHeight: 1.04, align: g.align },
          g.head,
          {
            min: 48 * s,
            max: 172 * s,
            maxLines: 2,
            color: theme.fg,
            onMeasure: captionSink(spec, g.head.x, g.head.y),
          },
        );
        const bottom = g.head.y + headline.lines.length * headline.fontSize * 1.04;

        if (!spec.subhead) return bottom;

        const subheadTop = bottom + 30 * s;
        const sub = drawFitted(
          ctx,
          spec.subhead,
          { family: FONT_TEXT, weight: 400, fontSize: 40, lineHeight: 1.4, align: g.align },
          { x: g.head.x, y: subheadTop, w: g.head.w, h: 160 * s },
          { min: 26 * s, max: 44 * s, maxLines: 2, color: theme.muted },
        );
        return subheadTop + sub.lines.length * sub.fontSize * 1.4;
      },
    );

    ctx.restore();
  },
};
