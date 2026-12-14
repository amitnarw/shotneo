import type { TemplateMeta } from "../schema/template";
import { DEFAULT_TYPE_STYLE, DEFAULT_COLOUR_STYLE } from "../schema/style";
import { drawFitted } from "../render/text";
import { textFxFor } from "../render/text-fx";
import { drawStickerLayer } from "../render/media/stickers";
import { resolveType, typeColour } from "../render/type";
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
 *
 * P3: consumes `spec.style` / `spec.colour`, falling back to defaults.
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
  scene: { base: (spec) => spec.theme.bg, legacy: "mesh" },
  paletteAffinity(palette) {
    const strong = palette.some((c) => saturation(c) > 0.4);
    return 0.5 + (strong ? 0.25 : 0.05);
  },

  render(ctx, spec) {
    const { width, height, profile, theme } = spec;
    const s = width / 1320;
    const pad = (profile === "play" ? 56 : 88) * s;

    const style = spec.style ?? DEFAULT_TYPE_STYLE;
    const colour = spec.colour ?? DEFAULT_COLOUR_STYLE;
    const headType = resolveType(style, "heading");
    const bodyType = resolveType(style, "body");
    const headColor = typeColour(colour, theme, "heading");
    const bodyColor = typeColour(colour, theme, "body");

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

        const headlineText =
          style.uppercase === "headline" ? spec.headline.toUpperCase() : spec.headline;
        drawStickerLayer(ctx, spec);
        const headline = drawFitted(
          ctx,
          headlineText,
          {
            family: headType.fontFamily,
            weight: headType.fontWeight,
            fontSize: 170 * s * style.scale,
            lineHeight: headType.lineHeight,
            letterSpacing: headType.letterSpacing,
            align: g.align,
          },
          g.head,
          {
            min: 64 * s,
            max: 184 * s,
            maxLines: 2,
            color: headColor,
            fx: textFxFor(spec, null, headColor),
            fxScale: s,
            onMeasure: captionSink(spec, g.head.x, g.head.y),
          },
        );
        const bottom = g.head.y + headline.lines.length * headline.fontSize * 1.0;

        if (!spec.subhead) return bottom;

        const top = bottom + 26 * s;
        const sub = drawFitted(
          ctx,
          spec.subhead,
          {
            family: bodyType.fontFamily,
            weight: bodyType.fontWeight,
            fontSize: 54 * s * style.scale,
            lineHeight: bodyType.lineHeight,
            letterSpacing: bodyType.letterSpacing,
            align: g.align,
          },
          { x: g.head.x, y: top, w: g.head.w, h: 140 * s },
          { min: 38 * s, max: 56 * s, maxLines: 2, color: bodyColor },
        );
        return top + sub.lines.length * sub.fontSize * 1.4;
      },
    );

    ctx.restore();
  },
};
