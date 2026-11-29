import type { TemplateMeta } from "../schema/template";
import { DEFAULT_TYPE_STYLE, DEFAULT_COLOUR_STYLE } from "../schema/style";
import { drawFitted } from "../render/text";
import { textFxFor } from "../render/text-fx";
import { resolveType, typeColour } from "../render/type";
import { deviceFrame } from "../render/frames";
import { roundRect } from "../render/canvas";
import { mix } from "../render/color";
import { FONT_SERIF } from "../render/fonts";
import { drawStickerLayer } from "../render/media/stickers";
import { captionSink, paperTone } from "./util";

/**
 * "Mono" — the Stoic archetype.
 *
 * Paper ground, serif display against sans body copy, one straight device and a
 * tiny rule. The restraint is the point: no gradient, no glow, no cluster. User
 * type treatments and stickers are still honoured, so the template can carry the
 * same features as the louder ones without changing its character.
 */

export const mono01: TemplateMeta = {
  id: "mono-01",
  name: "Mono",
  family: "editorial",
  typography: "serif",
  colour: "monochrome",
  background: "grain",
  density: "hero",
  device: "straight",
  profiles: ["ios", "play"],
  scene: {
    base: (spec) => paperTone(spec.theme.accent, 0.05),
  },
  paletteAffinity(palette) {
    const light = palette.filter((c) => {
      const n = Number.parseInt(c.slice(1), 16);
      const lum =
        (((n >> 16) & 255) * 0.2126 + ((n >> 8) & 255) * 0.7152 + (n & 255) * 0.0722) / 255;
      return lum > 0.6;
    }).length;
    return 0.64 + Math.min(0.24, light * 0.06);
  },

  render(ctx, spec) {
    const { width, height, profile, theme } = spec;
    const s = width / 1320;
    const play = profile === "play";
    const pad = (play ? 62 : 108) * s;

    const style = spec.style ?? DEFAULT_TYPE_STYLE;
    const colour = spec.colour ?? DEFAULT_COLOUR_STYLE;
    const bodyType = resolveType(style, "body");
    const ink = "#1b1a18";
    const muted = "#5b5750";
    const headColor = colour.mode === "manual" ? typeColour(colour, theme, "heading") : ink;
    const bodyColor = colour.mode === "manual" ? typeColour(colour, theme, "body") : muted;

    ctx.save();

    // A hairline at the top and a small square are the only decoration.
    ctx.fillStyle = mix(ink, theme.accent, 0.25);
    ctx.fillRect(pad, height * 0.075, width - pad * 2, Math.max(1.5, 2 * s));
    ctx.fillStyle = theme.accent;
    roundRect(ctx, pad, height * 0.105, 13 * s, 13 * s, 2.5 * s);
    ctx.fill();

    const ruleY = height * 0.125;
    ctx.fillStyle = mix(ink, theme.accent, 0.5);
    roundRect(ctx, pad, ruleY, 54 * s, 3 * s, 1.5 * s);
    ctx.fill();

    // Device geometry: a single straight frame, bottom-anchored and centred.
    const deviceW = (play ? 0.5 : 0.56) * width;
    const shellH = deviceW * (spec.frame.shell.h / spec.frame.shell.w);
    const shotAspect = spec.screenshot.height / Math.max(1, spec.screenshot.width);
    const plateW = play ? 0.5 * width : deviceW;
    const plateH = play ? plateW * shotAspect : shellH;
    const deviceX = (width - plateW) / 2;
    const deviceY = height - plateH + height * 0.03;

    if (play) {
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.14)";
      ctx.shadowBlur = plateW * 0.04;
      ctx.shadowOffsetY = plateW * 0.014;
      ctx.fillStyle = "#f3efe7";
      roundRect(ctx, deviceX, deviceY, plateW, plateH, 26 * s);
      ctx.fill();
      ctx.restore();
      ctx.save();
      roundRect(ctx, deviceX, deviceY, plateW, plateH, 26 * s);
      ctx.clip();
      ctx.drawImage(
        spec.screenshot as unknown as CanvasImageSource,
        deviceX,
        deviceY,
        plateW,
        plateH,
      );
      ctx.restore();
    } else {
      deviceFrame(
        ctx,
        spec.frame,
        spec.screenshot,
        { x: deviceX, y: deviceY, w: plateW },
        { shadow: true, glass: true, reflection: false, tilt: 0 },
      );
    }

    drawStickerLayer(ctx, spec);

    const headBox = {
      x: pad,
      y: height * 0.155,
      w: width - pad * 2,
      h: height * 0.24,
    };
    const headlineText =
      style.uppercase === "headline" ? spec.headline.toUpperCase() : spec.headline;
    const headline = drawFitted(
      ctx,
      headlineText,
      {
        family: FONT_SERIF,
        weight: 400,
        fontSize: 160 * s * style.scale,
        lineHeight: 1.02,
        letterSpacing: -0.012 * 160 * s,
        align: play ? "left" : "center",
      },
      headBox,
      {
        min: 52 * s,
        max: 190 * s,
        maxLines: 3,
        color: headColor,
        fx: textFxFor(spec),
        fxScale: s,
        onMeasure: captionSink(spec, headBox.x, headBox.y),
      },
    );

    const bottom = headBox.y + headline.lines.length * headline.fontSize * 1.02;
    if (spec.subhead) {
      const subBox = {
        x: pad,
        y: Math.min(bottom + 26 * s, height * 0.46),
        w: width - pad * 2,
        h: height * 0.08,
      };
      drawFitted(
        ctx,
        spec.subhead,
        {
          family: bodyType.fontFamily,
          weight: 600,
          fontSize: 32 * s * style.scale,
          lineHeight: bodyType.lineHeight,
          letterSpacing: 0.06 * 32 * s,
          align: play ? "left" : "center",
        },
        subBox,
        {
          min: 20 * s,
          max: 36 * s,
          maxLines: 2,
          color: bodyColor,
          onMeasure: captionSink(spec, subBox.x, subBox.y),
        },
      );
    }

    ctx.restore();
  },
};
