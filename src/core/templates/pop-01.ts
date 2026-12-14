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
import { luminance, saturation, withAlpha } from "../render/color";
import { renderLayout } from "../render/layouts";
import { roundRect } from "../render/canvas";
import { mulberry32 } from "../render/rng";
import { captionSink, lastWord, panelSeed } from "./util";

/**
 * "Pop" — playful, tilted, confetti.
 *
 * A saturated panel behind a tilted device and a scatter of confetti drawn from the
 * seed. The type stays Inter (no rounded family is bundled) but the weight and the
 * tight tracking give it the chunky feel the style needs.
 *
 * P3: consumes `spec.style` / `spec.colour`, falling back to defaults.
 *
 * Premium Batch 2 (A): wordmark behind the device, sticker-chip last word,
 * confetti drifts per panel via panelSeed() (bubble-01 pattern) and yields to
 * right-side proof badges. Variant B doubles the confetti, widens the panel
 * and swaps in a serif-italic voice for deliberate clash.
 */
function renderPop(ctx: Ctx2D, spec: RenderSpec, alt: boolean): void {
  const { width, height, theme } = spec;
  const s = width / 1320;
  const pad = 86 * s;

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
      profile: "ios",
      frame: spec.frame,
      screenshot: spec.screenshot,
      scale: s,
      pad,
      align: style.align,
      deviceScale: alt ? 0.66 : 0.62,
      tilt: -0.045,
      radius: 26 * s,
      shadow: true,
      bleed: alt ? 0.15 : 0.14,
      scrim: theme.bg,
    },
    (g) => {
      // Saturated panel + wordmark are drawn after the copy is measured
      // (drawPanelFor below): renderLayout pushes the device below the copy
      // band, and a panel placed at the pre-push position would cut across
      // the subhead. B commits wider.

      // Confetti, deterministic per panel (panelSeed), kept out of the copy
      // band — and out of any right-side proof-badge slot (signal-01 yield).
      const random = mulberry32(panelSeed(spec, 11));
      const colours = [theme.accent, "#ffffff", withAlpha(theme.fg, 0.55)];
      const badgeSlot = badgeRect(spec);
      const yieldRight =
        badgeSlot !== null &&
        (spec.badge?.position === "top-right" || spec.badge?.position === "bottom-right");
      ctx.save();
      const pieces = alt ? 34 : 20;
      for (let i = 0; i < pieces; i++) {
        const x = random() * width;
        const inTop = i % 3 === 0;
        const y = inTop ? random() * height * 0.2 : height * (0.72 + random() * 0.26);
        // Right-side badge owns its corner; confetti pieces landing there step aside.
        if (yieldRight && badgeSlot) {
          const inBadgeY = inTop
            ? y > badgeSlot.y - 20 * s && y < badgeSlot.y + badgeSlot.h + 20 * s
            : y > badgeSlot.y - 20 * s && y < badgeSlot.y + badgeSlot.h + 20 * s;
          if (inBadgeY && x > badgeSlot.x - 20 * s) continue;
        }
        const r = ((alt ? 6 : 4) + random() * (alt ? 10 : 8)) * s;
        ctx.fillStyle = colours[i % colours.length] as string;
        ctx.globalAlpha = 0.55 + random() * 0.4;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      const headlineText =
        style.uppercase === "headline" ? spec.headline.toUpperCase() : spec.headline;
      drawStickerLayer(ctx, spec);
      const headline = drawFitted(
        ctx,
        headlineText,
        {
          family: headType.fontFamily,
          weight: headType.fontWeight,
          fontSize: (alt ? 184 : 170) * s * style.scale,
          lineHeight: headType.lineHeight,
          letterSpacing: headType.letterSpacing,
          align: g.align,
        },
        g.head,
        {
          min: 60 * s,
          max: (alt ? 192 : 176) * s,
          maxLines: 2,
          color: headColor,
          fx: textFxFor(
            spec,
            alt
              ? { emphasis: lastWord(headlineText), emphasisFamily: FONT_FRAUNCES_ITALIC }
              : { emphasis: lastWord(headlineText), chip: true, chipRotate: -5 },
            headColor,
          ),
          fxScale: s,
          onMeasure: captionSink(spec, g.head.x, g.head.y),
        },
      );
      const bottom = g.head.y + headline.lines.length * headline.fontSize * 0.98;

      // Panel + wordmark, centred on the device's final (pushed) position —
      // mirrors renderLayout's hero push + bleed so the panel never meets copy.
      const drawPanelFor = (copyBottom: number) => {
        if (!g.media) return;
        const bleed = alt ? 0.15 : 0.14;
        const mediaTop =
          g.kind === "hero"
            ? Math.max(g.media.y, copyBottom + height * 0.025) + bleed * g.media.h
            : g.media.y;
        const cx = g.media.x + g.media.w / 2;
        const cy = mediaTop + g.media.h / 2;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(alt ? -0.05 : -0.035);
        ctx.fillStyle = withAlpha(theme.accent, 0.95);
        roundRect(
          ctx,
          -g.media.w * (alt ? 0.66 : 0.62),
          -g.media.h * (alt ? 0.57 : 0.54),
          g.media.w * (alt ? 1.32 : 1.24),
          g.media.h * (alt ? 1.14 : 1.08),
          44 * s,
        );
        ctx.fill();
        ctx.restore();
        if (g.kind !== "media") {
          drawWordmark(ctx, spec, {
            alpha: alt ? 0.22 : 0.12,
            centerY: cy + g.media.h * 0.08,
          });
        }
      };

      if (!spec.subhead) {
        drawPanelFor(bottom);
        return bottom;
      }

      // A's sticker chip hangs below the baseline; give the subhead room.
      const top = bottom + (alt ? 24 : 54) * s;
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
      const copyBottom = top + sub.lines.length * sub.fontSize * 1.35;
      drawPanelFor(copyBottom);
      return copyBottom;
    },
  );

  ctx.restore();
}

export const pop01: TemplateMeta = {
  id: "pop-01",
  name: "Pop",
  family: "playful",
  typography: "rounded",
  colour: "full",
  background: "mesh",
  density: "hero",
  device: "tilt3d",
  profiles: ["ios"],
  scene: { base: (spec) => spec.theme.bg, legacy: "mesh" },
  paletteAffinity(palette) {
    if (palette.length === 0) return 0.5;
    const peak = Math.max(...palette.map(saturation));
    const mean = palette.reduce((sum, c) => sum + luminance(c), 0) / palette.length;
    return 0.5 + Math.min(0.3, peak * 0.3) - Math.min(0.15, mean * 0.15);
  },

  render(ctx, spec) {
    renderPop(ctx, spec, false);
  },
};
