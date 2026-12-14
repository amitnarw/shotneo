import type { TemplateMeta } from "../schema/template";
import { DEFAULT_TYPE_STYLE, DEFAULT_COLOUR_STYLE } from "../schema/style";
import { drawFitted } from "../render/text";
import { textFxFor } from "../render/text-fx";
import { resolveType, typeColour } from "../render/type";
import { deviceFrame, drawFlat } from "../render/frames";
import { roundRect } from "../render/canvas";
import { FONT_FRAUNCES_ITALIC } from "../render/fonts";
import { withAlpha } from "../render/color";
import { mulberry32 } from "../render/rng";
import { drawStickerLayer } from "../render/media/stickers";
import { captionSink, lastWord, panelSeed } from "./util";

/**
 * "Full bleed" — the photo-first archetype. Screenshot is the hero; no stock
 * imagery is ever added by the template itself.
 *
 * The composition assumes a full-canvas backdrop photo is already on the
 * canvas (the P8 media layer paints it over the scene background); with no
 * media the scene background — a preset or this template's own mesh — fills
 * the same role, so the template never looks broken before a photo is
 * uploaded. The scrim exists only in the type zone, and only as strong as
 * white type needs.
 *
 * A keeps type bottom-left over the bottom scrim with a mixed-voice last
 * word; B flips type to the top over a top scrim, chips the last word, and
 * grows the device. No giant wordmark here: this is the media composition,
 * and a wordmark layer would sit on the photo and behind the very type the
 * scrim is protecting. The screenshot itself is the environment.
 */

/** A scrim confined to the type zone: bottom for A, top for B. */
function drawTypeScrim(
  ctx: Parameters<TemplateMeta["render"]>[0],
  width: number,
  height: number,
  top: boolean,
): void {
  const gradient = top
    ? ctx.createLinearGradient(0, 0, 0, height * 0.5)
    : ctx.createLinearGradient(0, height * 0.5, 0, height);
  if (top) {
    gradient.addColorStop(0, "rgba(0,0,0,0.84)");
    gradient.addColorStop(0.55, "rgba(0,0,0,0.46)");
    gradient.addColorStop(1, "rgba(0,0,0,0)");
    ctx.save();
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height * 0.5);
    ctx.restore();
  } else {
    gradient.addColorStop(0, "rgba(0,0,0,0)");
    gradient.addColorStop(0.45, "rgba(0,0,0,0.46)");
    gradient.addColorStop(1, "rgba(0,0,0,0.86)");
    ctx.save();
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = gradient;
    ctx.fillRect(0, height * 0.44, width, height * 0.56);
    ctx.restore();
  }
}

function renderPhoto(ctx: Parameters<TemplateMeta["render"]>[0], spec: Parameters<TemplateMeta["render"]>[1], variant: "a" | "b") {
  const { width, height, profile, theme } = spec;
  const s = width / 1320;
  const play = profile === "play";
  const pad = (play ? 48 : 88) * s;
  const topType = variant === "b";

  const style = spec.style ?? DEFAULT_TYPE_STYLE;
  const colour = spec.colour ?? DEFAULT_COLOUR_STYLE;
  const headType = resolveType(style, "heading");
  const bodyType = resolveType(style, "body");
  const headColor =
    colour.mode === "manual" ? typeColour(colour, theme, "heading") : "#ffffff";
  const bodyColor =
    colour.mode === "manual" ? typeColour(colour, theme, "body") : "rgba(255,255,255,0.88)";

  ctx.save();
  drawTypeScrim(ctx, width, height, topType);

  // Device geometry first: the copy column is sized to stop just short of it.
  // The device is the hero — large, tilted, cropped by the bottom edge; the
  // screenshot UI stays the largest readable screen on the panel.
  const deviceW = width * (topType ? (play ? 0.56 : 0.58) : play ? 0.5 : 0.5);
  const shellH = deviceW * (spec.frame.shell.h / spec.frame.shell.w);
  const shotAspect = spec.screenshot.height / Math.max(1, spec.screenshot.width);
  const plateW = play ? deviceW * 0.96 : deviceW;
  const plateH = play ? plateW * shotAspect : shellH;
  const deviceX = width - plateW - pad * 0.25;
  const deviceY = height - plateH + height * (play ? 0.03 : topType ? 0.075 : 0.06);
  const copyWidth = Math.max(
    width * 0.3,
    Math.min(width * (play ? 0.42 : 0.46), deviceX - pad - 8 * s),
  );

  // Tilt drifts a touch per panel (seeded; panel 0 keeps the canonical -3°).
  const drift = mulberry32(panelSeed(spec, 53));
  const driftScale = Math.min(1, spec.panelIndex ?? 0);
  const tilt = (topType ? -0.07 : -0.052) + (drift() - 0.5) * 0.03 * driftScale;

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
      { shadow: true, glass: true, reflection: false, tilt },
    );
  }

  drawStickerLayer(ctx, spec);

  // A short accent rule above the headline, kept clear of the device.
  const ruleY = height * (topType ? 0.055 : 0.6);
  ctx.fillStyle = withAlpha(theme.accent, 0.95);
  roundRect(ctx, pad, ruleY, 72 * s, 6 * s, 3 * s);
  ctx.fill();

  const headBox = {
    x: pad,
    y: height * (topType ? 0.085 : 0.635),
    w: copyWidth,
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
      // A's column is narrower (the device shares the bottom band), so it
      // caps lower; B's top column can run full display size.
      fontSize: (topType ? 150 : 124) * s * style.scale,
      lineHeight: headType.lineHeight,
      letterSpacing: headType.letterSpacing,
      align: "left",
    },
    headBox,
    {
      min: 64 * s,
      max: (topType ? 172 : 140) * s,
      maxLines: 3,
      color: headColor,
      // A: serif-italic last word in white (safe on the scrim). B: chip.
      fx: textFxFor(
        spec,
        topType
          ? { emphasis: lastWord(headlineText), chip: true, chipRotate: -4 }
          : {
              emphasis: lastWord(headlineText),
              emphasisFamily: FONT_FRAUNCES_ITALIC,
              emphasisColour: headColor,
            },
        headColor,
      ),
      fxScale: s,
      onMeasure: captionSink(spec, headBox.x, headBox.y),
    },
  );

  const bottom = headBox.y + headline.lines.length * headline.fontSize * headType.lineHeight;
  if (spec.subhead) {
    const subTop = bottom + 22 * s;
    const subBox = { x: pad, y: subTop, w: copyWidth * 0.96, h: height * 0.13 };
    drawFitted(
      ctx,
      spec.subhead,
      {
        family: bodyType.fontFamily,
        weight: bodyType.fontWeight,
        fontSize: 54 * s * style.scale,
        lineHeight: bodyType.lineHeight,
        letterSpacing: bodyType.letterSpacing,
        align: "left",
      },
      subBox,
      {
        min: 40 * s,
        max: 56 * s,
        maxLines: 3,
        color: bodyColor,
        onMeasure: captionSink(spec, subBox.x, subBox.y),
      },
    );
  }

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
    renderPhoto(ctx, spec, "a");
  },
};
