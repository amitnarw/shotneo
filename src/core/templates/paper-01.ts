import type { RenderSpec, TemplateMeta } from "../schema/template";
import { DEFAULT_TYPE_STYLE, DEFAULT_COLOUR_STYLE } from "../schema/style";
import { drawFitted } from "../render/text";
import { textFxFor } from "../render/text-fx";
import { drawStickerLayer } from "../render/media/stickers";
import { drawWordmark } from "../render/wordmark";
import { FONT_FRAUNCES, FONT_FRAUNCES_ITALIC } from "../render/fonts";
import type { Ctx2D } from "../render/frames";
import { resolveType, typeColour } from "../render/type";
import { luminance, withAlpha } from "../render/color";
import { renderLayout } from "../render/layouts";
import { captionSink, lastWord, paperTone } from "./util";

/**
 * "Paper" — minimal on stock.
 *
 * A grain wash over warm paper, a hairline frame, and a floating device with a soft
 * shadow. The caption is deliberately small: this is the template for apps that
 * want the screenshot to speak and the headline to label.
 *
 * P3: consumes `spec.style` / `spec.colour`, falling back to defaults.
 *
 * Premium Batch 2 (A): type floors lifted to the must-read scale (headline was
 * 96px, subhead 32px), a whisper serif wordmark behind the device and a
 * serif-italic last word. Variant B doubles the frame, swaps the chip in and
 * pushes bleed further.
 */
function renderPaper(ctx: Ctx2D, spec: RenderSpec, alt: boolean): void {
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

  // Hairline frame, inset like a print margin. B adds a second, quieter rule.
  ctx.strokeStyle = withAlpha("#161514", 0.24);
  ctx.lineWidth = Math.max(1, 1.2 * s);
  ctx.strokeRect(26 * s, 26 * s, width - 52 * s, height - 52 * s);
  if (alt) {
    ctx.strokeStyle = withAlpha("#161514", 0.12);
    ctx.strokeRect(42 * s, 42 * s, width - 84 * s, height - 84 * s);
  }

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
      deviceScale: alt ? 0.6 : 0.64,
      tilt: 0,
      radius: 24 * s,
      shadow: true,
      bleed: alt ? 0.2 : 0.1,
      scrim: paper,
    },
    (g) => {
      // Serif wordmark behind the device (editorial-01 pattern): print stock
      // takes a bookish Fraunces voice at whisper alpha.
      if (g.media && g.kind !== "media") {
        drawWordmark(ctx, spec, {
          alpha: alt ? 0.16 : 0.08,
          centerY: g.media.y + g.media.h * 0.55,
          family: FONT_FRAUNCES,
          weight: 900,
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
          fontSize: (alt ? 160 : 132) * s * style.scale,
          lineHeight: headType.lineHeight,
          letterSpacing: headType.letterSpacing,
          align: g.align,
        },
        { ...g.head, h: Math.min(g.head.h, 360 * s) },
        {
          min: 56 * s,
          max: (alt ? 172 : 144) * s,
          maxLines: 2,
          color: headColor,
          fx: textFxFor(
            spec,
            alt
              ? { emphasis: lastWord(headlineText), chip: true, chipRotate: -3 }
              : { emphasis: lastWord(headlineText), emphasisFamily: FONT_FRAUNCES_ITALIC },
            headColor,
          ),
          fxScale: s,
          onMeasure: captionSink(spec, g.head.x, g.head.y),
        },
      );
      const bottom = g.head.y + headline.lines.length * headline.fontSize * 1.08;

      if (!spec.subhead) return bottom;

      // B's sticker chip hangs below the baseline; give the subhead room.
      const top = bottom + (alt ? 52 : 22) * s;
      const sub = drawFitted(
        ctx,
        spec.subhead,
        {
          family: bodyType.fontFamily,
          weight: bodyType.fontWeight,
          fontSize: (alt ? 58 : 56) * s * style.scale,
          lineHeight: bodyType.lineHeight,
          letterSpacing: bodyType.letterSpacing,
          align: g.align,
        },
        { x: g.head.x, y: top, w: g.head.w, h: 150 * s },
        { min: 36 * s, max: 58 * s, maxLines: 2, color: bodyColor },
      );
      return top + sub.lines.length * sub.fontSize * 1.5;
    },
  );

  ctx.restore();
}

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
    renderPaper(ctx, spec, false);
  },
};
