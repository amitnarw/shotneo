import type { TemplateMeta } from "../schema/template";
import { DEFAULT_TYPE_STYLE, DEFAULT_COLOUR_STYLE } from "../schema/style";
import { drawFitted } from "../render/text";
import { textFxFor } from "../render/text-fx";
import { resolveType, typeColour } from "../render/type";
import { drawFlat } from "../render/frames";
import { roundRect } from "../render/canvas";
import { luminance, mix, withAlpha } from "../render/color";
import { drawIcon } from "../icons/lucide";
import { drawStickerLayer } from "../render/media/stickers";
import { captionSink } from "./util";

/**
 * "Cards" — stacked rounded UI cards.
 *
 * The same screenshot is drawn three times as a rounded card, each layer offset
 * and rotated a degree or two with its own soft shadow. The headline sits above
 * the stack; a small icon strip anchors the bottom. No phone shell, no single
 * flat hero: the stack and its shadows are the composition.
 */

const INK = "#f7f3ea";

export const cards01: TemplateMeta = {
  id: "cards-01",
  name: "Cards",
  family: "minimal",
  typography: "grotesk",
  colour: "duotone",
  background: "solid",
  density: "collage",
  device: "flat",
  profiles: ["ios", "play"],
  scene: {
    base: (spec) => mix("#121118", spec.theme.accent, 0.18),
  },
  paletteAffinity(palette) {
    const dark = palette.filter((c) => {
      const n = Number.parseInt(c.slice(1), 16);
      const lum =
        (((n >> 16) & 255) * 0.2126 + ((n >> 8) & 255) * 0.7152 + (n & 255) * 0.0722) / 255;
      return lum < 0.5;
    }).length;
    return 0.5 + Math.min(0.1, dark * 0.025);
  },

  render(ctx, spec) {
    const { width, height, profile, theme } = spec;
    const s = width / 1320;
    const play = profile === "play";
    const pad = (play ? 52 : 86) * s;

    const style = spec.style ?? DEFAULT_TYPE_STYLE;
    const colour = spec.colour ?? DEFAULT_COLOUR_STYLE;
    const headType = resolveType(style, "heading");
    const bodyType = resolveType(style, "body");

    const ground = mix("#121118", theme.accent, 0.18);
    const ink = luminance(ground) > 0.52 ? "#16141c" : INK;
    const headColor = colour.mode === "manual" ? typeColour(colour, theme, "heading") : ink;
    const bodyColor = colour.mode === "manual" ? typeColour(colour, theme, "body") : withAlpha(ink, 0.68);

    ctx.save();

    if (!spec.background && !spec.backdrop && !spec.panorama) {
      const wash = ctx.createLinearGradient(0, 0, width * 0.7, height);
      wash.addColorStop(0, mix("#171420", theme.accent, 0.26));
      wash.addColorStop(0.52, ground);
      wash.addColorStop(1, mix("#0d0c12", theme.accent, 0.12));
      ctx.fillStyle = wash;
      ctx.fillRect(0, 0, width, height);
    } else if (spec.backdrop || spec.panorama) {
      // A photo or panorama is already painted; a quiet veil keeps the stack
      // and the white type legible without hiding the image.
      ctx.fillStyle = "rgba(10,9,14,0.46)";
      ctx.fillRect(0, 0, width, height);
    }

    // A wide accent glow sits behind the stack, like a studio sweep.
    const glow = ctx.createRadialGradient(
      width * 0.52,
      height * 0.52,
      0,
      width * 0.52,
      height * 0.52,
      width * 0.78,
    );
    glow.addColorStop(0, withAlpha(theme.accent, 0.26));
    glow.addColorStop(0.62, withAlpha(theme.accent, 0.08));
    glow.addColorStop(1, withAlpha(theme.accent, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);

    // Stack geometry. Three cards, same source, fanned so three edges read.
    const cardW = width * (play ? 0.48 : 0.45);
    const cardH = Math.min(
      height * 0.47,
      cardW * (spec.screenshot.height / Math.max(1, spec.screenshot.width)),
    );
    const stack = [
      { x: width * 0.225, y: height * 0.365, w: cardW, h: cardH, rot: -0.072, alpha: 0.82 },
      { x: width * 0.31, y: height * 0.378, w: cardW, h: cardH, rot: 0.044, alpha: 0.9 },
      { x: width * 0.275, y: height * 0.398, w: cardW, h: cardH, rot: -0.014, alpha: 1 },
    ];

    for (const card of stack) {
      const cx = card.x + card.w / 2;
      const cy = card.y + card.h / 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(card.rot);
      ctx.translate(-cx, -cy);
      ctx.globalAlpha = card.alpha;
      drawFlat(
        ctx,
        spec.screenshot,
        { x: card.x, y: card.y, w: card.w, h: card.h, radius: 42 * s },
        { shadow: true },
      );
      ctx.globalAlpha = 1;
      // A slim accent edge on the top card separates it from the fanned ones.
      if (card.alpha === 1) {
        roundRect(ctx, card.x, card.y, card.w, card.h, 42 * s);
        ctx.strokeStyle = withAlpha(theme.accent, 0.55);
        ctx.lineWidth = 3 * s;
        ctx.stroke();
      }
      ctx.restore();
    }

    drawStickerLayer(ctx, spec);

    // Type at the top, away from the stack.
    ctx.fillStyle = withAlpha(theme.accent, 0.95);
    roundRect(ctx, pad, height * 0.052, 84 * s, 6 * s, 3 * s);
    ctx.fill();

    const headBox = { x: pad, y: height * 0.068, w: width * 0.82, h: height * 0.185 };
    const headlineText =
      style.uppercase === "headline" ? spec.headline.toUpperCase() : spec.headline;
    const headline = drawFitted(
      ctx,
      headlineText,
      {
        family: headType.fontFamily,
        weight: headType.fontWeight,
        fontSize: 126 * s * style.scale,
        lineHeight: headType.lineHeight,
        letterSpacing: headType.letterSpacing,
        align: "left",
      },
      headBox,
      {
        min: 46 * s,
        max: 156 * s,
        maxLines: 3,
        color: headColor,
        fx: textFxFor(spec, null, headColor),
        fxScale: s,
        onMeasure: captionSink(spec, headBox.x, headBox.y),
      },
    );

    const bottom = headBox.y + headline.lines.length * headline.fontSize * headType.lineHeight;
    if (spec.subhead) {
      const subBox = { x: pad, y: bottom + 16 * s, w: width * 0.68, h: height * 0.06 };
      drawFitted(
        ctx,
        spec.subhead,
        {
          family: bodyType.fontFamily,
          weight: bodyType.fontWeight,
          fontSize: 32 * s * style.scale,
          lineHeight: bodyType.lineHeight,
          letterSpacing: bodyType.letterSpacing,
          align: "left",
        },
        subBox,
        {
          min: 20 * s,
          max: 37 * s,
          maxLines: 2,
          color: bodyColor,
          onMeasure: captionSink(spec, subBox.x, subBox.y),
        },
      );
    }

    // Three icon chips along the bottom: a quiet footer, no invented labels.
    const chipY = height * 0.905;
    for (let i = 0; i < 3; i++) {
      const cx = pad + (54 + i * 98) * s;
      ctx.beginPath();
      ctx.arc(cx, chipY, 34 * s, 0, Math.PI * 2);
      ctx.fillStyle = i === 0 ? withAlpha(theme.accent, 0.95) : "rgba(255,255,255,0.10)";
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.16)";
      ctx.lineWidth = 1.5 * s;
      ctx.stroke();
      drawIcon(
        ctx,
        i === 0 ? "check" : i === 1 ? "heart" : "star",
        26 * s,
        i === 0 ? "#ffffff" : withAlpha(ink, 0.8),
        cx - 13 * s,
        chipY - 13 * s,
      );
    }

    ctx.restore();
  },
};
