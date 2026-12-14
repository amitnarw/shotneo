import type { TemplateMeta } from "../schema/template";
import { DEFAULT_TYPE_STYLE, DEFAULT_COLOUR_STYLE } from "../schema/style";
import { drawFitted } from "../render/text";
import { textFxFor } from "../render/text-fx";
import { drawStickerLayer } from "../render/media/stickers";
import { badgeRect } from "../render/badges";
import { FONT_FRAUNCES_ITALIC } from "../render/fonts";
import { resolveType, typeColour } from "../render/type";
import { luminance, saturation, withAlpha } from "../render/color";
import { renderLayout } from "../render/layouts";
import { roundRect } from "../render/canvas";
import { captionSink, lastWord } from "./util";

/**
 * "Signal" — bold with a broadcast motif.
 *
 * Rounded bars step down from the top-right like a level meter. Straight device,
 * no tilt: where Pulse is a loud disc, Signal is a loud graph. The bars live above
 * the headline so they never cross the copy.
 *
 * P3: consumes `spec.style` / `spec.colour`, falling back to defaults.
 */
export const signal01: TemplateMeta = {
  id: "signal-01",
  name: "Signal",
  family: "bold",
  typography: "geometric",
  colour: "accent",
  background: "mesh",
  density: "hero",
  device: "straight",
  profiles: ["ios", "play"],
  scene: { base: (spec) => spec.theme.bg, legacy: "mesh" },
  paletteAffinity(palette) {
    const strong = palette.some((c) => saturation(c) > 0.4);
    return 0.5 + (strong ? 0.25 : 0.05);
  },

  render(ctx, spec) {
    const { width, height, profile, theme } = spec;
    const s = width / 1320;
    const pad = (profile === "play" ? 56 : 88) * s;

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
        deviceScale: 0.62,
        radius: 22 * s,
        shadow: true,
        bleed: 0.12,
        scrim: theme.bg,
      },
      (g) => {
        if (g.kind === "hero" || g.kind === "device-top") {
          // Level-meter bars as set-progress steps: bars fill one by one as
          // the carousel advances (honest set position, not a claim). When a
          // proof badge occupies the top-right corner, the bars yield to it.
          const badgeSlot = badgeRect(spec);
          const yieldToBadge = badgeSlot !== null && spec.badge?.position === "top-right";
          if (!yieldToBadge) {
            const filled = Math.min(5, (spec.panelIndex ?? 0) + 1);
            const numeralInk = luminance(theme.accent) > 0.45 ? "#17141a" : "#ffffff";
            for (let i = 0; i < 5; i++) {
              const barW = width * (0.26 - i * 0.04);
              const barX = width - pad - barW;
              const barY = height * 0.045 + i * 30 * s;
              const isFilled = i < filled;
              ctx.fillStyle = withAlpha(theme.accent, isFilled ? 0.95 - i * 0.04 : 0.16);
              roundRect(ctx, barX, barY, barW, 16 * s, 8 * s);
              ctx.fill();
              if (isFilled) {
                ctx.save();
                ctx.fillStyle = numeralInk;
                ctx.font = `700 ${Math.max(9, 13 * s)}px Inter, system-ui, sans-serif`;
                ctx.textAlign = "left";
                ctx.textBaseline = "middle";
                ctx.fillText(String(i + 1).padStart(2, "0"), barX + 12 * s, barY + 8.5 * s);
                ctx.restore();
              }
            }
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
            fontSize: 170 * s * style.scale,
            lineHeight: headType.lineHeight,
            letterSpacing: headType.letterSpacing,
            align: g.align,
          },
          g.head,
          {
            min: 64 * s,
            max: 184 * s,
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
        const bottom = g.head.y + headline.lines.length * headline.fontSize * 1.0;

        if (!spec.subhead) return bottom;

        const top = bottom + 26 * s;
        const sub = drawFitted(
          ctx,
          spec.subhead,
          {
            family: bodyType.fontFamily,
            weight: bodyType.fontWeight,
            fontSize: 54 * s * style.scale,
            lineHeight: bodyType.lineHeight,
            letterSpacing: bodyType.letterSpacing,
            align: g.align,
          },
          { x: g.head.x, y: top, w: g.head.w, h: 140 * s },
          { min: 38 * s, max: 56 * s, maxLines: 2, color: bodyColor },
        );
        return top + sub.lines.length * sub.fontSize * 1.4;
      },
    );

    ctx.restore();
  },
};
