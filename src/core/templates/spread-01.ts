import type { TemplateMeta } from "../schema/template";
import { DEFAULT_TYPE_STYLE, DEFAULT_COLOUR_STYLE } from "../schema/style";
import { drawBackground } from "../render/backgrounds";
import { drawFitted } from "../render/text";
import { resolveType, typeColour } from "../render/type";
import { FONT_SERIF } from "../render/fonts";
import { luminance, mix, withAlpha } from "../render/color";
import { renderLayout } from "../render/layouts";
import { roundRect } from "../render/canvas";
import { captionSink, paperTone } from "./util";

/**
 * "Spread" — an editorial spread with the device on a colour block.
 *
 * The serif headline sits on warm stock, and the screenshot floats on a solid
 * accent panel that is larger than the device itself. That panel is what makes it a
 * spread rather than a page: the image is set into a field of colour.
 *
 * P3: consumes `spec.style` / `spec.colour`, falling back to defaults.
 */
export const spread01: TemplateMeta = {
  id: "spread-01",
  name: "Spread",
  family: "editorial",
  typography: "serif",
  colour: "accent",
  background: "grain",
  density: "caption",
  device: "floating",
  profiles: ["ios"],
  paletteAffinity(palette) {
    const light = palette.filter((c) => luminance(c) > 0.5).length;
    return 0.55 + Math.min(0.25, light * 0.08);
  },

  render(ctx, spec) {
    const { width, height, theme } = spec;
    const s = width / 1320;
    const pad = 92 * s;
    const paper = paperTone(theme.accent, 0.14);

    const style = spec.style ?? DEFAULT_TYPE_STYLE;
    const colour = spec.colour ?? DEFAULT_COLOUR_STYLE;
    const headType = resolveType(style, "heading");
    const bodyType = resolveType(style, "body");
    const headColor = typeColour(colour, theme, "heading");
    const bodyColor = typeColour(colour, theme, "body");

    ctx.save();
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, width, height);
    drawBackground(ctx, "grain", width, height, [paper, theme.accent], spec.seed, undefined, {
      base: paper,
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
        align: style.align,
        deviceScale: 0.56,
        tilt: 0.02,
        radius: 26 * s,
        shadow: true,
        scrim: paper,
      },
      (g) => {
        // The colour panel goes behind the device, offset like a printed plate.
        if (g.media) {
          ctx.fillStyle = withAlpha(theme.accent, 0.92);
          roundRect(
            ctx,
            g.media.x - 34 * s,
            g.media.y - 34 * s,
            g.media.w + 68 * s,
            g.media.h + 68 * s,
            32 * s,
          );
          ctx.fill();
        }

        ctx.fillStyle = mix("#161514", paper, 0.25);
        ctx.fillRect(g.head.x, g.head.y - 40 * s, 58 * s, 5 * s);

        const headlineText =
          style.uppercase === "headline" ? spec.headline.toUpperCase() : spec.headline;
        const headline = drawFitted(
          ctx,
          headlineText,
          {
            family: style.headingFamily === "Instrument Serif" ? FONT_SERIF : headType.fontFamily,
            weight: headType.fontWeight,
            fontSize: 150 * s * style.scale,
            lineHeight: headType.lineHeight,
            letterSpacing: headType.letterSpacing,
            align: g.align,
          },
          { ...g.head, h: Math.min(g.head.h, 460 * s) },
          {
            min: 56 * s,
            max: 168 * s,
            maxLines: 2,
            color: headColor,
            onMeasure: captionSink(spec, g.head.x, g.head.y),
          },
        );
        const bottom = g.head.y + headline.lines.length * headline.fontSize * 1.0;

        if (!spec.subhead) return bottom;

        const top = bottom + 22 * s;
        const sub = drawFitted(
          ctx,
          spec.subhead,
          {
            family: bodyType.fontFamily,
            weight: bodyType.fontWeight,
            fontSize: 34 * s * style.scale,
            lineHeight: bodyType.lineHeight,
            letterSpacing: bodyType.letterSpacing,
            align: g.align,
          },
          { x: g.head.x, y: top, w: g.head.w * 0.94, h: 130 * s },
          { min: 22 * s, max: 34 * s, maxLines: 2, color: bodyColor },
        );
        return top + sub.lines.length * sub.fontSize * 1.5;
      },
    );

    ctx.restore();
  },
};
