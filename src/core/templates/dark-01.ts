import type { RenderSpec, TemplateMeta } from "../schema/template";
import { DEFAULT_TYPE_STYLE, DEFAULT_COLOUR_STYLE } from "../schema/style";
import { drawFitted } from "../render/text";
import { textFxFor } from "../render/text-fx";
import { drawStickerLayer } from "../render/media/stickers";
import { drawWordmark } from "../render/wordmark";
import { FONT_FRAUNCES_ITALIC } from "../render/fonts";
import type { Ctx2D } from "../render/frames";
import { resolveType, typeColour } from "../render/type";
import { luminance, mix, saturation, withAlpha } from "../render/color";
import { renderLayout } from "../render/layouts";
import { captionSink, lastWord } from "./util";

/**
 * "Afterglow" — the cinematic one.
 *
 * A deterministic mesh gradient in the app's own colours, centred type and the
 * device floating in a pool of light. Best when the screenshots are dark and the
 * app has a strong accent colour.
 *
 * P3: consumes `spec.style` / `spec.colour`, falling back to defaults.
 *
 * Premium Batch 2 (A): giant wordmark behind the device at cinematic alpha,
 * serif-italic mixed voice on the last word, modest layout bleed. Variant B
 * commits harder: bigger bleed, denser glow, sticker-chip signature.
 */
function renderAfterglow(ctx: Ctx2D, spec: RenderSpec, alt: boolean): void {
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
      deviceScale: alt ? 0.66 : 0.62,
      tilt: 0.035,
      radius: 24 * s,
      shadow: true,
      bleed: alt ? 0.24 : 0.12,
      scrim: base,
    },
    (g) => {
      // Pool of light under the device, so it floats rather than sits. The
      // giant wordmark rides inside the glow, behind the device (Batch 2).
      if (g.media) {
        const cx = g.media.x + g.media.w / 2;
        const cy = g.media.y + g.media.h * 0.55;
        const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, g.media.w * (alt ? 1.15 : 0.95));
        glow.addColorStop(0, withAlpha(theme.accent, alt ? 0.5 : 0.38));
        glow.addColorStop(0.55, withAlpha(theme.accent, (alt ? 0.5 : 0.38) * 0.45));
        glow.addColorStop(1, withAlpha(theme.accent, 0));
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, width, height);
        if (g.kind !== "media") {
          drawWordmark(ctx, spec, {
            alpha: alt ? 0.26 : 0.14,
            centerY: g.media.y + g.media.h * 0.58,
          });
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
          fontSize: (alt ? 168 : 150) * s * style.scale,
          lineHeight: headType.lineHeight,
          letterSpacing: headType.letterSpacing,
          align: g.align,
        },
        g.head,
        {
          min: 60 * s,
          max: (alt ? 184 : 164) * s,
          maxLines: 2,
          color: headColor,
          // A: mixed voice — last word in serif italic. B: sticker chip.
          fx: textFxFor(
            spec,
            alt
              ? { emphasis: lastWord(headlineText), chip: true, chipRotate: -4 }
              : { emphasis: lastWord(headlineText), emphasisFamily: FONT_FRAUNCES_ITALIC },
            headColor,
          ),
          fxScale: s,
          onMeasure: captionSink(spec, g.head.x, g.head.y),
        },
      );
      const bottom = g.head.y + headline.lines.length * headline.fontSize * 1.02;

      if (!spec.subhead) return bottom;

      // B's sticker chip hangs below the baseline; give the subhead room.
      const subheadTop = bottom + (alt ? 54 : 26) * s;
      const sub = drawFitted(
        ctx,
        spec.subhead,
        {
          family: bodyType.fontFamily,
          weight: bodyType.fontWeight,
          fontSize: (alt ? 60 : 58) * s * style.scale,
          lineHeight: bodyType.lineHeight,
          letterSpacing: bodyType.letterSpacing,
          align: g.align,
        },
        { x: g.head.x, y: subheadTop, w: g.head.w, h: 160 * s },
        { min: 40 * s, max: 60 * s, maxLines: 2, color: bodyColor },
      );
      return subheadTop + sub.lines.length * sub.fontSize * 1.4;
    },
  );

  ctx.restore();
}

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
    renderAfterglow(ctx, spec, false);
  },
};
