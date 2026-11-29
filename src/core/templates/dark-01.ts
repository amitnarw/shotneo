import type { TemplateMeta } from "../schema/template";
import { DEFAULT_TYPE_STYLE, DEFAULT_COLOUR_STYLE } from "../schema/style";
import { drawFitted } from "../render/text";
import { textFxFor } from "../render/text-fx";
import { drawStickerLayer } from "../render/media/stickers";
import { resolveType, typeColour } from "../render/type";
import { luminance, mix, saturation, withAlpha } from "../render/color";
import { renderLayout } from "../render/layouts";
import { captionSink } from "./util";

/**
 * "Afterglow" — the cinematic one.
 *
 * A deterministic mesh gradient in the app's own colours, centred type and the
 * device floating in a pool of light. Best when the screenshots are dark and the
 * app has a strong accent colour.
 *
 * P3: consumes `spec.style` / `spec.colour`, falling back to defaults.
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
  scene: {
    base: (spec) => mix("#06060a", spec.theme.accent, 0.1),
    legacy: "mesh",
  },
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
        deviceScale: 0.62,
        tilt: 0.035,
        radius: 24 * s,
        shadow: true,
        scrim: base,
      },
      (g) => {
        // Pool of light under the device, so it floats rather than sits.
        if (g.media) {
          const cx = g.media.x + g.media.w / 2;
          const cy = g.media.y + g.media.h * 0.55;
          const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, g.media.w * 0.95);
          glow.addColorStop(0, withAlpha(theme.accent, 0.38));
          glow.addColorStop(1, withAlpha(theme.accent, 0));
          ctx.fillStyle = glow;
          ctx.fillRect(0, 0, width, height);
        }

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
            min: 60 * s,
            max: 164 * s,
            maxLines: 2,
            color: headColor,
            fx: textFxFor(spec, null, headColor),
            fxScale: s,
            onMeasure: captionSink(spec, g.head.x, g.head.y),
          },
        );
        const bottom = g.head.y + headline.lines.length * headline.fontSize * 1.02;

        if (!spec.subhead) return bottom;

        const subheadTop = bottom + 26 * s;
        const sub = drawFitted(
          ctx,
          spec.subhead,
          {
            family: bodyType.fontFamily,
            weight: bodyType.fontWeight,
            fontSize: 38 * s * style.scale,
            lineHeight: bodyType.lineHeight,
            letterSpacing: bodyType.letterSpacing,
            align: g.align,
          },
          { x: g.head.x, y: subheadTop, w: g.head.w, h: 130 * s },
          { min: 24 * s, max: 38 * s, maxLines: 2, color: bodyColor },
        );
        return subheadTop + sub.lines.length * sub.fontSize * 1.4;
      },
    );

    ctx.restore();
  },
};
