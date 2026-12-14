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
import { luminance, mix, withAlpha } from "../render/color";
import { mulberry32 } from "../render/rng";
import { drawStickerLayer } from "../render/media/stickers";
import { captionSink, lastWord, panelSeed } from "./util";

/**
 * "Split" — a photo (or gradient) upper half, a type slab below, and a device
 * bridging the seam.
 *
 * A P8 backdrop already fills the canvas, so the template paints only the
 * copy slab over its lower half. With no photo, the upper half becomes a
 * generated dusk gradient with a horizon and sun, which keeps the split
 * legible offline.
 *
 * Batch 4 premium rebuild:
 *  - The catalogue-preset guard is load-bearing and kept exactly: the sky
 *    paints ONLY when there is no backdrop, no panorama slice AND no chosen
 *    catalogue background, so a user's preset is never painted over.
 *  - Set-sliced wordmark straddling the seam (drawWordmark slices by
 *    panelIndex/panelCount when panelCount > 1), printed in the slab ink so
 *    it reads on both halves. Skipped on the media layout.
 *  - Raised type floors, mixed-voice headline, panel-drifted sky.
 *
 * A: wordmark at the seam, device bridging quietly.
 * B (below): chip headline, device bleeding off the right and bottom edges,
 * stronger wordmark lower in the slab.
 */

type Ctx = Parameters<TemplateMeta["render"]>[0];
type Spec = Parameters<TemplateMeta["render"]>[1];

/** Wordmark in a chosen ink (theme pole swapped for the call, then restored). */
function drawWordmarkInk(
  ctx: Ctx,
  spec: Spec,
  ink: string,
  alpha: number,
  centerY: number,
): void {
  if (spec.layout === "media") return;
  if (ink === spec.theme.fg) {
    drawWordmark(ctx, spec, { alpha, centerY });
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

function renderSplit(ctx: Ctx, spec: Spec, alt: boolean): void {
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
  const bodyColor =
    colour.mode === "manual" ? typeColour(colour, theme, "body") : withAlpha(ink, 0.82);

  // Badge yield: a top-right badge owns the sky's top-right, where the sun
  // sits — the sun (generated-half decor only) steps left and down.
  const badge = badgeRect(spec);
  const yieldTopRight = badge !== null && spec.badge?.position === "top-right";

  const drift = mulberry32(panelSeed(spec, 405));
  const driftScale = Math.min(1, spec.panelIndex ?? 0);
  const jitter = (amt: number) => (drift() - 0.5) * 2 * amt * driftScale;

  ctx.save();

  // The media half. A backdrop, panorama slice or catalogue preset is
  // already on canvas; only the generated half needs painting here.
  // (Batch 0 fix: the catalogue-preset case was missing, so the sky used
  // to paint over a user-chosen preset's top half. Guard kept verbatim.)
  if (!spec.backdrop && !spec.panorama && !spec.background) {
    const sky = ctx.createLinearGradient(0, 0, width * 0.4, seam);
    sky.addColorStop(0, mix("#1a1c3a", theme.accent, 0.3));
    sky.addColorStop(0.46, mix("#6a5a78", theme.accent, 0.2));
    sky.addColorStop(0.72, "#e7a273");
    sky.addColorStop(1, "#2c2438");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, seam + 1);

    const sunX = width * (yieldTopRight ? 0.42 : 0.64) + jitter(width * 0.04);
    const sunY = seam * (yieldTopRight ? 0.72 : 0.63) + jitter(height * 0.012);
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
    // specific place. Vertices drift a little per panel (set variety).
    for (const [y, ridgeColour] of [
      [seam * 0.82, "#3a3048"],
      [seam * 0.92, "#191621"],
    ] as const) {
      ctx.fillStyle = withAlpha(ridgeColour, 1);
      ctx.beginPath();
      ctx.moveTo(0, seam);
      ctx.lineTo(0, y + jitter(height * 0.008));
      ctx.lineTo(width * 0.18, y - height * 0.035 + jitter(height * 0.01));
      ctx.lineTo(width * 0.4, y + height * 0.012 + jitter(height * 0.01));
      ctx.lineTo(width * 0.58, y - height * 0.052 + jitter(height * 0.01));
      ctx.lineTo(width * 0.8, y + height * 0.006 + jitter(height * 0.01));
      ctx.lineTo(width, y - height * 0.04 + jitter(height * 0.01));
      ctx.lineTo(width, seam);
      ctx.closePath();
      ctx.fill();
    }
  }

  // The type slab. Rounded top corners let the photo peek through, so the
  // split reads as paper laid over an image rather than two rectangles.
  const slabGradient = ctx.createLinearGradient(0, slabTop, 0, height);
  slabGradient.addColorStop(0, mix(slab, theme.accent, alt ? 0.16 : 0.1));
  slabGradient.addColorStop(1, mix("#0c0b11", slab, 0.55));
  ctx.fillStyle = slabGradient;
  roundRect(ctx, -30 * s, slabTop, width + 60 * s, height - slabTop + 40 * s, 46 * s);
  ctx.fill();

  // Set-sliced wordmark straddling the seam: drawWordmark offsets by
  // panelIndex across the whole set width when panelCount > 1, so panels
  // join into one continuous word. Printed in slab ink, behind the device.
  drawWordmarkInk(ctx, spec, ink, alt ? 0.15 : 0.11, seam);

  // Seam light: a hairline plus a short accent cap.
  ctx.fillStyle = withAlpha(theme.accent, 0.5);
  ctx.fillRect(0, slabTop, width, 2 * s);
  ctx.fillStyle = withAlpha(theme.accent, 0.95);
  roundRect(ctx, pad, slabTop + 26 * s, alt ? 128 * s : 96 * s, alt ? 9 * s : 7 * s, 4 * s);
  ctx.fill();

  // Device bridges the seam on the right, leaving the copy column clear.
  // B pushes it further: right edge and bottom bleed off the canvas.
  const deviceW = width * (play ? (alt ? 0.44 : 0.4) : alt ? 0.45 : 0.39);
  const shellH = deviceW * (spec.frame.shell.h / spec.frame.shell.w);
  const shotAspect = spec.screenshot.height / Math.max(1, spec.screenshot.width);
  const plateH = play ? deviceW * shotAspect : shellH;
  const deviceX = width * (play ? 0.56 : alt ? 0.6 : 0.575);
  const deviceY = seam - plateH * (alt ? 0.34 : 0.4);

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
      { shadow: true, glass: true, reflection: false, tilt: alt ? -0.06 : -0.045 },
    );
  }

  drawStickerLayer(ctx, spec);

  // Type in the slab, bottom-left.
  const headBox = {
    x: pad,
    y: height * 0.555,
    w: width * (play ? 0.44 : alt ? 0.44 : 0.46),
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
      fontSize: 136 * s * style.scale,
      lineHeight: headType.lineHeight,
      letterSpacing: headType.letterSpacing,
      align: "left",
    },
    headBox,
    {
      min: 52 * s,
      max: 152 * s,
      maxLines: 3,
      color: headColor,
      fx: textFxFor(
        spec,
        alt
          ? { emphasis: lastWord(headlineText), chip: true, chipRotate: -4 }
          : { emphasis: lastWord(headlineText), emphasisFamily: FONT_FRAUNCES_ITALIC },
        headColor,
      ),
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
    renderSplit(ctx, spec, false);
  },
};
