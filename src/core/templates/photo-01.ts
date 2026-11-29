import type { TemplateMeta } from "../schema/template";
import { DEFAULT_TYPE_STYLE, DEFAULT_COLOUR_STYLE } from "../schema/style";
import { drawFitted } from "../render/text";
import { textFxFor } from "../render/text-fx";
import { resolveType, typeColour } from "../render/type";
import { deviceFrame, drawFlat } from "../render/frames";
import { roundRect } from "../render/canvas";
import { withAlpha } from "../render/color";
import { drawStickerLayer } from "../render/media/stickers";
import { captionSink } from "./util";

/**
 * "Full bleed" — the photo-first archetype.
 *
 * The composition assumes a full-canvas backdrop photo is already on the canvas
 * (the P8 media layer paints it over the scene background). Type sits bottom-left
 * over a strong scrim; the device is cropped at the bottom-right and tilted. With
 * no media the scene background — a preset or this template's own mesh — fills
 * the same role, so the template never looks broken before a photo is uploaded.
 */

/** A bottom-heavy scrim that guarantees white type on any photo. */
function drawTypeScrim(
  ctx: Parameters<TemplateMeta["render"]>[0],
  width: number,
  height: number,
): void {
  const gradient = ctx.createLinearGradient(0, height * 0.52, 0, height);
  gradient.addColorStop(0, "rgba(0,0,0,0)");
  gradient.addColorStop(0.45, "rgba(0,0,0,0.42)");
  gradient.addColorStop(1, "rgba(0,0,0,0.80)");
  ctx.save();
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = gradient;
  ctx.fillRect(0, height * 0.44, width, height * 0.56);
  ctx.restore();
}

export const photo01: TemplateMeta = {
  id: "photo-01",
  name: "Full bleed",
  family: "editorial",
  typography: "grotesk",
  colour: "full",
  background: "mesh",
  density: "hero",
  device: "tilt3d",
  profiles: ["ios", "play"],
  scene: {
    // The no-media fallback: a dark tinted field, so white type still works.
    base: () => "#0c0d12",
    legacy: "mesh",
  },
  paletteAffinity(palette) {
    const dark = palette.filter((c) => {
      const n = Number.parseInt(c.slice(1), 16);
      const lum = (((n >> 16) & 255) * 0.2126 + ((n >> 8) & 255) * 0.7152 + (n & 255) * 0.0722) / 255;
      return lum < 0.45;
    }).length;
    return 0.58 + Math.min(0.32, dark * 0.07);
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
    const headColor =
      colour.mode === "manual" ? typeColour(colour, theme, "heading") : "#ffffff";
    const bodyColor =
      colour.mode === "manual" ? typeColour(colour, theme, "body") : "rgba(255,255,255,0.82)";

    ctx.save();
    drawTypeScrim(ctx, width, height);

    // Device geometry first: the copy column is sized to stop just short of it.
    const deviceW = (play ? 0.52 : 0.47) * width;
    const shellH = deviceW * (spec.frame.shell.h / spec.frame.shell.w);
    const shotAspect = spec.screenshot.height / Math.max(1, spec.screenshot.width);
    const plateW = play ? 0.5 * width : deviceW;
    const plateH = play ? plateW * shotAspect : shellH;
    const deviceX = width - plateW - pad * 0.25;
    const deviceY = height - plateH + height * (play ? 0.03 : 0.055);
    const copyWidth = Math.max(
      width * 0.3,
      Math.min(width * (play ? 0.4 : 0.44), deviceX - pad - 8 * s),
    );

    // P9 stack: device, then stickers, then type. Type never overlaps the
    // device, so the reorder is pixel-neutral when no sticker is set.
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
        { shadow: true, glass: true, reflection: false, tilt: -0.052 },
      );
    }

    drawStickerLayer(ctx, spec);

    // A short accent rule, kept above the headline so it reads as a masthead.
    const ruleY = height * 0.6;
    ctx.fillStyle = withAlpha(theme.accent, 0.95);
    roundRect(ctx, pad, ruleY, 72 * s, 6 * s, 3 * s);
    ctx.fill();

    const headBox = {
      x: pad,
      y: height * 0.635,
      w: copyWidth,
      h: height * 0.2,
    };
    const headlineText =
      style.uppercase === "headline" ? spec.headline.toUpperCase() : spec.headline;
    const headline = drawFitted(
      ctx,
      headlineText,
      {
        family: headType.fontFamily,
        weight: headType.fontWeight,
        fontSize: 132 * s * style.scale,
        lineHeight: headType.lineHeight,
        letterSpacing: headType.letterSpacing,
        align: "left",
      },
      headBox,
      {
        min: 48 * s,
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
      const subTop = bottom + 22 * s;
      const subBox = { x: pad, y: subTop, w: copyWidth * 0.94, h: height * 0.085 };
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

    ctx.restore();
  },
};
