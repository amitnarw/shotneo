import type { TemplateMeta } from "../schema/template";
import { DEFAULT_TYPE_STYLE, DEFAULT_COLOUR_STYLE } from "../schema/style";
import { drawFitted } from "../render/text";
import { textFxFor } from "../render/text-fx";
import { drawStickerLayer } from "../render/media/stickers";
import { drawWordmark } from "../render/wordmark";
import { resolveType, typeColour } from "../render/type";
import { mix, saturation, withAlpha } from "../render/color";
import { renderLayout } from "../render/layouts";
import { mulberry32 } from "../render/rng";
import { captionSink, lastWord, panelSeed } from "./util";

/**
 * "Bubble" — playful with depth.
 *
 * Large translucent circles drift behind a floating device. The circles are drawn
 * from the seed, so a set looks composed rather than random, and each slot keeps the
 * identical field — which is what makes a set feel designed as a set.
 *
 * P3: consumes `spec.style` / `spec.colour`, falling back to defaults.
 */
export const bubble01: TemplateMeta = {
  id: "bubble-01",
  name: "Bubble",
  family: "playful",
  typography: "rounded",
  colour: "full",
  background: "solid",
  density: "collage",
  device: "floating",
  profiles: ["ios", "play"],
  scene: { base: (spec) => mix(spec.theme.bg, spec.theme.accent, 0.3) },
  paletteAffinity(palette) {
    const peak = Math.max(0, ...palette.map(saturation));
    return 0.5 + Math.min(0.3, peak * 0.3);
  },

  render(ctx, spec) {
    const { width, height, profile, theme } = spec;
    const s = width / 1320;
    const pad = (profile === "play" ? 56 : 88) * s;
    const ground = mix(theme.bg, theme.accent, 0.3);

    const style = spec.style ?? DEFAULT_TYPE_STYLE;
    const colour = spec.colour ?? DEFAULT_COLOUR_STYLE;
    const headType = resolveType(style, "heading");
    const bodyType = resolveType(style, "body");
    const headColor = typeColour(colour, theme, "heading");
    const bodyColor = typeColour(colour, theme, "body");

    ctx.save();

    const random = mulberry32(spec.seed + 29);
    const tints = [theme.accent, "#ffffff", mix(theme.accent, "#ffffff", 0.4)];
    // Radii and palette stay identical across the set (the designed-field
    // promise); centres drift a little more with each panel so the set is
    // composed, not photocopied. Panel 0 keeps the canonical field.
    const driftRng = mulberry32(panelSeed(spec, 101));
    const driftScale = Math.min(1, spec.panelIndex ?? 0);
    for (let i = 0; i < 7; i++) {
      const cx = random() * width + (driftRng() - 0.5) * width * 0.07 * driftScale;
      const cy = random() * height + (driftRng() - 0.5) * height * 0.05 * driftScale;
      const r = (0.12 + random() * 0.22) * width;
      ctx.fillStyle = withAlpha(tints[i % tints.length] as string, 0.14 + random() * 0.12);
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }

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
        deviceScale: 0.6,
        tilt: 0,
        radius: 28 * s,
        shadow: true,
        bleed: 0.12,
        scrim: ground,
      },
      (g) => {
        // Wordmark only in set context (panelCount > 1): on a single panel
        // it crops to stray letter fragments at the canvas edges.
        if (g.media && g.kind !== "media" && (spec.panelCount ?? 1) > 1) {
          drawWordmark(ctx, spec, {
            alpha: 0.09,
            centerY: g.media.y + g.media.h * 0.58,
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
            fontSize: 150 * s * style.scale,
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
            fx: textFxFor(
              spec,
              { emphasis: lastWord(headlineText), chip: true, chipRotate: -3 },
              headColor,
            ),
            fxScale: s,
            onMeasure: captionSink(spec, g.head.x, g.head.y),
          },
        );
        const bottom = g.head.y + headline.lines.length * headline.fontSize * 1.02;

        if (!spec.subhead) return bottom;

        const top = bottom + 24 * s;
        const sub = drawFitted(
          ctx,
          spec.subhead,
          {
            family: bodyType.fontFamily,
            weight: bodyType.fontWeight,
            fontSize: 52 * s * style.scale,
            lineHeight: bodyType.lineHeight,
            letterSpacing: bodyType.letterSpacing,
            align: g.align,
          },
          { x: g.head.x, y: top, w: g.head.w, h: 130 * s },
          { min: 36 * s, max: 54 * s, maxLines: 2, color: bodyColor },
        );
        return top + sub.lines.length * sub.fontSize * 1.4;
      },
    );

    ctx.restore();
  },
};
