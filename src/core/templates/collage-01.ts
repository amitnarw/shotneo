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
import { ensureContrast, luminance, mix, withAlpha } from "../render/color";
import { mulberry32 } from "../render/rng";
import { drawStickerLayer } from "../render/media/stickers";
import { captionSink, lastWord, panelSeed } from "./util";

/**
 * "Collage" — the travel / photo-sharing archetype.
 *
 * Two tilted devices, a floating UI plate and a scatter of polaroid cards.
 * Batch 4 premium rebuild, provenance lock: every card and polaroid is a
 * drawImage crop of spec.screenshot — nothing is redrawn, no backdrop photo
 * is reused as a fake polaroid, and no gradient "photo" is invented when no
 * backdrop exists. The tilted devices stagger so only shell edges overlap:
 * every screen's key UI stays visible, which keeps the set inside Apple's
 * "app in use" rule.
 *
 * A: mixed-voice headline, ink wordmark on the paper ground, tape strips.
 * B (below): bigger bleed, chip headline, zoomed polaroid crops.
 */

const INK = "#1b1720";

interface CardRect {
  x: number;
  y: number;
  w: number;
}

type Ctx = Parameters<TemplateMeta["render"]>[0];
type Spec = Parameters<TemplateMeta["render"]>[1];

/** Source rect of the right aspect for a crop centred at `centreFrac` of the shot. */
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

/** A rounded plate showing one crop of the same capture. Never redrawn pixels. */
function drawCropPlate(
  ctx: Ctx,
  shot: Drawable,
  rect: { x: number; y: number; w: number; h: number; radius: number },
  crop: { sx: number; sy: number; sw: number; sh: number },
  scale: number,
): void {
  ctx.save();
  ctx.shadowColor = "rgba(20,16,30,0.28)";
  ctx.shadowBlur = 26 * scale;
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
  ctx.strokeStyle = "rgba(27,23,32,0.14)";
  ctx.lineWidth = Math.max(1, 1.4 * scale);
  ctx.stroke();
  ctx.restore();
}

/**
 * Wordmark in a chosen ink. drawWordmark prints in theme.fg (light on a dark
 * theme), which would vanish on this template's light paper ground, so the
 * theme pole is swapped for the call's duration and restored after. The spec
 * object the pipeline sees afterwards is unchanged.
 */
function drawWordmarkInk(ctx: Ctx, spec: Spec, ink: string, alpha: number, centerY: number): void {
  if (spec.layout === "media" || ink === spec.theme.fg) {
    if (spec.layout !== "media") drawWordmark(ctx, spec, { alpha, centerY });
    return;
  }
  const previous = spec.theme;
  spec.theme = { ...previous, fg: ink };
  try {
    drawWordmark(ctx, spec, { alpha, centerY });
  } finally {
    spec.theme = previous;
  }
}

function drawTiltedDevice(
  ctx: Ctx,
  spec: Spec,
  rect: CardRect,
  tilt: number,
  play: boolean,
): void {
  const s = spec.width / 1320;
  if (play) {
    const h = rect.w * (spec.screenshot.height / Math.max(1, spec.screenshot.width));
    const cx = rect.x + rect.w / 2;
    const cy = rect.y + h / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(tilt);
    ctx.translate(-cx, -cy);
    drawFlat(
      ctx,
      spec.screenshot,
      { x: rect.x, y: rect.y, w: rect.w, h, radius: 34 * s },
      { shadow: true },
    );
    ctx.restore();
    return;
  }
  deviceFrame(
    ctx,
    spec.frame,
    spec.screenshot,
    { x: rect.x, y: rect.y, w: rect.w },
    { shadow: true, glass: true, reflection: false, tilt },
  );
}

/**
 * Polaroid-style card whose picture is a crop of the user's own screenshot.
 * Paper frame + tape strip keep the collage character with zero invented
 * imagery: the "photo" is always the app itself.
 */
function drawPolaroid(
  ctx: Ctx,
  spec: Spec,
  rect: { x: number; y: number; w: number; h: number },
  tilt: number,
  centreFrac: number,
  accent: string,
  scale: number,
): void {
  const { x, y, w, h } = rect;
  const pad = 13 * scale;
  const cx = x + w / 2;
  const cy = y + h / 2;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tilt);
  ctx.translate(-cx, -cy);

  // Paper frame with a soft lift.
  ctx.shadowColor = "rgba(20,16,30,0.28)";
  ctx.shadowBlur = 28 * scale;
  ctx.shadowOffsetY = 11 * scale;
  roundRect(ctx, x, y, w, h, 10 * scale);
  ctx.fillStyle = "#fdfaf3";
  ctx.fill();
  ctx.shadowColor = "transparent";

  // Image window: a same-capture crop, aspect-matched so nothing stretches.
  const ix = x + pad;
  const iy = y + pad;
  const iw = w - pad * 2;
  const ih = h - pad * 2 - h * 0.17;
  const crop = sourceCrop(spec.screenshot, iw / Math.max(1, ih), centreFrac, 0.4);
  ctx.save();
  roundRect(ctx, ix, iy, iw, ih, 6 * scale);
  ctx.clip();
  ctx.drawImage(
    spec.screenshot as unknown as CanvasImageSource,
    crop.sx,
    crop.sy,
    crop.sw,
    crop.sh,
    ix,
    iy,
    iw,
    ih,
  );
  ctx.restore();

  // A quiet caption rule instead of invented names.
  ctx.fillStyle = withAlpha(INK, 0.2);
  roundRect(ctx, x + w * 0.18, y + h - h * 0.11, w * 0.46, 5 * scale, 2.5 * scale);
  ctx.fill();

  // Tape strip across the top edge: the collage tell, drawn as plain geometry.
  ctx.save();
  ctx.translate(cx, y + 2 * scale);
  ctx.rotate(tilt * 0.7);
  ctx.fillStyle = withAlpha(accent, 0.55);
  roundRect(ctx, -w * 0.24, -9 * scale, w * 0.48, 20 * scale, 4 * scale);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

function renderCollage(ctx: Ctx, spec: Spec, alt: boolean): void {
  const { width, height, profile, theme } = spec;
  const s = width / 1320;
  const play = profile === "play";
  const pad = (play ? 50 : 78) * s;

  const style = spec.style ?? DEFAULT_TYPE_STYLE;
  const colour = spec.colour ?? DEFAULT_COLOUR_STYLE;
  const headType = resolveType(style, "heading");
  const bodyType = resolveType(style, "body");

  const mediaGround = Boolean(spec.backdrop || spec.panorama);
  const ground = mix("#f4ede1", theme.accent, 0.2);
  const ink = luminance(ground) > 0.52 ? INK : "#ffffff";
  const headColor =
    colour.mode === "manual" ? typeColour(colour, theme, "heading") : mediaGround ? "#ffffff" : ink;
  const bodyColor =
    colour.mode === "manual"
      ? typeColour(colour, theme, "body")
      : mediaGround
        ? "rgba(255,255,255,0.9)"
        : withAlpha(ink, 0.84);

  // Badge yield: a proof badge in the top-right corner owns that corner.
  const badge = badgeRect(spec);
  const badgeTopRight = badge !== null && spec.badge?.position === "top-right";

  // Panel drift: polaroid tilts and the corner disc wander a little per panel
  // (panel 0 keeps the canonical composition, like bubble-01).
  const drift = mulberry32(panelSeed(spec, 401));
  const driftScale = Math.min(1, spec.panelIndex ?? 0);
  const jitter = (amt: number) => (drift() - 0.5) * 2 * amt * driftScale;

  ctx.save();

  // The template owns a ground only when nothing else has painted one.
  if (!spec.background && !mediaGround) {
    const wash = ctx.createLinearGradient(0, 0, width, height);
    wash.addColorStop(0, mix("#fbf7ee", theme.accent, 0.14));
    wash.addColorStop(0.55, ground);
    wash.addColorStop(1, mix(ground, theme.accent, 0.22));
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, width, height);
  }

  // A top scrim guarantees the headline over a bright photo.
  if (mediaGround) {
    const scrim = ctx.createLinearGradient(0, 0, 0, height * 0.34);
    scrim.addColorStop(0, "rgba(10,8,16,0.58)");
    scrim.addColorStop(1, "rgba(10,8,16,0)");
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, width, height * 0.34);
  }

  // Giant wordmark in ink on the paper (skipped on the media layout, where
  // the screenshot itself is the ground and type sits over a scrim; also
  // skipped on single panels, where it crops to stray letter fragments).
  if (!mediaGround && (spec.panelCount ?? 1) > 1) {
    drawWordmarkInk(ctx, spec, ink, alt ? 0.14 : 0.09, height * (alt ? 0.46 : 0.5));
  }

  // Accent disc bleeding off the top-right edge. Yields to a top-right badge.
  if (!badgeTopRight) {
    const discR = width * (alt ? 0.16 : 0.13);
    const discX = width * 0.99 + jitter(10 * s);
    const discY = -discR * 0.45 + jitter(8 * s);
    ctx.fillStyle = withAlpha(theme.accent, alt ? 0.85 : 0.65);
    ctx.beginPath();
    ctx.arc(discX, discY, discR, 0, Math.PI * 2);
    ctx.fill();
  }

  // A soft accent glow behind the cards stops the middle reading as empty.
  const glow = ctx.createRadialGradient(
    width * 0.52,
    height * 0.44,
    0,
    width * 0.52,
    height * 0.44,
    width * 0.66,
  );
  glow.addColorStop(0, withAlpha(theme.accent, alt ? 0.26 : 0.2));
  glow.addColorStop(1, withAlpha(theme.accent, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Two devices, staggered so only the shell edges meet. B bleeds both edges.
  const deviceW = width * (play ? 0.42 : alt ? 0.47 : 0.45);
  const tiltA = -0.075 + jitter(0.012);
  const tiltB = 0.062 + jitter(0.012);
  drawTiltedDevice(
    ctx,
    spec,
    { x: width * (alt ? -0.06 : -0.035), y: height * 0.305, w: deviceW },
    tiltA,
    play,
  );
  drawTiltedDevice(
    ctx,
    spec,
    { x: width * (alt ? 0.6 : 0.59), y: height * 0.365, w: deviceW * 0.97 },
    tiltB,
    play,
  );

  // Floating crop plate: the chart band of the same capture, bridging the two
  // devices. A real crop (aspect-matched), not a squashed full screenshot.
  const miniW = width * (alt ? 0.42 : 0.39);
  const miniAspect = 1.35;
  const miniH = miniW / miniAspect;
  const mx = width * 0.305 + jitter(8 * s);
  const my = height * (alt ? 0.735 : 0.745);
  ctx.save();
  ctx.translate(mx + miniW / 2, my + miniH / 2);
  ctx.rotate(-0.03 + jitter(0.015));
  ctx.translate(-(mx + miniW / 2), -(my + miniH / 2));
  drawCropPlate(
    ctx,
    spec.screenshot,
    { x: mx, y: my, w: miniW, h: miniH, radius: 26 * s },
    sourceCrop(spec.screenshot, miniAspect, alt ? 0.46 : 0.42, alt ? 0.34 : 0.4),
    s,
  );
  ctx.restore();

  // Polaroids: three same-capture crops (header / chart / activity bands),
  // tape-stripped onto the corners. They overlap card corners, never centres.
  const polW = width * (alt ? 0.24 : 0.225);
  const polH = width * (alt ? 0.285 : 0.265);
  drawPolaroid(
    ctx,
    spec,
    { x: width * 0.012 + jitter(6 * s), y: height * 0.71, w: polW, h: polH },
    -0.11 + jitter(0.02),
    0.18,
    theme.accent,
    s,
  );
  drawPolaroid(
    ctx,
    spec,
    { x: width * 0.74 + jitter(6 * s), y: height * 0.68, w: polW, h: polH },
    0.1 + jitter(0.02),
    0.45,
    theme.accent,
    s,
  );
  drawPolaroid(
    ctx,
    spec,
    { x: width * 0.435, y: height * 0.8, w: polW * 0.86, h: polH * 0.92 },
    0.045 + jitter(0.02),
    0.78,
    theme.accent,
    s,
  );

  drawStickerLayer(ctx, spec);

  // Accent rule + type at the top.
  ctx.fillStyle = withAlpha(theme.accent, 0.95);
  roundRect(ctx, pad, height * 0.045, 76 * s, 6 * s, 3 * s);
  ctx.fill();

  const headW = badgeTopRight && badge ? Math.min(width * 0.72, badge.x - pad - 24 * s) : width * (play ? 0.86 : 0.82);
  const headBox = {
    x: pad,
    y: height * 0.062,
    w: Math.max(width * 0.4, headW),
    h: height * 0.19,
  };
  const headlineText =
    style.uppercase === "headline" ? spec.headline.toUpperCase() : spec.headline;
  const headline = drawFitted(
    ctx,
    headlineText,
    {
      family: headType.fontFamily,
      weight: headType.fontWeight,
      fontSize: 140 * s * style.scale,
      lineHeight: headType.lineHeight,
      letterSpacing: headType.letterSpacing,
      align: "left",
    },
    headBox,
    {
      min: 54 * s,
      max: 158 * s,
      maxLines: 3,
      color: headColor,
      fx: textFxFor(
        spec,
        alt
          ? { emphasis: lastWord(headlineText), chip: true, chipRotate: -5 }
          : {
              emphasis: lastWord(headlineText),
              emphasisFamily: FONT_FRAUNCES_ITALIC,
              // The shared fallback guards against theme.bg, but this ground
              // is paper: guard against it so a yellow accent stays legible.
              emphasisColour: ensureContrast(theme.accent, ground, 3),
            },
        headColor,
      ),
      fxScale: s,
      onMeasure: captionSink(spec, headBox.x, headBox.y),
    },
  );

  const bottom = headBox.y + headline.lines.length * headline.fontSize * headType.lineHeight;
  if (spec.subhead) {
    const subBox = { x: pad, y: bottom + 20 * s, w: width * 0.64, h: height * 0.075 };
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

  ctx.restore();
}

export const collage01: TemplateMeta = {
  id: "collage-01",
  name: "Collage",
  family: "playful",
  typography: "geometric",
  colour: "full",
  background: "mesh",
  density: "collage",
  device: "tilt3d",
  profiles: ["ios", "play"],
  scene: {
    base: (spec) => mix("#f4ede1", spec.theme.accent, 0.2),
  },
  paletteAffinity(palette) {
    const saturated = palette.filter((c) => {
      const n = Number.parseInt(c.slice(1), 16);
      const r = (n >> 16) & 255;
      const g = (n >> 8) & 255;
      const b = n & 255;
      return Math.max(r, g, b) - Math.min(r, g, b) > 40;
    }).length;
    return 0.58 + Math.min(0.3, saturated * 0.07);
  },

  render(ctx, spec) {
    renderCollage(ctx, spec, false);
  },
};
