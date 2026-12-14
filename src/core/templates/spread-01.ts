import type { RenderSpec, TemplateMeta } from "../schema/template";
import { DEFAULT_TYPE_STYLE, DEFAULT_COLOUR_STYLE } from "../schema/style";
import { drawFitted } from "../render/text";
import { textFxFor } from "../render/text-fx";
import { drawStickerLayer } from "../render/media/stickers";
import { drawWordmark } from "../render/wordmark";
import { drawFlat } from "../render/frames";
import type { Ctx2D } from "../render/frames";
import { resolveType, typeColour } from "../render/type";
import { FONT_FRAUNCES, FONT_FRAUNCES_ITALIC, FONT_SERIF } from "../render/fonts";
import { luminance, mix, withAlpha } from "../render/color";
import { renderLayout } from "../render/layouts";
import { roundRect } from "../render/canvas";
import { captionSink, lastWord, paperTone } from "./util";

/**
 * "Spread" — an editorial spread with the device on a colour block.
 *
 * The serif headline sits on warm stock, and the screenshot floats on a solid
 * accent panel that is larger than the device itself. That panel is what makes it a
 * spread rather than a page: the image is set into a field of colour.
 *
 * P3: consumes `spec.style` / `spec.colour`, falling back to defaults.
 *
 * Premium Batch 2 (A): serif wordmark behind the device, serif-italic last
 * word, subhead lifted to the must-read floor. Variant B breaks the panel out
 * to a full-width field running off the bottom edge, with a same-capture
 * satellite crop peeling off its corner (editorial-01 pattern).
 */
function renderSpread(ctx: Ctx2D, spec: RenderSpec, alt: boolean): void {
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

  const geometry = renderLayout(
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
      deviceScale: alt ? 0.64 : 0.6,
      tilt: 0.02,
      radius: 26 * s,
      shadow: true,
      bleed: alt ? 0.06 : 0.1,
      scrim: paper,
    },
    (g) => {
      // The colour panel goes behind the device, offset like a printed plate.
      // B breaks it out into a full-width field that runs off the bottom edge.
      if (g.media) {
        ctx.fillStyle = withAlpha(theme.accent, 0.92);
        if (alt) {
          const fieldY = g.media.y - 44 * s;
          ctx.fillRect(0, fieldY, width, height - fieldY);
        } else {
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
        if (g.kind !== "media") {
          drawWordmark(ctx, spec, {
            alpha: alt ? 0.18 : 0.1,
            centerY: g.media.y + g.media.h * 0.55,
            family: FONT_FRAUNCES,
            weight: 900,
          });
        }
      }

      ctx.fillStyle = mix("#161514", paper, 0.25);
      ctx.fillRect(g.head.x, g.head.y - 40 * s, 58 * s, 5 * s);

      const headlineText =
        style.uppercase === "headline" ? spec.headline.toUpperCase() : spec.headline;
      drawStickerLayer(ctx, spec);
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
      const bottom = g.head.y + headline.lines.length * headline.fontSize * 1.0;

      if (!spec.subhead) return bottom;

      // B's sticker chip hangs below the baseline; give the subhead room.
      const top = bottom + (alt ? 54 : 24) * s;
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
        { x: g.head.x, y: top, w: g.head.w * 0.94, h: 150 * s },
        { min: 36 * s, max: 58 * s, maxLines: 2, color: bodyColor },
      );
      return top + sub.lines.length * sub.fontSize * 1.5;
    },
  );

  // B only: one satellite crop of the same screenshot peels off the field's
  // top-right corner. Same-capture crop only (provenance lock, editorial-01).
  if (alt && geometry.media && geometry.kind !== "media") {
    const shotAspect = spec.screenshot.height / Math.max(1, spec.screenshot.width);
    const satW = geometry.media.w * 0.22;
    const satH = satW * shotAspect;
    const satX = geometry.media.x + geometry.media.w * 0.98 - satW / 2;
    const satY = geometry.media.y - 44 * s - satH * 0.12;
    ctx.save();
    ctx.translate(satX + satW / 2, satY + satH / 2);
    ctx.rotate(-0.09);
    ctx.translate(-(satX + satW / 2), -(satY + satH / 2));
    drawFlat(ctx, spec.screenshot, { x: satX, y: satY, w: satW, h: satH, radius: 18 * s }, {
      shadow: true,
    });
    ctx.restore();
  }

  ctx.restore();
}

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
  scene: {
    base: (spec) => paperTone(spec.theme.accent, 0.14),
    legacy: "grain",
    palette: (spec) => [paperTone(spec.theme.accent, 0.14), spec.theme.accent],
    shot: false,
  },
  paletteAffinity(palette) {
    const light = palette.filter((c) => luminance(c) > 0.5).length;
    return 0.55 + Math.min(0.25, light * 0.08);
  },

  render(ctx, spec) {
    renderSpread(ctx, spec, false);
  },
};
