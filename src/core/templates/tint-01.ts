import type { TemplateMeta } from "../schema/template";
import { DEFAULT_TYPE_STYLE, DEFAULT_COLOUR_STYLE } from "../schema/style";
import { drawFitted } from "../render/text";
import { textFxFor } from "../render/text-fx";
import { resolveType, typeColour } from "../render/type";
import { deviceFrame, drawFlat } from "../render/frames";
import { roundRect } from "../render/canvas";
import { luminance, mix, withAlpha } from "../render/color";
import { drawStickerLayer } from "../render/media/stickers";
import { drawIcon } from "../icons/lucide";
import { captionSink } from "./util";

/**
 * "Tint" — the Orbit / nutrition archetype.
 *
 * A strong tinted gradient, oversized type at the top, and a device that runs off
 * the bottom-right corner at an angle. Two floating pills give the lower left a
 * second focal point without adding copy: they are vector chips with an icon and
 * neutral bars, so nothing claims a metric the user did not type.
 */

function chip(
  ctx: Parameters<TemplateMeta["render"]>[0],
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  icon: string,
  iconColour: string,
  barColour: string,
): void {
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.18)";
  ctx.shadowBlur = h * 0.35;
  ctx.shadowOffsetY = h * 0.08;
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  ctx.restore();

  const inset = h * 0.22;
  drawIcon(ctx, icon, h * 0.52, iconColour, x + inset, y + h * 0.24);

  // Two neutral bars stand in for a label without inventing one.
  ctx.fillStyle = barColour;
  const barX = x + inset * 2 + h * 0.52;
  roundRect(ctx, barX, y + h * 0.34, w - (barX - x) - inset, h * 0.1, h * 0.05);
  ctx.fill();
  roundRect(ctx, barX, y + h * 0.56, (w - (barX - x) - inset) * 0.66, h * 0.1, h * 0.05);
  ctx.fill();
}

export const tint01: TemplateMeta = {
  id: "tint-01",
  name: "Tint",
  family: "bold",
  typography: "grotesk",
  colour: "full",
  background: "mesh",
  density: "hero",
  device: "tilt3d",
  profiles: ["ios", "play"],
  scene: {
    base: (spec) => mix(spec.theme.bg, spec.theme.accent, 0.42),
  },
  paletteAffinity(palette) {
    const saturated = palette.filter((c) => {
      const n = Number.parseInt(c.slice(1), 16);
      const r = (n >> 16) & 255;
      const g = (n >> 8) & 255;
      const b = n & 255;
      return Math.max(r, g, b) - Math.min(r, g, b) > 40;
    }).length;
    return 0.6 + Math.min(0.3, saturated * 0.075);
  },

  render(ctx, spec) {
    const { width, height, profile, theme } = spec;
    const s = width / 1320;
    const play = profile === "play";
    const pad = (play ? 52 : 84) * s;

    const style = spec.style ?? DEFAULT_TYPE_STYLE;
    const colour = spec.colour ?? DEFAULT_COLOUR_STYLE;
    const headType = resolveType(style, "heading");
    const bodyType = resolveType(style, "body");

    ctx.save();

    // The template owns its gradient only when nothing else has painted a
    // backdrop. A preset or photo keeps its pixels; a tint wash carries identity.
    if (!spec.background && !spec.backdrop) {
      const gradient = ctx.createLinearGradient(0, 0, width, height);
      gradient.addColorStop(0, mix(theme.bg, theme.accent, 0.82));
      gradient.addColorStop(0.48, mix(theme.bg, theme.accent, 0.42));
      gradient.addColorStop(1, theme.bg);
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);

      const glow = ctx.createRadialGradient(
        width * 0.16,
        height * 0.1,
        0,
        width * 0.16,
        height * 0.1,
        width * 0.7,
      );
      glow.addColorStop(0, withAlpha(theme.accent, 0.42));
      glow.addColorStop(1, withAlpha(theme.accent, 0));
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);
    } else if (spec.backdrop) {
      ctx.fillStyle = withAlpha(theme.accent, 0.34);
      ctx.fillRect(0, 0, width, height);
    }

    const ground = mix(theme.bg, theme.accent, 0.5);
    const ink = luminance(ground) > 0.52 ? "#15141a" : "#ffffff";
    const headColor = colour.mode === "manual" ? typeColour(colour, theme, "heading") : ink;
    const bodyColor = colour.mode === "manual" ? typeColour(colour, theme, "body") : withAlpha(ink, 0.78);

    // Device geometry first, so the stretched accent bars can point at it.
    const deviceW = (play ? 0.52 : 0.6) * width;
    const shellH = deviceW * (spec.frame.shell.h / spec.frame.shell.w);
    const shotAspect = spec.screenshot.height / Math.max(1, spec.screenshot.width);
    const plateW = play ? 0.52 * width : deviceW;
    const plateH = play ? plateW * shotAspect : shellH;
    const deviceX = width - plateW + width * (play ? 0.02 : 0.11);
    const deviceY = height - plateH + height * 0.055;

    // Floating chips, left of the device and clear of the headline block.
    const chipW = width * (play ? 0.44 : 0.36);
    const chipH = 108 * s;
    chip(
      ctx,
      pad,
      height * 0.49,
      chipW,
      chipH,
      "#ffffff",
      "check",
      theme.accent,
      mix(theme.accent, "#1b1a22", 0.55),
    );
    chip(
      ctx,
      pad + width * 0.08,
      height * 0.49 + chipH * 1.45,
      chipW * 0.78,
      chipH * 0.88,
      mix(theme.accent, "#1b1a22", 0.12),
      "star",
      "#ffffff",
      withAlpha("#ffffff", 0.55),
    );

    if (play) {
      drawFlat(
        ctx,
        spec.screenshot,
        { x: deviceX, y: deviceY, w: plateW, h: plateH, radius: 34 * s },
        { shadow: true },
      );
    } else {
      deviceFrame(
        ctx,
        spec.frame,
        spec.screenshot,
        { x: deviceX, y: deviceY, w: plateW },
        { shadow: true, glass: true, reflection: false, tilt: -0.085 },
      );
    }

    drawStickerLayer(ctx, spec);

    const headBox = {
      x: pad,
      y: height * 0.07,
      w: width * (play ? 0.88 : 0.86),
      h: height * 0.3,
    };
    const headlineText =
      style.uppercase === "headline" ? spec.headline.toUpperCase() : spec.headline;
    const headline = drawFitted(
      ctx,
      headlineText,
      {
        family: headType.fontFamily,
        weight: headType.fontWeight,
        fontSize: 150 * s * style.scale,
        lineHeight: headType.lineHeight,
        letterSpacing: headType.letterSpacing,
        align: "left",
      },
      headBox,
      {
        min: 58 * s,
        max: 200 * s,
        maxLines: 3,
        color: headColor,
        fx: textFxFor(spec),
        fxScale: s,
        onMeasure: captionSink(spec, headBox.x, headBox.y),
      },
    );

    const bottom = headBox.y + headline.lines.length * headline.fontSize * headType.lineHeight;
    if (spec.subhead) {
      const subBox = { x: pad, y: bottom + 20 * s, w: headBox.w * 0.72, h: height * 0.09 };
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
          max: 40 * s,
          maxLines: 2,
          color: bodyColor,
          onMeasure: captionSink(spec, subBox.x, subBox.y),
        },
      );
    }

    ctx.restore();
  },
};
