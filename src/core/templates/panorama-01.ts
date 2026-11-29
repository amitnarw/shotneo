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
 * "Panorama" — built for seamless sets.
 *
 * The shared backdrop slice is painted by the pipeline before the template, so
 * the panel only adds scrims, a small device and per-panel type. With no
 * backdrop (or with seamless off) the template paints its own gradient horizon,
 * which keeps it usable as a normal single panel.
 */

export const panorama01: TemplateMeta = {
  id: "panorama-01",
  name: "Panorama",
  family: "editorial",
  typography: "grotesk",
  colour: "full",
  background: "mesh",
  density: "hero",
  device: "tilt3d",
  profiles: ["ios", "play"],
  scene: {
    base: (spec) => mix("#11131f", spec.theme.accent, 0.2),
  },
  paletteAffinity(palette) {
    const cool = palette.filter((c) => {
      const n = Number.parseInt(c.slice(1), 16);
      const r = (n >> 16) & 255;
      const b = n & 255;
      return b >= r;
    }).length;
    return 0.56 + Math.min(0.32, cool * 0.065);
  },

  render(ctx, spec) {
    const { width, height, profile, theme } = spec;
    const s = width / 1320;
    const play = profile === "play";
    const pad = (play ? 50 : 82) * s;
    const index = spec.panelIndex ?? 0;
    const count = Math.max(1, spec.panelCount ?? 1);

    const style = spec.style ?? DEFAULT_TYPE_STYLE;
    const colour = spec.colour ?? DEFAULT_COLOUR_STYLE;
    const headType = resolveType(style, "heading");
    const bodyType = resolveType(style, "body");

    const mediaGround = Boolean(spec.backdrop || spec.panorama);
    const headColor =
      colour.mode === "manual" ? typeColour(colour, theme, "heading") : mediaGround ? "#ffffff" : "#f7f3ea";
    const bodyColor =
      colour.mode === "manual"
        ? typeColour(colour, theme, "body")
        : mediaGround
          ? "rgba(255,255,255,0.82)"
          : "rgba(247,243,234,0.7)";

    ctx.save();

    if (!spec.background && !mediaGround) {
      const wash = ctx.createLinearGradient(0, 0, width * 0.35, height);
      wash.addColorStop(0, mix("#151a33", theme.accent, 0.24));
      wash.addColorStop(0.5, mix("#3a3454", theme.accent, 0.16));
      wash.addColorStop(0.74, "#b87963");
      wash.addColorStop(1, "#16141f");
      ctx.fillStyle = wash;
      ctx.fillRect(0, 0, width, height);

      // A horizon and two ridges: a designed fallback, not a fake photo.
      const sunX = width * (0.28 + (index % 2) * 0.42);
      const sunY = height * 0.55;
      const halo = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, width * 0.3);
      halo.addColorStop(0, "rgba(255,236,196,0.82)");
      halo.addColorStop(1, "rgba(255,220,170,0)");
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, width, height * 0.75);
      ctx.beginPath();
      ctx.arc(sunX, sunY, width * 0.045, 0, Math.PI * 2);
      ctx.fillStyle = "#fff4d6";
      ctx.fill();
      ctx.fillStyle = "rgba(14,13,20,0.86)";
      ctx.beginPath();
      ctx.moveTo(0, height * 0.78);
      ctx.lineTo(0, height * 0.7);
      ctx.lineTo(width * 0.24, height * 0.64);
      ctx.lineTo(width * 0.5, height * 0.72);
      ctx.lineTo(width * 0.78, height * 0.63);
      ctx.lineTo(width, height * 0.7);
      ctx.lineTo(width, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fill();
    }

    // Top and bottom scrims: white type at the top, the small device at the
    // bottom, both guaranteed legible over an unknown panorama frame.
    const top = ctx.createLinearGradient(0, 0, 0, height * 0.45);
    top.addColorStop(0, "rgba(8,7,12,0.64)");
    top.addColorStop(0.55, "rgba(8,7,12,0.2)");
    top.addColorStop(1, "rgba(8,7,12,0)");
    ctx.fillStyle = top;
    ctx.fillRect(0, 0, width, height * 0.45);

    const bottomScrim = ctx.createLinearGradient(0, height * 0.72, 0, height);
    bottomScrim.addColorStop(0, "rgba(8,7,12,0)");
    bottomScrim.addColorStop(1, "rgba(8,7,12,0.55)");
    ctx.fillStyle = bottomScrim;
    ctx.fillRect(0, height * 0.72, width, height * 0.28);

    // Panel dots: a set-position mark, not copy. They make a panorama sheet
    // read left-to-right without adding a caption to each panel.
    if (count > 1) {
      const dotY = height * 0.038;
      const gap = 30 * s;
      const start = width - pad - (count - 1) * gap;
      for (let i = 0; i < count; i++) {
        ctx.beginPath();
        ctx.arc(start + i * gap, dotY, 7 * s, 0, Math.PI * 2);
        ctx.fillStyle =
          i === Math.min(count - 1, Math.max(0, index))
            ? withAlpha(theme.accent, 1)
            : withAlpha("#ffffff", 0.45);
        ctx.fill();
      }
    }

    // Small device, lower-right, cropped by the bottom edge.
    const deviceW = width * (play ? 0.34 : 0.32);
    const shellH = deviceW * (spec.frame.shell.h / spec.frame.shell.w);
    const shotAspect = spec.screenshot.height / Math.max(1, spec.screenshot.width);
    const plateH = play ? deviceW * shotAspect : shellH;
    const deviceX = width * 0.56;
    const deviceY = height - plateH * 0.82;

    if (play) {
      drawFlat(
        ctx,
        spec.screenshot,
        { x: deviceX, y: deviceY, w: deviceW, h: plateH, radius: 32 * s },
        { shadow: true },
      );
    } else {
      deviceFrame(
        ctx,
        spec.frame,
        spec.screenshot,
        { x: deviceX, y: deviceY, w: deviceW },
        { shadow: true, glass: true, reflection: false, tilt: 0.05 },
      );
    }

    drawStickerLayer(ctx, spec);

    // Type at the top. The copy column stops short of the device.
    ctx.fillStyle = withAlpha(theme.accent, 0.95);
    roundRect(ctx, pad, height * 0.062, 78 * s, 6 * s, 3 * s);
    ctx.fill();

    const headBox = {
      x: pad,
      y: height * 0.078,
      w: width * (play ? 0.84 : 0.7),
      h: height * 0.21,
    };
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
      const subBox = { x: pad, y: bottom + 16 * s, w: width * 0.62, h: height * 0.065 };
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

    ctx.restore();
  },
};
