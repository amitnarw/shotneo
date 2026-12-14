import type { RenderSpec, TemplateMeta } from "../schema/template";
import { DEFAULT_TYPE_STYLE, DEFAULT_COLOUR_STYLE } from "../schema/style";
import { drawFitted } from "../render/text";
import { textFxFor } from "../render/text-fx";
import { drawStickerLayer } from "../render/media/stickers";
import { drawWordmark } from "../render/wordmark";
import { badgeRect } from "../render/badges";
import { FONT_FRAUNCES_ITALIC } from "../render/fonts";
import type { Ctx2D } from "../render/frames";
import { resolveType, typeColour } from "../render/type";
import { luminance, mix, saturation, withAlpha } from "../render/color";
import { renderLayout } from "../render/layouts";
import { roundRect } from "../render/canvas";
import { captionSink, lastWord } from "./util";

/**
 * "Vault" — dark, duotone, upright.
 *
 * Uppercase headline over a near-black mesh, with a single accent rule. The device
 * stands straight and fully visible, which reads as "serious app" rather than
 * "marketing". The duotone comes from the background: base black pulled toward the
 * app's accent, never a coloured device.
 *
 * P3: consumes `spec.style` / `spec.colour`, falling back to defaults.
 *
 * Premium Batch 2 (A): faint wordmark behind the device, sticker-chip seal on
 * the last word, accent rule yields to a top-left proof badge. Variant B swaps
 * in a serif-italic voice over a tinted accent panel with deeper bleed.
 */
function renderVault(ctx: Ctx2D, spec: RenderSpec, alt: boolean): void {
  const { width, height, profile, theme } = spec;
  const s = width / 1320;
  const pad = (profile === "play" ? 60 : 100) * s;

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
      deviceScale: alt ? 0.6 : 0.63,
      radius: 20 * s,
      shadow: true,
      bleed: alt ? 0.18 : 0.06,
      scrim: base,
    },
    (g) => {
      if (g.media) {
        // B only: a tinted accent panel set behind the device, seal-like.
        if (alt) {
          ctx.fillStyle = withAlpha(theme.accent, 0.16);
          roundRect(
            ctx,
            g.media.x - 36 * s,
            g.media.y - 36 * s,
            g.media.w + 72 * s,
            g.media.h + 72 * s,
            34 * s,
          );
          ctx.fill();
        }
        if (g.kind !== "media") {
          drawWordmark(ctx, spec, {
            alpha: alt ? 0.22 : 0.11,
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
          fontSize: 154 * s * style.scale,
          lineHeight: headType.lineHeight,
          letterSpacing: headType.letterSpacing,
          align: g.align,
        },
        g.head,
        {
          min: 56 * s,
          max: 164 * s,
          maxLines: 2,
          color: headColor,
          // A: the last word rides a near-flat sticker chip — a seal stamp.
          // B: serif-italic mixed voice instead.
          fx: textFxFor(
            spec,
            alt
              ? { emphasis: lastWord(headlineText), emphasisFamily: FONT_FRAUNCES_ITALIC }
              : { emphasis: lastWord(headlineText), chip: true, chipRotate: -2 },
            headColor,
          ),
          fxScale: s,
          onMeasure: captionSink(spec, g.head.x, g.head.y),
        },
      );
      const bottom = g.head.y + headline.lines.length * headline.fontSize * 1.02;

      // Accent rule under the measured headline. Yields to a top-left proof
      // badge (signal-01 pattern) so the two never collide.
      const badgeSlot = badgeRect(spec);
      const yieldToBadge = badgeSlot !== null && spec.badge?.position === "top-left";
      if (!yieldToBadge) {
        ctx.fillStyle = theme.accent;
        ctx.fillRect(g.head.x, bottom + 22 * s, 76 * s, 5 * s);
      }

      if (!spec.subhead) return bottom + 30 * s;

      const top = bottom + 48 * s;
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
        { min: 38 * s, max: 58 * s, maxLines: 2, color: bodyColor },
      );
      return top + sub.lines.length * sub.fontSize * 1.45;
    },
  );

  ctx.restore();
}

export const vault01: TemplateMeta = {
  id: "vault-01",
  name: "Vault",
  family: "dark",
  typography: "grotesk",
  colour: "duotone",
  background: "mesh",
  density: "hero",
  device: "straight",
  profiles: ["ios", "play"],
  scene: {
    base: (spec) => mix("#06060a", spec.theme.accent, 0.1),
    legacy: "mesh",
  },
  paletteAffinity(palette) {
    if (palette.length === 0) return 0.5;
    const mean = palette.reduce((sum, c) => sum + luminance(c), 0) / palette.length;
    const peak = Math.max(...palette.map(saturation));
    return 0.45 + Math.min(0.3, (1 - mean) * 0.35) + Math.min(0.15, peak * 0.15);
  },

  render(ctx, spec) {
    renderVault(ctx, spec, false);
  },
};
