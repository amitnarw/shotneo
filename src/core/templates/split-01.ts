import type { TemplateMeta } from "../schema/template";
import { DEFAULT_TYPE_STYLE, DEFAULT_COLOUR_STYLE } from "../schema/style";
import { drawFitted } from "../render/text";
import { textFxFor } from "../render/text-fx";
import { resolveType, typeColour } from "../render/type";
import { deviceFrame, drawFlat } from "../render/frames";
import { roundRect } from "../render/canvas";
import { luminance, mix, withAlpha } from "../render/color";
import { drawStickerLayer } from "../render/media/stickers";
import { captionSink } from "./util";

/**
 * "Split" — a photo (or gradient) upper half, a type slab below, and a device
 * bridging the seam.
 *
 * A P8 backdrop already fills the canvas, so the template paints only the copy
 * slab over its lower half. With no photo, the upper half becomes a generated
 * dusk gradient with a horizon and sun, which keeps the split legible offline.
 */

export const split01: TemplateMeta = {
  id: "split-01",
  name: "Split",
  family: "editorial",
  typography: "grotesk",
  colour: "full",
  background: "mesh",
  density: "hero",
  device: "tilt3d",
  profiles: ["ios", "play"],
  scene: {
    base: (spec) => mix("#12111a", spec.theme.accent, 0.16),
  },
  paletteAffinity(palette) {
    const cool = palette.filter((c) => {
      const n = Number.parseInt(c.slice(1), 16);
      const r = (n >> 16) & 255;
      const b = n & 255;
      return b > r * 1.05;
    }).length;
    return 0.56 + Math.min(0.32, cool * 0.07);
  },

  render(ctx, spec) {
    const { width, height, profile, theme } = spec;
    const s = width / 1320;
    const play = profile === "play";
    const pad = (play ? 50 : 84) * s;

    const style = spec.style ?? DEFAULT_TYPE_STYLE;
    const colour = spec.colour ?? DEFAULT_COLOUR_STYLE;
    const headType = resolveType(style, "heading");
    const bodyType = resolveType(style, "body");

    const seam = height * 0.5;
    const slabTop = seam - height * 0.012;
    const slab = mix("#15131d", theme.accent, 0.2);
    const ink = luminance(slab) > 0.52 ? "#17151d" : "#ffffff";
    const headColor = colour.mode === "manual" ? typeColour(colour, theme, "heading") : ink;
    const bodyColor = colour.mode === "manual" ? typeColour(colour, theme, "body") : withAlpha(ink, 0.74);

    ctx.save();

    // The media half. A backdrop, panorama slice or catalogue preset is
    // already on canvas; only the generated half needs painting here.
    // (Batch 0 fix: the catalogue-preset case was missing, so the sky used
    // to paint over a user-chosen preset's top half.)
    if (!spec.backdrop && !spec.panorama && !spec.background) {
      const sky = ctx.createLinearGradient(0, 0, width * 0.4, seam);
      sky.addColorStop(0, mix("#1a1c3a", theme.accent, 0.30));
      sky.addColorStop(0.46, mix("#6a5a78", theme.accent, 0.2));
      sky.addColorStop(0.72, "#e7a273");
      sky.addColorStop(1, "#2c2438");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, seam + 1);

      const sunX = width * 0.64;
      const sunY = seam * 0.63;
      const halo = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, width * 0.42);
      halo.addColorStop(0, "rgba(255,236,190,0.9)");
      halo.addColorStop(0.24, "rgba(255,205,140,0.4)");
      halo.addColorStop(1, "rgba(255,205,140,0)");
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, width, seam);
      ctx.beginPath();
      ctx.arc(sunX, sunY, width * 0.06, 0, Math.PI * 2);
      ctx.fillStyle = "#fff4d6";
      ctx.fill();

      // Two ridges give the generated half depth without pretending to be a
      // specific place.
      for (const [y, colour, alpha] of [
        [seam * 0.82, "#3a3048", 1],
        [seam * 0.92, "#191621", 1],
      ] as const) {
        ctx.fillStyle = withAlpha(colour, alpha);
        ctx.beginPath();
        ctx.moveTo(0, seam);
        ctx.lineTo(0, y);
        ctx.lineTo(width * 0.18, y - height * 0.035);
        ctx.lineTo(width * 0.4, y + height * 0.012);
        ctx.lineTo(width * 0.58, y - height * 0.052);
        ctx.lineTo(width * 0.8, y + height * 0.006);
        ctx.lineTo(width, y - height * 0.04);
        ctx.lineTo(width, seam);
        ctx.closePath();
        ctx.fill();
      }
    }

    // The type slab. Rounded top corners let the photo peek through, so the
    // split reads as paper laid over an image rather than two rectangles.
    const slabGradient = ctx.createLinearGradient(0, slabTop, 0, height);
    slabGradient.addColorStop(0, mix(slab, theme.accent, 0.1));
    slabGradient.addColorStop(1, mix("#0c0b11", slab, 0.55));
    ctx.fillStyle = slabGradient;
    roundRect(ctx, -30 * s, slabTop, width + 60 * s, height - slabTop + 40 * s, 46 * s);
    ctx.fill();

    // Seam light: a hairline plus a short accent cap.
    ctx.fillStyle = withAlpha(theme.accent, 0.5);
    ctx.fillRect(0, slabTop, width, 2 * s);
    ctx.fillStyle = withAlpha(theme.accent, 0.95);
    roundRect(ctx, pad, slabTop + 26 * s, 96 * s, 7 * s, 3.5 * s);
    ctx.fill();

    // Device bridges the seam on the right, leaving the copy column clear.
    const deviceW = width * (play ? 0.4 : 0.39);
    const shellH = deviceW * (spec.frame.shell.h / spec.frame.shell.w);
    const shotAspect = spec.screenshot.height / Math.max(1, spec.screenshot.width);
    const plateH = play ? deviceW * shotAspect : shellH;
    const deviceX = width * (play ? 0.56 : 0.575);
    const deviceY = seam - plateH * 0.4;

    if (play) {
      drawFlat(
        ctx,
        spec.screenshot,
        { x: deviceX, y: deviceY, w: deviceW, h: plateH, radius: 34 * s },
        { shadow: true },
      );
    } else {
      deviceFrame(
        ctx,
        spec.frame,
        spec.screenshot,
        { x: deviceX, y: deviceY, w: deviceW },
        { shadow: true, glass: true, reflection: false, tilt: -0.045 },
      );
    }

    drawStickerLayer(ctx, spec);

    // Type in the slab, bottom-left.
    const headBox = {
      x: pad,
      y: height * 0.555,
      w: width * (play ? 0.44 : 0.46),
      h: height * 0.24,
    };
    const headlineText =
      style.uppercase === "headline" ? spec.headline.toUpperCase() : spec.headline;
    const headline = drawFitted(
      ctx,
      headlineText,
      {
        family: headType.fontFamily,
        weight: headType.fontWeight,
        fontSize: 118 * s * style.scale,
        lineHeight: headType.lineHeight,
        letterSpacing: headType.letterSpacing,
        align: "left",
      },
      headBox,
      {
        min: 44 * s,
        max: 144 * s,
        maxLines: 3,
        color: headColor,
        fx: textFxFor(spec, null, headColor),
        fxScale: s,
        onMeasure: captionSink(spec, headBox.x, headBox.y),
      },
    );

    const bottom = headBox.y + headline.lines.length * headline.fontSize * headType.lineHeight;
    if (spec.subhead) {
      const subBox = { x: pad, y: bottom + 20 * s, w: headBox.w * 0.98, h: height * 0.075 };
      drawFitted(
        ctx,
        spec.subhead,
        {
          family: bodyType.fontFamily,
          weight: bodyType.fontWeight,
          fontSize: 33 * s * style.scale,
          lineHeight: bodyType.lineHeight,
          letterSpacing: bodyType.letterSpacing,
          align: "left",
        },
        subBox,
        {
          min: 21 * s,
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
