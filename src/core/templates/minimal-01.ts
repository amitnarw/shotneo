import type { TemplateMeta } from "../schema/template";
import { DEFAULT_TYPE_STYLE, DEFAULT_COLOUR_STYLE } from "../schema/style";
import { drawFitted } from "../render/text";
import { textFxFor } from "../render/text-fx";
import { drawStickerLayer } from "../render/media/stickers";
import { drawWordmark } from "../render/wordmark";
import { FONT_FRAUNCES_ITALIC } from "../render/fonts";
import { resolveType, typeColour } from "../render/type";
import { renderLayout } from "../render/layouts";
import { captionSink, lastWord } from "./util";

/**
 * "Air" — the minimal baseline.
 *
 * Left-aligned, generous whitespace, one accent rule, the device as the only
 * focal point. Deliberately restrained: this is the template that must never
 * look wrong regardless of what the app's screenshots contain.
 *
 * Since T11 the composition comes from `renderLayout`, so the same template
 * renders four layouts without owning any of the band maths.
 *
 * P3: consumes `spec.style` (TypeStyle) and `spec.colour` (ColourStyle), falling
 * back to the defaults when absent. When a style override is active, font family,
 * weight, tracking and case come from the pairing; colours come from the colour
 * style. Layout geometry is unchanged.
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
  scene: { base: (spec) => spec.theme.bg },
  paletteAffinity: () => 0.75,

  render(ctx, spec) {
    const { width, height, profile, theme } = spec;
    const s = width / 1320;
    const pad = (profile === "play" ? 48 : 96) * s;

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
        deviceScale: 0.64,
        radius: 28 * s,
        shadow: false,
        scrim: theme.bg,
      },
      (g) => {
        // Giant wordmark behind the device. Single renders crop it to stray
        // letter fragments at the canvas edges, so it only draws in set
        // context (panelCount > 1), where the slice reads as one whole word
        // across panels. Never on the full-bleed media layout.
        if (g.media && g.kind !== "media" && (spec.panelCount ?? 1) > 1) {
          drawWordmark(ctx, spec, {
            alpha: 0.09,
            centerY: g.media.y + g.media.h * 0.55,
          });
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
            fontSize: 120 * s * style.scale,
            lineHeight: headType.lineHeight,
            letterSpacing: headType.letterSpacing,
            align: g.align,
          },
          g.head,
          {
            min: 48 * s,
            max: 172 * s,
            maxLines: 2,
            color: headColor,
            // Mixed-voice default: last word in serif italic inside the grotesk
            // headline. Colour-only emphasis if the user set their own fx.
            fx: textFxFor(
              spec,
              { emphasis: lastWord(headlineText), emphasisFamily: FONT_FRAUNCES_ITALIC },
              headColor,
            ),
            fxScale: s,
            onMeasure: captionSink(spec, g.head.x, g.head.y),
          },
        );
        const bottom = g.head.y + headline.lines.length * headline.fontSize * 1.04;

        if (!spec.subhead) return bottom;

        const subheadTop = bottom + 30 * s;
        const sub = drawFitted(
          ctx,
          spec.subhead,
          {
            family: bodyType.fontFamily,
            weight: bodyType.fontWeight,
            fontSize: 62 * s * style.scale,
            lineHeight: bodyType.lineHeight,
            letterSpacing: bodyType.letterSpacing,
            align: g.align,
          },
          { x: g.head.x, y: subheadTop, w: g.head.w, h: 170 * s },
          { min: 42 * s, max: 64 * s, maxLines: 2, color: bodyColor },
        );
        return subheadTop + sub.lines.length * sub.fontSize * 1.4;
      },
    );

    ctx.restore();
  },
};
