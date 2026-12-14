import type { TemplateMeta } from "../schema/template";
import { DEFAULT_TYPE_STYLE, DEFAULT_COLOUR_STYLE } from "../schema/style";
import { drawFitted } from "../render/text";
import { textFxFor } from "../render/text-fx";
import { drawStickerLayer } from "../render/media/stickers";
import { drawWordmark } from "../render/wordmark";
import { resolveType, typeColour } from "../render/type";
import { saturation, withAlpha } from "../render/color";
import { renderLayout } from "../render/layouts";
import { captionSink, lastWord } from "./util";

/**
 * "Pulse" — the loud one.
 *
 * Huge type and a saturated disc bleeding behind the device. Built for apps whose
 * screenshots are low-contrast and need the marketing frame to carry the energy.
 *
 * The old fixed kicker ("THE QUICK WAY") was removed in T11: it was a claim printed
 * on every user's listing, and no template should assert something about the app.
 *
 * P3: consumes `spec.style` / `spec.colour`, falling back to defaults.
 */
export const bold01: TemplateMeta = {
  id: "bold-01",
  name: "Pulse",
  family: "bold",
  typography: "geometric",
  colour: "full",
  background: "solid",
  density: "hero",
  device: "tilt3d",
  profiles: ["ios", "play"],
  scene: { base: (spec) => spec.theme.bg },
  paletteAffinity(palette) {
    const strong = palette.filter((c) => saturation(c) > 0.35).length;
    return 0.45 + Math.min(0.45, strong * 0.15);
  },

  render(ctx, spec) {
    const { width, height, profile, theme } = spec;
    const s = width / 1320;
    const pad = (profile === "play" ? 64 : 90) * s;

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
        deviceScale: 0.667,
        tilt: -0.055,
        radius: 26 * s,
        shadow: true,
        bleed: 0.03,
        scrim: theme.bg,
      },
      (g) => {
        // Saturated disc, centred on wherever the device went. Batch 1:
        // committed solid field (hard edge) instead of the radial wash, with
        // the giant wordmark printed across it behind the device.
        if (g.media) {
          const discCx = g.media.x + g.media.w / 2;
          const discCy = g.media.y + g.media.h * 0.46;
          const discR = Math.max(width * 0.47, g.media.w * 0.9);
          ctx.fillStyle = withAlpha(theme.accent, 0.96);
          ctx.beginPath();
          ctx.arc(discCx, discCy, discR, 0, Math.PI * 2);
          ctx.fill();
          // Wordmark only in set context (panelCount > 1): on a single panel
          // it crops to pale fragments that read as dirt on the clean disc.
          if (g.kind !== "media" && (spec.panelCount ?? 1) > 1) {
            drawWordmark(ctx, spec, { alpha: 0.12, centerY: discCy });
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
            fontSize: 190 * s * style.scale,
            lineHeight: headType.lineHeight,
            letterSpacing: headType.letterSpacing,
            align: g.align,
          },
          g.head,
          {
            min: 76 * s,
            max: 200 * s,
            maxLines: 2,
            color: headColor,
            // Signature device: the emphasis word rides a rotated sticker chip.
            fx: textFxFor(
              spec,
              { emphasis: lastWord(headlineText), chip: true, chipRotate: -3.5 },
              headColor,
            ),
            fxScale: s,
            onMeasure: captionSink(spec, g.head.x, g.head.y),
          },
        );
        const bottom = g.head.y + headline.lines.length * headline.fontSize * 0.96;

        if (!spec.subhead) return bottom;

        // The signature chip hangs below the baseline; reserve its descent so
        // the subhead never slides under the chip.
        const chipActive = spec.textFx ? spec.textFx.chip : true;
        const subheadTop = bottom + (chipActive ? 62 * s : 28 * s);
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
          { x: g.head.x, y: subheadTop, w: g.head.w, h: 160 * s },
          { min: 42 * s, max: 64 * s, maxLines: 2, color: bodyColor },
        );
        return subheadTop + sub.lines.length * sub.fontSize * 1.35;
      },
    );

    ctx.restore();
  },
};
