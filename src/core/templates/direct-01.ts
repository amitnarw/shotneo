import type { TemplateMeta } from "../schema/template";
import { DEFAULT_TYPE_STYLE, DEFAULT_COLOUR_STYLE } from "../schema/style";
import { drawFitted } from "../render/text";
import { textFxFor } from "../render/text-fx";
import { drawStickerLayer } from "../render/media/stickers";
import { resolveType, typeColour } from "../render/type";
import { renderLayout } from "../render/layouts";
import { captionSink } from "./util";

/**
 * "Direct" — Play only, monochrome, no device.
 *
 * A spec sheet: flat ground, one enormous uppercase line, a hairline, and the
 * screenshot as a hard-edged plate. No accent colour at all, which is the point —
 * some apps are better served by their own screenshot than by the palette.
 *
 * Play only because the hard-edged plate and the 20% text budget are what Play
 * rewards; the same composition on iOS looks unfinished next to a device shell.
 *
 * P3: consumes `spec.style` / `spec.colour`, falling back to defaults.
 */
export const direct01: TemplateMeta = {
  id: "direct-01",
  name: "Direct",
  family: "bold",
  typography: "grotesk",
  colour: "monochrome",
  background: "solid",
  density: "hero",
  device: "flat",
  profiles: ["play"],
  scene: { base: (spec) => (spec.theme.isDark ? "#0d0d0f" : "#f4f4f1") },
  paletteAffinity: () => 0.62,

  render(ctx, spec) {
    const { width, height, theme } = spec;
    const s = width / 1320;
    const pad = 56 * s;
    const ink = theme.isDark ? "#f4f4f1" : "#0d0d0f";
    const ground = theme.isDark ? "#0d0d0f" : "#f4f4f1";

    const style = spec.style ?? DEFAULT_TYPE_STYLE;
    const colour = spec.colour ?? DEFAULT_COLOUR_STYLE;
    const headType = resolveType(style, "heading");
    const headColor = typeColour(colour, theme, "heading");

    ctx.save();

    renderLayout(
      ctx,
      {
        kind: spec.layout ?? "hero",
        width,
        height,
        profile: "play",
        frame: spec.frame,
        screenshot: spec.screenshot,
        scale: s,
        pad,
        align: style.align,
        radius: 0,
        shadow: false,
        scrim: ground,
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
            align: "left",
          },
          g.head,
          {
            min: 56 * s,
            max: 160 * s,
            maxLines: 2,
            color: headColor,
            fx: textFxFor(spec, null, headColor),
            fxScale: s,
            onMeasure: captionSink(spec, g.head.x, g.head.y),
          },
        );
        const bottom = g.head.y + headline.lines.length * headline.fontSize * 0.98;

        // Hairline across the full width, the only ornament.
        ctx.fillStyle = ink;
        ctx.fillRect(0, bottom + 30 * s, width, Math.max(1, 2 * s));

        return bottom + 34 * s;
      },
    );

    ctx.restore();
  },
};
