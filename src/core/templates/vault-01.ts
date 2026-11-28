import type { TemplateMeta } from "../schema/template";
import { drawBackground } from "../render/backgrounds";
import { drawFitted } from "../render/text";
import { FONT_TEXT } from "../render/fonts";
import { luminance, mix, saturation, withAlpha } from "../render/color";
import { renderLayout } from "../render/layouts";
import { captionSink } from "./util";

/**
 * "Vault" — dark, duotone, upright.
 *
 * Uppercase headline over a near-black mesh, with a single accent rule. The device
 * stands straight and fully visible, which reads as "serious app" rather than
 * "marketing". The duotone comes from the background: base black pulled toward the
 * app's accent, never a coloured device.
 */
export const vault01: TemplateMeta = {
  id: "vault-01",
  name: "Vault",
  family: "dark",
  typography: "grotesk",
  colour: "duotone",
  background: "mesh",
  density: "hero",
  device: "straight",
  profiles: ["ios", "play"],
  paletteAffinity(palette) {
    if (palette.length === 0) return 0.5;
    const mean = palette.reduce((sum, c) => sum + luminance(c), 0) / palette.length;
    const peak = Math.max(...palette.map(saturation));
    return 0.45 + Math.min(0.3, (1 - mean) * 0.35) + Math.min(0.15, peak * 0.15);
  },

  render(ctx, spec) {
    const { width, height, profile, theme } = spec;
    const s = width / 1320;
    const pad = (profile === "play" ? 60 : 100) * s;

    const base = mix("#06060a", theme.accent, 0.1);
    ctx.save();
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, width, height);
    drawBackground(ctx, "mesh", width, height, spec.palette, spec.seed, spec.screenshot, {
      base,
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
        deviceScale: 0.6,
        radius: 20 * s,
        shadow: true,
        scrim: base,
      },
      (g) => {
        const headline = drawFitted(
          ctx,
          spec.headline.toUpperCase(),
          { family: FONT_TEXT, weight: 700, fontSize: 150, lineHeight: 1.02, align: g.align },
          g.head,
          {
            min: 56 * s,
            max: 158 * s,
            maxLines: 2,
            color: "#f7f7f4",
            onMeasure: captionSink(spec, g.head.x, g.head.y),
          },
        );
        const bottom = g.head.y + headline.lines.length * headline.fontSize * 1.02;

        // Accent rule under the measured headline.
        ctx.fillStyle = theme.accent;
        ctx.fillRect(g.head.x, bottom + 22 * s, 76 * s, 5 * s);

        if (!spec.subhead) return bottom + 30 * s;

        const top = bottom + 48 * s;
        const sub = drawFitted(
          ctx,
          spec.subhead,
          { family: FONT_TEXT, weight: 400, fontSize: 36, lineHeight: 1.45, align: g.align },
          { x: g.head.x, y: top, w: g.head.w, h: 140 * s },
          { min: 24 * s, max: 38 * s, maxLines: 2, color: withAlpha("#ffffff", 0.66) },
        );
        return top + sub.lines.length * sub.fontSize * 1.45;
      },
    );

    ctx.restore();
  },
};
