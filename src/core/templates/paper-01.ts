import type { TemplateMeta } from "../schema/template";
import { DEFAULT_TYPE_STYLE, DEFAULT_COLOUR_STYLE } from "../schema/style";
import { drawFitted } from "../render/text";
import { textFxFor } from "../render/text-fx";
import { drawStickerLayer } from "../render/media/stickers";
import { resolveType, typeColour } from "../render/type";
import { luminance, withAlpha } from "../render/color";
import { renderLayout } from "../render/layouts";
import { captionSink, paperTone } from "./util";

/**
 * "Paper" — minimal on stock.
 *
 * A grain wash over warm paper, a hairline frame, and a floating device with a soft
 * shadow. The caption is deliberately small: this is the template for apps that
 * want the screenshot to speak and the headline to label.
 *
 * P3: consumes `spec.style` / `spec.colour`, falling back to defaults.
 */
export const paper01: TemplateMeta = {
  id: "paper-01",
  name: "Paper",
  family: "minimal",
  typography: "grotesk",
  colour: "accent",
  background: "grain",
  density: "caption",
  device: "floating",
  profiles: ["ios"],
  scene: {
    base: (spec) => paperTone(spec.theme.accent, 0.05),
    legacy: "grain",
    palette: (spec) => [paperTone(spec.theme.accent, 0.05), spec.theme.accent],
    shot: false,
  },
  paletteAffinity(palette) {
    const light = palette.filter((c) => luminance(c) > 0.55).length;
    return 0.6 + Math.min(0.25, light * 0.08);
  },

  render(ctx, spec) {
    const { width, height, theme } = spec;
    const s = width / 1320;
    const pad = 96 * s;
    const paper = paperTone(theme.accent, 0.05);

    const style = spec.style ?? DEFAULT_TYPE_STYLE;
    const colour = spec.colour ?? DEFAULT_COLOUR_STYLE;
    const headType = resolveType(style, "heading");
    const bodyType = resolveType(style, "body");
    const headColor = typeColour(colour, theme, "heading");
    const bodyColor = typeColour(colour, theme, "body");

    ctx.save();

    // Hairline frame, inset like a print margin.
    ctx.strokeStyle = withAlpha("#161514", 0.24);
    ctx.lineWidth = Math.max(1, 1.2 * s);
    ctx.strokeRect(26 * s, 26 * s, width - 52 * s, height - 52 * s);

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
        align: style.align,
        deviceScale: 0.64,
        tilt: 0,
        radius: 24 * s,
        shadow: true,
        scrim: paper,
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
            fontSize: 96 * s * style.scale,
            lineHeight: headType.lineHeight,
            letterSpacing: headType.letterSpacing,
            align: g.align,
          },
          { ...g.head, h: Math.min(g.head.h, 300 * s) },
          {
            min: 40 * s,
            max: 116 * s,
            maxLines: 2,
            color: headColor,
            fx: textFxFor(spec, null, headColor),
            fxScale: s,
            onMeasure: captionSink(spec, g.head.x, g.head.y),
          },
        );
        const bottom = g.head.y + headline.lines.length * headline.fontSize * 1.08;

        if (!spec.subhead) return bottom;

        const top = bottom + 18 * s;
        const sub = drawFitted(
          ctx,
          spec.subhead,
          {
            family: bodyType.fontFamily,
            weight: bodyType.fontWeight,
            fontSize: 32 * s * style.scale,
            lineHeight: bodyType.lineHeight,
            letterSpacing: bodyType.letterSpacing,
            align: g.align,
          },
          { x: g.head.x, y: top, w: g.head.w, h: 120 * s },
          { min: 22 * s, max: 34 * s, maxLines: 2, color: bodyColor },
        );
        return top + sub.lines.length * sub.fontSize * 1.5;
      },
    );

    ctx.restore();
  },
};
