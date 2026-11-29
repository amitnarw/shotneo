import type { TemplateMeta } from "../schema/template";
import { DEFAULT_TYPE_STYLE, DEFAULT_COLOUR_STYLE } from "../schema/style";
import { drawFitted } from "../render/text";
import { textFxFor } from "../render/text-fx";
import { drawStickerLayer } from "../render/media/stickers";
import { resolveType, typeColour } from "../render/type";
import { luminance, mix, saturation } from "../render/color";
import { renderLayout } from "../render/layouts";
import { captionSink } from "./util";

/**
 * "Vault" — dark, duotone, upright.
 *
 * Uppercase headline over a near-black mesh, with a single accent rule. The device
 * stands straight and fully visible, which reads as "serious app" rather than
 * "marketing". The duotone comes from the background: base black pulled toward the
 * app's accent, never a coloured device.
 *
 * P3: consumes `spec.style` / `spec.colour`, falling back to defaults.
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
  scene: {
    base: (spec) => mix("#06060a", spec.theme.accent, 0.1),
    legacy: "mesh",
  },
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

    const style = spec.style ?? DEFAULT_TYPE_STYLE;
    const colour = spec.colour ?? DEFAULT_COLOUR_STYLE;
    const headType = resolveType(style, "heading");
    const bodyType = resolveType(style, "body");
    const headColor = typeColour(colour, theme, "heading");
    const bodyColor = typeColour(colour, theme, "body");

    const base = mix("#06060a", theme.accent, 0.1);
    ctx.save();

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
        align: style.align,
        deviceScale: 0.6,
        radius: 20 * s,
        shadow: true,
        scrim: base,
      },
      (g) => {
        const headlineText =
          style.uppercase === "headline" ? spec.headline.toUpperCase() : spec.headline;
        drawStickerLayer(ctx, spec);
        const headline = drawFitted(
          ctx,
          headlineText,
          {
            family: headType.fontFamily,
            weight: headType.fontWeight,
            fontSize: 150 * s * style.scale,
            lineHeight: headType.lineHeight,
            letterSpacing: headType.letterSpacing,
            align: g.align,
          },
          g.head,
          {
            min: 56 * s,
            max: 158 * s,
            maxLines: 2,
            color: headColor,
            fx: textFxFor(spec, null, headColor),
            fxScale: s,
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
          {
            family: bodyType.fontFamily,
            weight: bodyType.fontWeight,
            fontSize: 36 * s * style.scale,
            lineHeight: bodyType.lineHeight,
            letterSpacing: bodyType.letterSpacing,
            align: g.align,
          },
          { x: g.head.x, y: top, w: g.head.w, h: 140 * s },
          { min: 24 * s, max: 38 * s, maxLines: 2, color: bodyColor },
        );
        return top + sub.lines.length * sub.fontSize * 1.45;
      },
    );

    ctx.restore();
  },
};
