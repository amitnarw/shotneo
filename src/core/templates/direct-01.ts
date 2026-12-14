import type { RenderSpec, TemplateMeta } from "../schema/template";
import { DEFAULT_TYPE_STYLE, DEFAULT_COLOUR_STYLE } from "../schema/style";
import { drawFitted } from "../render/text";
import { textFxFor } from "../render/text-fx";
import { drawStickerLayer } from "../render/media/stickers";
import { drawWordmark } from "../render/wordmark";
import { FONT_FRAUNCES_ITALIC } from "../render/fonts";
import type { Ctx2D } from "../render/frames";
import { resolveType, typeColour } from "../render/type";
import { renderLayout } from "../render/layouts";
import { captionSink, lastWord } from "./util";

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
 *
 * Premium Batch 2 (A): the must-read subhead joins under the hairline at floor
 * size, the last word takes a serif-italic voice, and the giant wordmark sits
 * faint (alpha ~0.05) and low, mostly behind the plate — ink-coverage stays
 * well under the ~5% wordmark budget and outside the caption zone, so the
 * measured headline/subhead boxes remain the counted tagline on Play.
 * Variant B scales the headline up, thickens to a double rule and lets the
 * plate bleed while the wordmark strip strengthens slightly.
 */
function renderDirect(ctx: Ctx2D, spec: RenderSpec, alt: boolean): void {
  const { width, height, theme } = spec;
  const s = width / 1320;
  const pad = 56 * s;
  const ink = theme.isDark ? "#f4f4f1" : "#0d0d0f";
  const ground = theme.isDark ? "#0d0d0f" : "#f4f4f1";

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
      profile: "play",
      frame: spec.frame,
      screenshot: spec.screenshot,
      scale: s,
      pad,
      align: style.align,
      radius: 0,
      shadow: false,
      bleed: alt ? 0.06 : 0,
      scrim: ground,
    },
    (g) => {
      // Faint, low wordmark: behind the plate's lower edge, edges peeking out
      // at the margins. Deliberately offset from the caption band (see header).
      if (g.media && g.kind !== "media") {
        drawWordmark(ctx, spec, {
          alpha: alt ? 0.09 : 0.05,
          centerY: alt ? height * 0.9 : g.media.y + g.media.h * 0.94,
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
          fontSize: (alt ? 196 : 160) * s * style.scale,
          lineHeight: headType.lineHeight,
          letterSpacing: headType.letterSpacing,
          align: "left",
        },
        g.head,
        {
          min: 56 * s,
          max: (alt ? 208 : 176) * s,
          maxLines: 2,
          color: headColor,
          fx: textFxFor(
            spec,
            { emphasis: lastWord(headlineText), emphasisFamily: FONT_FRAUNCES_ITALIC },
            headColor,
          ),
          fxScale: s,
          onMeasure: captionSink(spec, g.head.x, g.head.y),
        },
      );
      const bottom = g.head.y + headline.lines.length * headline.fontSize * 0.98;

      // Hairline across the full width, the only ornament. B doubles it.
      ctx.fillStyle = ink;
      ctx.fillRect(0, bottom + 30 * s, width, Math.max(1, (alt ? 3.5 : 2) * s));

      if (!spec.subhead) return bottom + 34 * s;

      const top = bottom + (alt ? 52 : 48) * s;
      const sub = drawFitted(
        ctx,
        spec.subhead,
        {
          family: bodyType.fontFamily,
          weight: bodyType.fontWeight,
          fontSize: (alt ? 60 : 56) * s * style.scale,
          lineHeight: bodyType.lineHeight,
          letterSpacing: bodyType.letterSpacing,
          align: "left",
        },
        { x: g.head.x, y: top, w: g.head.w * 0.94, h: 150 * s },
        { min: 36 * s, max: 60 * s, maxLines: 2, color: bodyColor },
      );
      const subBottom = top + sub.lines.length * sub.fontSize * 1.4;

      if (alt) {
        ctx.fillStyle = ink;
        ctx.fillRect(0, subBottom + 26 * s, width, Math.max(1, 2 * s));
        return subBottom + 30 * s;
      }
      return subBottom;
    },
  );

  ctx.restore();
}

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
    renderDirect(ctx, spec, false);
  },
};
