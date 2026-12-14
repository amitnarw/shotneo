import type { TemplateMeta } from "../schema/template";
import { DEFAULT_TYPE_STYLE, DEFAULT_COLOUR_STYLE } from "../schema/style";
import { drawFitted } from "../render/text";
import { textFxFor } from "../render/text-fx";
import { drawWordmark } from "../render/wordmark";
import { badgeRect } from "../render/badges";
import { FONT_FRAUNCES_ITALIC } from "../render/fonts";
import { resolveType, typeColour } from "../render/type";
import { drawFlat } from "../render/frames";
import { roundRect } from "../render/canvas";
import type { Drawable } from "../render/canvas";
import { luminance, mix, withAlpha } from "../render/color";
import { mulberry32 } from "../render/rng";
import { drawIcon } from "../icons/lucide";
import { drawStickerLayer } from "../render/media/stickers";
import { captionSink, lastWord, panelSeed } from "./util";

/**
 * "Cards" — stacked rounded UI cards.
 *
 * Batch 4 premium rebuild, provenance lock: every plate is the user's own
 * capture. The front card is the full screenshot (the readable hero); the two
 * fanned cards behind it show different aspect-matched crops of the same
 * capture (header band, activity band) instead of three identical copies, so
 * the stack reads as depth without repeating one frame three times.
 *
 * A: chip-word headline, wordmark behind the stack, quiet icon footer.
 * B (below): wider fan, front card bleeding off the bottom edge, mixed voice.
 */

const INK = "#f7f3ea";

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

/** Rounded crop plate of the same capture (used for the fanned back cards). */
function drawCropPlate(
  ctx: Ctx,
  shot: Drawable,
  rect: { x: number; y: number; w: number; h: number; radius: number },
  crop: { sx: number; sy: number; sw: number; sh: number },
): void {
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.35)";
  ctx.shadowBlur = rect.w * 0.055;
  ctx.shadowOffsetY = rect.w * 0.02;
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
  ctx.lineWidth = Math.max(1, rect.w * 0.002);
  ctx.stroke();
  ctx.restore();
}

function renderCards(ctx: Ctx, spec: Spec, alt: boolean): void {
  const { width, height, profile, theme } = spec;
  const s = width / 1320;
  const play = profile === "play";
  const pad = (play ? 52 : 86) * s;

  const style = spec.style ?? DEFAULT_TYPE_STYLE;
  const colour = spec.colour ?? DEFAULT_COLOUR_STYLE;
  const headType = resolveType(style, "heading");
  const bodyType = resolveType(style, "body");

  const ground = mix("#121118", theme.accent, 0.18);
  const ink = luminance(ground) > 0.52 ? "#16141c" : INK;
  const headColor = colour.mode === "manual" ? typeColour(colour, theme, "heading") : ink;
  const bodyColor =
    colour.mode === "manual" ? typeColour(colour, theme, "body") : withAlpha(ink, 0.78);

  // Badge yield: bottom-left owns the icon-chip row; top-left owns the rule.
  const badge = badgeRect(spec);
  const yieldBottomLeft = badge !== null && spec.badge?.position === "bottom-left";
  const yieldTopLeft = badge !== null && spec.badge?.position === "top-left";

  const drift = mulberry32(panelSeed(spec, 402));
  const driftScale = Math.min(1, spec.panelIndex ?? 0);
  const jitter = (amt: number) => (drift() - 0.5) * 2 * amt * driftScale;

  ctx.save();

  if (!spec.background && !spec.backdrop && !spec.panorama) {
    const wash = ctx.createLinearGradient(0, 0, width * 0.7, height);
    wash.addColorStop(0, mix("#171420", theme.accent, 0.26));
    wash.addColorStop(0.52, ground);
    wash.addColorStop(1, mix("#0d0c12", theme.accent, 0.12));
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, width, height);
  } else if (spec.backdrop || spec.panorama) {
    // A photo or panorama is already painted; a quiet veil keeps the stack
    // and the white type legible without hiding the image.
    ctx.fillStyle = "rgba(10,9,14,0.46)";
    ctx.fillRect(0, 0, width, height);
  }

  // Giant wordmark behind the stack (skipped on the media layout).
  let stackCentreY = height * 0.6;
  // Stack geometry. Front card is the full capture; backs are band crops.
  const cardW = width * (play ? 0.5 : alt ? 0.54 : 0.52);
  const cardH = Math.min(
    height * (alt ? 0.5 : 0.47),
    cardW * (spec.screenshot.height / Math.max(1, spec.screenshot.width)),
  );
  const stackBaseY = height * (alt ? 0.385 : 0.365);
  const stack = [
    {
      x: width * (alt ? 0.185 : 0.21) + jitter(6 * s),
      y: stackBaseY,
      w: cardW,
      h: cardH,
      rot: (alt ? -0.095 : -0.082) + jitter(0.014),
      centre: 0.2,
      alpha: 0.92,
    },
    {
      x: width * (alt ? 0.335 : 0.325) + jitter(6 * s),
      y: stackBaseY + height * 0.012,
      w: cardW,
      h: cardH,
      rot: (alt ? 0.062 : 0.05) + jitter(0.014),
      centre: alt ? 0.82 : 0.78,
      alpha: 0.96,
    },
    {
      x: width * (alt ? 0.245 : 0.26) + jitter(4 * s),
      y: stackBaseY + height * (alt ? 0.05 : 0.035),
      w: cardW,
      h: cardH,
      rot: -0.014 + jitter(0.008),
      centre: -1, // front card: full capture
      alpha: 1,
    },
  ];
  stackCentreY = stack[2]!.y + cardH * 0.5;

  if (spec.layout !== "media") {
    drawWordmark(ctx, spec, { alpha: alt ? 0.15 : 0.11, centerY: stackCentreY });
  }

  // A wide accent glow sits behind the stack, like a studio sweep.
  const glow = ctx.createRadialGradient(
    width * 0.52,
    height * 0.55,
    0,
    width * 0.52,
    height * 0.55,
    width * 0.8,
  );
  glow.addColorStop(0, withAlpha(theme.accent, alt ? 0.3 : 0.25));
  glow.addColorStop(0.62, withAlpha(theme.accent, 0.08));
  glow.addColorStop(1, withAlpha(theme.accent, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  for (const card of stack) {
    const cx = card.x + card.w / 2;
    const cy = card.y + card.h / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(card.rot);
    ctx.translate(-cx, -cy);
    ctx.globalAlpha = card.alpha;
    if (card.centre < 0) {
      drawFlat(
        ctx,
        spec.screenshot,
        { x: card.x, y: card.y, w: card.w, h: card.h, radius: 42 * s },
        { shadow: true },
      );
    } else {
      drawCropPlate(
        ctx,
        spec.screenshot,
        { x: card.x, y: card.y, w: card.w, h: card.h, radius: 42 * s },
        sourceCrop(spec.screenshot, card.w / Math.max(1, card.h), card.centre, 0.52),
      );
    }
    ctx.globalAlpha = 1;
    // A slim accent edge on the front card separates it from the fanned ones.
    if (card.alpha === 1) {
      roundRect(ctx, card.x, card.y, card.w, card.h, 42 * s);
      ctx.strokeStyle = withAlpha(theme.accent, 0.6);
      ctx.lineWidth = 3 * s;
      ctx.stroke();
    }
    ctx.restore();
  }

  drawStickerLayer(ctx, spec);

  // Type at the top, away from the stack. The rule yields to a top-left badge.
  if (!yieldTopLeft) {
    ctx.fillStyle = withAlpha(theme.accent, 0.95);
    roundRect(ctx, pad, height * 0.052, 84 * s, 6 * s, 3 * s);
    ctx.fill();
  }

  const headW =
    yieldTopLeft && badge
      ? width * 0.82
      : width * 0.84;
  const headBox = { x: pad, y: height * 0.068, w: headW, h: height * 0.185 };
  const headlineText =
    style.uppercase === "headline" ? spec.headline.toUpperCase() : spec.headline;
  const headline = drawFitted(
    ctx,
    headlineText,
    {
      family: headType.fontFamily,
      weight: headType.fontWeight,
      fontSize: (alt ? 152 : 146) * s * style.scale,
      lineHeight: headType.lineHeight,
      letterSpacing: headType.letterSpacing,
      align: "left",
    },
    headBox,
    {
      min: 56 * s,
      max: alt ? 168 * s : 162 * s,
      maxLines: 3,
      color: headColor,
      fx: textFxFor(
        spec,
        alt
          ? { emphasis: lastWord(headlineText), emphasisFamily: FONT_FRAUNCES_ITALIC }
          : { emphasis: lastWord(headlineText), chip: true, chipRotate: -4 },
        headColor,
      ),
      fxScale: s,
      onMeasure: captionSink(spec, headBox.x, headBox.y),
    },
  );

  const bottom = headBox.y + headline.lines.length * headline.fontSize * headType.lineHeight;
  if (spec.subhead) {
    const subBox = { x: pad, y: bottom + 18 * s, w: width * 0.72, h: height * 0.065 };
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

  // Three icon chips along the bottom: a quiet footer, no invented labels.
  // Yields entirely to a bottom-left badge (the badge owns that corner).
  // Variant B drops the row: its front card bleeds into this band by design.
  if (!yieldBottomLeft && !alt) {
    const chipY = height * 0.925;
    for (let i = 0; i < 3; i++) {
      const cx = pad + (54 + i * 98) * s;
      ctx.beginPath();
      ctx.arc(cx, chipY, 34 * s, 0, Math.PI * 2);
      ctx.fillStyle = i === 0 ? withAlpha(theme.accent, 0.95) : "rgba(255,255,255,0.10)";
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.16)";
      ctx.lineWidth = 1.5 * s;
      ctx.stroke();
      drawIcon(
        ctx,
        i === 0 ? "check" : i === 1 ? "heart" : "star",
        26 * s,
        i === 0 ? "#ffffff" : withAlpha(ink, 0.8),
        cx - 13 * s,
        chipY - 13 * s,
      );
    }
  }

  ctx.restore();
}

export const cards01: TemplateMeta = {
  id: "cards-01",
  name: "Cards",
  family: "minimal",
  typography: "grotesk",
  colour: "duotone",
  background: "solid",
  density: "collage",
  device: "flat",
  profiles: ["ios", "play"],
  scene: {
    base: (spec) => mix("#121118", spec.theme.accent, 0.18),
  },
  paletteAffinity(palette) {
    const dark = palette.filter((c) => {
      const n = Number.parseInt(c.slice(1), 16);
      const lum =
        (((n >> 16) & 255) * 0.2126 + ((n >> 8) & 255) * 0.7152 + (n & 255) * 0.0722) / 255;
      return lum < 0.5;
    }).length;
    return 0.5 + Math.min(0.1, dark * 0.025);
  },

  render(ctx, spec) {
    renderCards(ctx, spec, false);
  },
};
