import type { TemplateMeta } from "../schema/template";
import { DEFAULT_TYPE_STYLE, DEFAULT_COLOUR_STYLE } from "../schema/style";
import { drawFitted } from "../render/text";
import { textFxFor } from "../render/text-fx";
import { resolveType, typeColour } from "../render/type";
import { deviceFrame, drawFlat } from "../render/frames";
import { FONT_FRAUNCES_ITALIC } from "../render/fonts";
import { contrastRatio, ensureContrast, mix, withAlpha } from "../render/color";
import { roundRect } from "../render/canvas";
import { mulberry32 } from "../render/rng";
import { drawStickerLayer } from "../render/media/stickers";
import { drawWordmark } from "../render/wordmark";
import { badgeRect } from "../render/badges";
import { captionSink, lastWord, panelSeed } from "./util";

/**
 * "Tint" — the Orbit / nutrition archetype.
 *
 * A committed tint field, oversized type at the top, and a device that runs
 * off the bottom-right corner at an angle. The floating elements are
 * same-capture screenshot crops (tilted cards) left of the device —
 * provenance-locked floating fragments, like Editorial's satellites.
 *
 * Headline ink is pole-picked against the lightest ground actually under the
 * type and repaired to 4.5:1, so a saturated accent tint can never strand
 * white type on amber. A mixes voice (serif-italic last word in the ink
 * colour) and bleeds the device off the corner; B deepens the field, chips
 * the last word, and contains the device behind one larger satellite plate.
 */

/** One true crop of the user's screenshot (fractions of its size), floated
 * as a tilted card. Crops, not squeezed whole-shot miniatures: the UI inside
 * stays legible at thumbnail size. */
function satelliteCrop(
  ctx: Parameters<TemplateMeta["render"]>[0],
  spec: Parameters<TemplateMeta["render"]>[1],
  crop: { x: number; y: number; w: number; h: number },
  cx: number,
  cy: number,
  w: number,
  rotate: number,
  s: number,
): void {
  const shotW = Math.max(1, spec.screenshot.width);
  const shotH = Math.max(1, spec.screenshot.height);
  const h = w * ((crop.h * shotH) / Math.max(1, crop.w * shotW));
  const x = cx - w / 2;
  const y = cy - h / 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotate);
  ctx.translate(-cx, -cy);
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.3)";
  ctx.shadowBlur = w * 0.12;
  ctx.shadowOffsetY = w * 0.04;
  ctx.fillStyle = spec.theme.surface;
  roundRect(ctx, x, y, w, h, 20 * s);
  ctx.fill();
  ctx.restore();
  ctx.save();
  roundRect(ctx, x, y, w, h, 20 * s);
  ctx.clip();
  ctx.drawImage(
    spec.screenshot as unknown as CanvasImageSource,
    crop.x * shotW,
    crop.y * shotH,
    crop.w * shotW,
    crop.h * shotH,
    x,
    y,
    w,
    h,
  );
  ctx.restore();
  ctx.restore();
}

function renderTint(ctx: Parameters<TemplateMeta["render"]>[0], spec: Parameters<TemplateMeta["render"]>[1], variant: "a" | "b") {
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
  // Tint strengths are tuned so the winning ink pole clears 4.5:1 even at
  // the lightest point of the field (top-left corner), with the glow kept
  // behind the device where it cannot lighten the type zone.
  const topGround =
    variant === "a"
      ? mix(theme.bg, theme.accent, 0.42)
      : mix(mix(theme.bg, "#000000", 0.3), theme.accent, 0.48);
  if (!spec.background && !spec.backdrop && !spec.panorama) {
    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, topGround);
    gradient.addColorStop(0.48, mix(theme.bg, theme.accent, variant === "a" ? 0.26 : 0.3));
    gradient.addColorStop(1, theme.bg);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    const glow = ctx.createRadialGradient(
      width * 0.85,
      height * 0.72,
      0,
      width * 0.85,
      height * 0.72,
      width * 0.7,
    );
    glow.addColorStop(0, withAlpha(theme.accent, 0.22));
    glow.addColorStop(1, withAlpha(theme.accent, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);
  } else if (spec.backdrop || spec.panorama) {
    ctx.fillStyle = withAlpha(theme.accent, 0.34);
    ctx.fillRect(0, 0, width, height);
  }

  // Ink pole-picked against the tint where the headline sits, then repaired
  // so the actual backdrop — not the theme — guarantees 4.5:1.
  const inkPole =
    contrastRatio("#ffffff", topGround) >= contrastRatio("#15141a", topGround)
      ? "#ffffff"
      : "#15141a";
  const ink = ensureContrast(inkPole, topGround, 4.5);
  const headColor = colour.mode === "manual" ? typeColour(colour, theme, "heading") : ink;
  const bodyColor =
    colour.mode === "manual" ? typeColour(colour, theme, "body") : withAlpha(ink, 0.85);

  // Device geometry first, so the satellites can point at it. A bleeds the
  // device off the bottom-right corner; B keeps it contained on canvas.
  const deviceW = (play ? 0.58 : 0.66) * width;
  const shellH = deviceW * (spec.frame.shell.h / spec.frame.shell.w);
  const shotAspect = spec.screenshot.height / Math.max(1, spec.screenshot.width);
  const plateW = play ? 0.58 * width : deviceW;
  const plateH = play ? plateW * shotAspect : shellH;
  const deviceX =
    width - plateW - width * (play ? 0.015 : 0.025) + (variant === "a" ? width * 0.035 : 0);
  const deviceY =
    height - plateH + height * 0.02 + (variant === "a" ? plateH * 0.05 : 0);

  // Giant wordmark behind the device (never on the full-bleed media layout).
  if (spec.layout !== "media") {
    drawWordmark(ctx, spec, {
      alpha: variant === "a" ? 0.07 : 0.06,
      centerY: deviceY + plateH * 0.5,
    });
  }

  // Same-capture satellite crops at the left, clear of the headline block;
  // they yield to a bottom-left proof badge slot. Centres drift per panel.
  const badgeSlot = badgeRect(spec);
  const yieldBottomLeft =
    badgeSlot !== null && spec.badge?.position === "bottom-left" && badgeSlot.x < width * 0.4;
  if (!yieldBottomLeft && spec.layout !== "media") {
    const drift = mulberry32(panelSeed(spec, 31));
    const driftScale = Math.min(1, spec.panelIndex ?? 0);
    const dx = (drift() - 0.5) * width * 0.04 * driftScale;
    const dy = (drift() - 0.5) * height * 0.03 * driftScale;
    // Generic vertical bands (balance-card zone, transaction zone); the
    // crops follow the screenshot's own proportions, never a fixed layout.
    if (variant === "a") {
      const satW = deviceW * 0.4;
      satelliteCrop(
        ctx, spec,
        { x: 0.03, y: 0.115, w: 0.94, h: 0.28 },
        pad + satW * 0.52 + dx, height * 0.56 + dy, satW, -0.06, s,
      );
    } else {
      const satW = deviceW * 0.42;
      satelliteCrop(
        ctx, spec,
        { x: 0.03, y: 0.115, w: 0.94, h: 0.28 },
        pad + satW * 0.52 + dx, height * 0.66 + dy, satW, 0.07, s,
      );
    }
  }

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
      fontSize: 160 * s * style.scale,
      lineHeight: headType.lineHeight,
      letterSpacing: headType.letterSpacing,
      align: "left",
    },
    headBox,
    {
      min: 64 * s,
      max: 200 * s,
      maxLines: 2,
      color: headColor,
      // A: serif-italic last word in the ink colour (family contrast only —
      // no accent word can fail on its own tint). B: last word on a chip.
      fx: textFxFor(
        spec,
        variant === "a"
          ? {
              emphasis: lastWord(headlineText),
              emphasisFamily: FONT_FRAUNCES_ITALIC,
              emphasisColour: headColor,
            }
          : { emphasis: lastWord(headlineText), chip: true, chipRotate: 3 },
        headColor,
      ),
      fxScale: s,
      onMeasure: captionSink(spec, headBox.x, headBox.y),
    },
  );

  const bottom = headBox.y + headline.lines.length * headline.fontSize * headType.lineHeight;
  if (spec.subhead) {
    const subBox = { x: pad, y: bottom + 20 * s, w: headBox.w * 0.72, h: height * 0.1 };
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
        min: 44 * s,
        max: 58 * s,
        maxLines: 2,
        color: bodyColor,
        onMeasure: captionSink(spec, subBox.x, subBox.y),
      },
    );
  }

  ctx.restore();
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
    renderTint(ctx, spec, "a");
  },
};
