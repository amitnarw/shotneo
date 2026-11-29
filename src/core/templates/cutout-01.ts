import type { TemplateMeta } from "../schema/template";
import { DEFAULT_TYPE_STYLE, DEFAULT_COLOUR_STYLE } from "../schema/style";
import { drawFitted } from "../render/text";
import { textFxFor } from "../render/text-fx";
import { resolveType, typeColour } from "../render/type";
import { deviceFrame, drawFlat } from "../render/frames";
import { roundRect } from "../render/canvas";
import { mix, withAlpha } from "../render/color";
import { drawStickerLayer } from "../render/media/stickers";
import { captionSink } from "./util";

/**
 * "Cutout" — type left, a transparent subject on the left edge, device right.
 *
 * The cutout itself is a P8 media layer. P9 changed its defaults: it sits
 * `behind` the device and is anchored to the edge opposite the device, so a
 * subject can never be mistaken for a misplaced sticker over the app UI. The
 * user can still opt into a front placement in the Media panel.
 *
 * Proof is now a user-typed badge drawn by the pipeline; the template no longer
 * paints a wordless laurel that could read as an invented award.
 */

export const cutout01: TemplateMeta = {
  id: "cutout-01",
  name: "Cutout",
  family: "playful",
  typography: "geometric",
  colour: "accent",
  background: "solid",
  density: "hero",
  device: "tilt3d",
  profiles: ["ios", "play"],
  scene: {
    // A tinted ground: the cutout and device supply the contrast.
    base: (spec) => mix(spec.theme.bg, spec.theme.accent, 0.2),
  },
  paletteAffinity(palette) {
    const saturated = palette.filter((c) => {
      const n = Number.parseInt(c.slice(1), 16);
      const r = (n >> 16) & 255;
      const g = (n >> 8) & 255;
      const b = n & 255;
      return Math.max(r, g, b) - Math.min(r, g, b) > 40;
    }).length;
    return 0.52 + Math.min(0.34, saturated * 0.08);
  },

  render(ctx, spec) {
    const { width, height, profile, theme } = spec;
    const s = width / 1320;
    const play = profile === "play";
    const pad = (play ? 48 : 88) * s;

    const style = spec.style ?? DEFAULT_TYPE_STYLE;
    const colour = spec.colour ?? DEFAULT_COLOUR_STYLE;
    const headType = resolveType(style, "heading");
    const bodyType = resolveType(style, "body");
    const headColor = typeColour(colour, theme, "heading");
    const bodyColor = typeColour(colour, theme, "body");

    ctx.save();

    // Device geometry. The copy column sits above the device, so the two do not
    // fight even when the headline is three lines long.
    const deviceW = (play ? 0.46 : 0.52) * width;
    const shellH = deviceW * (spec.frame.shell.h / spec.frame.shell.w);
    const shotAspect = spec.screenshot.height / Math.max(1, spec.screenshot.width);
    const plateW = play ? 0.46 * width : deviceW;
    const plateH = play ? plateW * shotAspect : shellH;
    const deviceX = width - plateW - pad * 0.35;
    const deviceY = height - plateH + height * (play ? 0.02 : 0.015);

    // Soft accent halo behind the device so the lower-right has depth.
    const haloCx = deviceX + plateW / 2;
    const haloCy = deviceY + plateH * 0.45;
    const haloR = Math.max(plateW, plateH) * 0.72;
    const halo = ctx.createRadialGradient(haloCx, haloCy, haloR * 0.1, haloCx, haloCy, haloR);
    halo.addColorStop(0, withAlpha(theme.accent, 0.3));
    halo.addColorStop(0.6, withAlpha(theme.accent, 0.12));
    halo.addColorStop(1, withAlpha(theme.accent, 0));
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, width, height);

    // P9: proof is user-typed and drawn after the type by the pipeline. The
    // template no longer paints a wordless emblem here.

    const ruleY = height * 0.148;
    ctx.fillStyle = withAlpha(theme.accent, 0.95);
    roundRect(ctx, pad, ruleY, 64 * s, 6 * s, 3 * s);
    ctx.fill();

    drawStickerLayer(ctx, spec);

    const headBox = {
      x: pad,
      y: height * 0.16,
      w: width * (play ? 0.46 : 0.54),
      h: height * 0.22,
    };
    const headlineText =
      style.uppercase === "headline" ? spec.headline.toUpperCase() : spec.headline;
    const headline = drawFitted(
      ctx,
      headlineText,
      {
        family: headType.fontFamily,
        weight: headType.fontWeight,
        fontSize: 116 * s * style.scale,
        lineHeight: headType.lineHeight,
        letterSpacing: headType.letterSpacing,
        align: "left",
      },
      headBox,
      {
        min: 46 * s,
        max: 140 * s,
        maxLines: 3,
        color: headColor,
        fx: textFxFor(spec, null, headColor),
        fxScale: s,
        onMeasure: captionSink(spec, headBox.x, headBox.y),
      },
    );

    const bottom = headBox.y + headline.lines.length * headline.fontSize * headType.lineHeight;
    if (spec.subhead) {
      const subTop = bottom + 22 * s;
      const subBox = { x: pad, y: subTop, w: headBox.w * 0.92, h: height * 0.085 };
      drawFitted(
        ctx,
        spec.subhead,
        {
          family: bodyType.fontFamily,
          weight: bodyType.fontWeight,
          fontSize: 34 * s * style.scale,
          lineHeight: bodyType.lineHeight,
          letterSpacing: bodyType.letterSpacing,
          align: "left",
        },
        subBox,
        {
          min: 22 * s,
          max: 38 * s,
          maxLines: 2,
          color: bodyColor,
          onMeasure: captionSink(spec, subBox.x, subBox.y),
        },
      );
    }

    if (play) {
      drawFlat(
        ctx,
        spec.screenshot,
        { x: deviceX, y: deviceY, w: plateW, h: plateH, radius: 30 * s },
        { shadow: true },
      );
    } else {
      deviceFrame(
        ctx,
        spec.frame,
        spec.screenshot,
        { x: deviceX, y: deviceY, w: plateW },
        { shadow: true, glass: true, reflection: false, tilt: 0.036 },
      );
    }

    ctx.restore();
  },
};
