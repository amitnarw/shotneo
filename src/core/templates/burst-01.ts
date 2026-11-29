import type { TemplateMeta } from "../schema/template";
import { DEFAULT_TYPE_STYLE, DEFAULT_COLOUR_STYLE } from "../schema/style";
import { drawFitted } from "../render/text";
import { textFxFor } from "../render/text-fx";
import { resolveType, typeColour } from "../render/type";
import { deviceFrame, drawFlat } from "../render/frames";
import { roundRect } from "../render/canvas";
import { luminance, mix, withAlpha } from "../render/color";
import { drawCutout } from "../render/media/cutout";
import { drawStickerLayer } from "../render/media/stickers";
import { captionSink } from "./util";

/**
 * "Burst" — the GO Club archetype.
 *
 * A radial ray fan behind the product, bold evenly-weighted type at the top and
 * the user-typed proof badge from the shared pipeline. Rays are vector wedges,
 * never trademark art; no logo is invented.
 */

export const burst01: TemplateMeta = {
  id: "burst-01",
  name: "Burst",
  family: "bold",
  typography: "geometric",
  colour: "accent",
  background: "mesh",
  density: "hero",
  device: "tilt3d",
  profiles: ["ios", "play"],
  scene: {
    base: (spec) => mix("#0d0b14", spec.theme.accent, 0.16),
  },
  paletteAffinity(palette) {
    const saturated = palette.filter((c) => {
      const n = Number.parseInt(c.slice(1), 16);
      const r = (n >> 16) & 255;
      const g = (n >> 8) & 255;
      const b = n & 255;
      return Math.max(r, g, b) - Math.min(r, g, b) > 40;
    }).length;
    return 0.58 + Math.min(0.32, saturated * 0.08);
  },

  render(ctx, spec) {
    const { width, height, profile, theme } = spec;
    const s = width / 1320;
    const play = profile === "play";
    const pad = (play ? 52 : 88) * s;

    const style = spec.style ?? DEFAULT_TYPE_STYLE;
    const colour = spec.colour ?? DEFAULT_COLOUR_STYLE;
    const headType = resolveType(style, "heading");
    const bodyType = resolveType(style, "body");

    const ground = mix("#0d0b14", theme.accent, 0.16);
    const ink = luminance(ground) > 0.52 ? "#15121c" : "#ffffff";
    const headColor = colour.mode === "manual" ? typeColour(colour, theme, "heading") : ink;
    const bodyColor = colour.mode === "manual" ? typeColour(colour, theme, "body") : withAlpha(ink, 0.78);

    ctx.save();

    // Ground. A preset, backdrop or panorama is painted by the pipeline.
    if (!spec.background && !spec.backdrop && !spec.panorama) {
      const wash = ctx.createRadialGradient(
        width * 0.5,
        height * 0.46,
        0,
        width * 0.5,
        height * 0.46,
        width * 0.95,
      );
      wash.addColorStop(0, mix(theme.accent, ground, 0.42));
      wash.addColorStop(0.55, ground);
      wash.addColorStop(1, mix("#08070c", ground, 0.7));
      ctx.fillStyle = wash;
      ctx.fillRect(0, 0, width, height);
    }

    // Ray fan from behind the device. Alternating wedges, each a flat fill so
    // the whole field stays deterministic and cheap.
    const cx = width * 0.5;
    const cy = height * 0.46;
    const radius = Math.hypot(width, height) * 0.78;
    const rays = 22;
    const step = (Math.PI * 2) / rays;
    ctx.save();
    ctx.translate(cx, cy);
    for (let i = 0; i < rays; i++) {
      if (i % 2 === 0) continue;
      const a0 = i * step - Math.PI / 2;
      const a1 = a0 + step * 0.92;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a0) * radius, Math.sin(a0) * radius);
      ctx.lineTo(Math.cos(a1) * radius, Math.sin(a1) * radius);
      ctx.closePath();
      ctx.fillStyle = withAlpha(theme.accent, 0.16);
      ctx.fill();
    }
    // Two thin rings echo the ray origin without adding copy.
    ctx.strokeStyle = withAlpha(theme.accent, 0.32);
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.36, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = withAlpha("#ffffff", 0.10);
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.52, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // A spotlight disc behind the device gives the product a stage.
    const spot = ctx.createRadialGradient(cx, cy, 0, cx, cy, width * 0.46);
    spot.addColorStop(0, withAlpha("#ffffff", 0.18));
    spot.addColorStop(0.55, withAlpha(theme.accent, 0.12));
    spot.addColorStop(1, withAlpha(theme.accent, 0));
    ctx.fillStyle = spot;
    ctx.fillRect(0, 0, width, height);

    // A cutout placed "behind" was painted under the rays; repaint it above the
    // fan so the subject stays the product rather than a silhouette.
    if (spec.cutout && spec.cutout.settings.placement === "behind") {
      drawCutout(ctx, spec.cutout.image, width, height, spec.cutout.settings);
    }

    // Device, centred under the ray origin and cropped by the bottom edge.
    const deviceW = width * (play ? 0.44 : 0.41);
    const shellH = deviceW * (spec.frame.shell.h / spec.frame.shell.w);
    const shotAspect = spec.screenshot.height / Math.max(1, spec.screenshot.width);
    const plateH = play ? deviceW * shotAspect : shellH;
    const deviceX = (width - deviceW) / 2;
    const deviceY = height * 0.305;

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
        { shadow: true, glass: true, reflection: false, tilt: -0.018 },
      );
    }

    drawStickerLayer(ctx, spec);

    // Type at the top, centred and bold. The proof badge is drawn by the
    // pipeline in the lower-left, so the two never compete.
    const headBox = {
      x: pad,
      y: height * 0.055,
      w: width - pad * 2,
      h: height * 0.2,
    };
    const headlineText =
      style.uppercase === "headline" ? spec.headline.toUpperCase() : spec.headline;
    const headline = drawFitted(
      ctx,
      headlineText,
      {
        family: headType.fontFamily,
        weight: Math.max(700, headType.fontWeight),
        fontSize: 142 * s * style.scale,
        lineHeight: headType.lineHeight,
        letterSpacing: headType.letterSpacing,
        align: "center",
      },
      headBox,
      {
        min: 50 * s,
        max: 170 * s,
        maxLines: 3,
        color: headColor,
        fx: textFxFor(spec, null, headColor),
        fxScale: s,
        onMeasure: captionSink(spec, headBox.x, headBox.y),
      },
    );

    const bottom = headBox.y + headline.lines.length * headline.fontSize * headType.lineHeight;
    if (spec.subhead) {
      const subBox = {
        x: pad,
        y: bottom + 14 * s,
        w: width - pad * 2,
        h: height * 0.058,
      };
      drawFitted(
        ctx,
        spec.subhead,
        {
          family: bodyType.fontFamily,
          weight: bodyType.fontWeight,
          fontSize: 32 * s * style.scale,
          lineHeight: bodyType.lineHeight,
          letterSpacing: bodyType.letterSpacing,
          align: "center",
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

    // A tapered underline anchors the centred type.
    ctx.fillStyle = withAlpha(theme.accent, 0.9);
    roundRect(ctx, width / 2 - 54 * s, bottom + 8 * s, 108 * s, 6 * s, 3 * s);
    ctx.fill();

    ctx.restore();
  },
};
