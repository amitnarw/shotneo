import type { TemplateMeta } from "../schema/template";
import { DEFAULT_TYPE_STYLE, DEFAULT_COLOUR_STYLE } from "../schema/style";
import { drawFitted } from "../render/text";
import { textFxFor } from "../render/text-fx";
import { drawWordmark } from "../render/wordmark";
import { badgeRect } from "../render/badges";
import { FONT_FRAUNCES_ITALIC } from "../render/fonts";
import { resolveType, typeColour } from "../render/type";
import { deviceFrame, drawFlat } from "../render/frames";
import { roundRect } from "../render/canvas";
import type { Drawable } from "../render/canvas";
import { mix, withAlpha } from "../render/color";
import { mulberry32 } from "../render/rng";
import { drawStickerLayer } from "../render/media/stickers";
import { captionSink, lastWord, panelSeed } from "./util";

/**
 * "Cutout" — type left, a transparent subject on the left edge, device right.
 *
 * The cutout itself is a P8 media layer, drawn by the pipeline behind the
 * device and anchored opposite it, so a subject can never be mistaken for a
 * sticker over the app UI. The template composes around that left edge: copy
 * owns the upper-left, the device owns the lower-right.
 *
 * Batch 4 premium rebuild: layered depth behind the device from offset,
 * tilted crop plates of the same capture (shadow/offset plates only — no
 * fake 3D, no second screenshot). The front device stays the hero and keeps
 * the app-in-use majority.
 *
 * A: mixed-voice headline, wordmark behind the halo, two offset plates.
 * B (below): chip headline, larger bleeding device, plates pushed further.
 *
 * Proof is a user-typed badge drawn by the pipeline; the template never
 * paints a wordless emblem that could read as an invented award.
 */

type Ctx = Parameters<TemplateMeta["render"]>[0];
type Spec = Parameters<TemplateMeta["render"]>[1];

function sourceCrop(
  shot: Drawable,
  aspect: number,
  centreFrac: number,
  heightFrac: number,
): { sx: number; sy: number; sw: number; sh: number } {
  let sh = shot.height * heightFrac;
  let sw = sh * aspect;
  if (sw > shot.width) {
    sw = shot.width;
    sh = sw / aspect;
  }
  const sx = (shot.width - sw) / 2;
  const sy = Math.max(0, Math.min(shot.height - sh, centreFrac * shot.height - sh / 2));
  return { sx, sy, sw, sh };
}

function drawCropPlate(
  ctx: Ctx,
  shot: Drawable,
  rect: { x: number; y: number; w: number; h: number; radius: number },
  crop: { sx: number; sy: number; sw: number; sh: number },
  scale: number,
): void {
  ctx.save();
  ctx.shadowColor = "rgba(10,8,18,0.3)";
  ctx.shadowBlur = 24 * scale;
  ctx.shadowOffsetY = 10 * scale;
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, rect.radius);
  ctx.fillStyle = "#000000";
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.save();
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, rect.radius);
  ctx.clip();
  ctx.drawImage(
    shot as unknown as CanvasImageSource,
    crop.sx,
    crop.sy,
    crop.sw,
    crop.sh,
    rect.x,
    rect.y,
    rect.w,
    rect.h,
  );
  ctx.restore();
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, rect.radius);
  ctx.strokeStyle = "rgba(255,255,255,0.12)";
  ctx.lineWidth = Math.max(1, 1.4 * scale);
  ctx.stroke();
  ctx.restore();
}

function renderCutout(ctx: Ctx, spec: Spec, alt: boolean): void {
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

  // Badge yield: a bottom-right badge owns the device's lower corner, so the
  // device and its plates shift left/up out of the badge rect.
  const badge = badgeRect(spec);
  const yieldBottomRight = badge !== null && spec.badge?.position === "bottom-right";
  const yieldShiftX = yieldBottomRight && badge ? badge.w * 0.42 + 16 * s : 0;
  const yieldShiftY = yieldBottomRight && badge ? badge.h * 0.7 : 0;

  const drift = mulberry32(panelSeed(spec, 403));
  const driftScale = Math.min(1, spec.panelIndex ?? 0);
  const jitter = (amt: number) => (drift() - 0.5) * 2 * amt * driftScale;

  ctx.save();

  // Device geometry. The copy column sits above the device, so the two do not
  // fight even when the headline is three lines long.
  const deviceW = (play ? 0.46 : alt ? 0.58 : 0.54) * width;
  const shellH = deviceW * (spec.frame.shell.h / spec.frame.shell.w);
  const shotAspect = spec.screenshot.height / Math.max(1, spec.screenshot.width);
  const plateW = play ? 0.46 * width : deviceW;
  const plateH = play ? plateW * shotAspect : shellH;
  const deviceX = width - plateW - pad * 0.35 - yieldShiftX + (alt ? width * 0.03 : 0);
  const deviceY =
    height - plateH + height * (play ? 0.02 : alt ? 0.055 : 0.03) - yieldShiftY;

  // Soft accent halo behind the device so the lower-right has depth.
  const haloCx = deviceX + plateW / 2;
  const haloCy = deviceY + plateH * 0.45;
  const haloR = Math.max(plateW, plateH) * 0.72;
  const halo = ctx.createRadialGradient(haloCx, haloCy, haloR * 0.1, haloCx, haloCy, haloR);
  halo.addColorStop(0, withAlpha(theme.accent, alt ? 0.36 : 0.3));
  halo.addColorStop(0.6, withAlpha(theme.accent, 0.12));
  halo.addColorStop(1, withAlpha(theme.accent, 0));
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, width, height);

  // Giant wordmark behind the device/halo (skipped on the media layout).
  if (spec.layout !== "media") {
    drawWordmark(ctx, spec, { alpha: alt ? 0.16 : 0.12, centerY: haloCy });
  }

  // Offset depth plates: two tilted crops of the same capture peeking out
  // from behind the device. Real pixels, aspect-matched, shadow only for
  // the lift — this is the layered-plate move, not a fake 3D rig.
  const plateAspect = plateW / Math.max(1, plateH * 0.62);
  const plates = [
    {
      dx: -(alt ? 0.16 : 0.12) * plateW + jitter(10 * s),
      dy: -(alt ? 0.07 : 0.05) * plateH + jitter(10 * s),
      rot: (alt ? -0.085 : -0.06) + jitter(0.015),
      centre: 0.22,
      scaleTo: 0.94,
    },
    {
      dx: (alt ? 0.13 : 0.09) * plateW + jitter(10 * s),
      dy: (alt ? 0.09 : 0.06) * plateH + jitter(10 * s),
      rot: (alt ? 0.07 : 0.05) + jitter(0.015),
      centre: 0.8,
      scaleTo: 0.9,
    },
  ];
  for (const plate of plates) {
    const pw = plateW * plate.scaleTo;
    const ph = plateH * 0.62 * plate.scaleTo;
    const px = deviceX + plate.dx;
    const py = deviceY + plate.dy;
    ctx.save();
    ctx.translate(px + pw / 2, py + ph / 2);
    ctx.rotate(plate.rot);
    ctx.translate(-(px + pw / 2), -(py + ph / 2));
    drawCropPlate(
      ctx,
      spec.screenshot,
      { x: px, y: py, w: pw, h: ph, radius: 30 * s },
      sourceCrop(spec.screenshot, plateAspect, plate.centre, 0.5),
      s,
    );
    ctx.restore();
  }

  const ruleY = height * 0.135;
  ctx.fillStyle = withAlpha(theme.accent, 0.95);
  roundRect(ctx, pad, ruleY, 64 * s, 6 * s, 3 * s);
  ctx.fill();

  drawStickerLayer(ctx, spec);

  const headBox = {
    x: pad,
    y: height * 0.148,
    w: width * (play ? 0.46 : alt ? 0.5 : 0.54),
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
      fontSize: (alt ? 148 : 140) * s * style.scale,
      lineHeight: headType.lineHeight,
      letterSpacing: headType.letterSpacing,
      align: "left",
    },
    headBox,
    {
      min: 54 * s,
      max: alt ? 162 * s : 154 * s,
      maxLines: 3,
      color: headColor,
      fx: textFxFor(
        spec,
        alt
          ? { emphasis: lastWord(headlineText), chip: true, chipRotate: -5 }
          : { emphasis: lastWord(headlineText), emphasisFamily: FONT_FRAUNCES_ITALIC },
        headColor,
      ),
      fxScale: s,
      onMeasure: captionSink(spec, headBox.x, headBox.y),
    },
  );

  const bottom = headBox.y + headline.lines.length * headline.fontSize * headType.lineHeight;
  if (spec.subhead) {
    const subTop = bottom + 22 * s;
    const subBox = { x: pad, y: subTop, w: headBox.w * 0.96, h: height * 0.085 };
    drawFitted(
      ctx,
      spec.subhead,
      {
        family: bodyType.fontFamily,
        weight: bodyType.fontWeight,
        fontSize: 56 * s * style.scale,
        lineHeight: bodyType.lineHeight,
        letterSpacing: bodyType.letterSpacing,
        align: "left",
      },
      subBox,
      {
        min: 42 * s,
        max: 58 * s,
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
      { shadow: true, glass: true, reflection: false, tilt: alt ? 0.055 : 0.036 },
    );
  }

  ctx.restore();
}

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
    renderCutout(ctx, spec, false);
  },
};
