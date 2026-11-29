import type { TemplateMeta } from "../schema/template";
import { DEFAULT_TYPE_STYLE, DEFAULT_COLOUR_STYLE } from "../schema/style";
import { drawFitted } from "../render/text";
import { textFxFor } from "../render/text-fx";
import { resolveType, typeColour } from "../render/type";
import { deviceFrame, drawFlat } from "../render/frames";
import { drawCover, roundRect } from "../render/canvas";
import type { Drawable } from "../render/canvas";
import { luminance, mix, withAlpha } from "../render/color";
import { drawIcon } from "../icons/lucide";
import { drawStickerLayer } from "../render/media/stickers";
import { captionSink } from "./util";

/**
 * "Collage" — the travel / photo-sharing archetype.
 *
 * Two tilted devices, a floating UI card and a scatter of polaroid photos cut
 * from the panel's backdrop asset. The devices are staggered so only shell
 * edges overlap: every screen's key UI stays visible. With no photo uploaded
 * the polaroids fall back to generated gradient frames, so the composition
 * still reads as a collage rather than one phone on a gradient.
 */

const INK = "#1b1720";

interface CardRect {
  x: number;
  y: number;
  w: number;
}

function drawTiltedDevice(
  ctx: Parameters<TemplateMeta["render"]>[0],
  spec: Parameters<TemplateMeta["render"]>[1],
  rect: CardRect,
  tilt: number,
  play: boolean,
): void {
  const { width } = spec;
  const s = width / 1320;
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

/** A polaroid-style photo card. Uses the backdrop when there is one. */
function drawPolaroid(
  ctx: Parameters<TemplateMeta["render"]>[0],
  image: Drawable | null,
  rect: { x: number; y: number; w: number; h: number },
  tilt: number,
  accent: string,
  scale: number,
): void {
  const { x, y, w, h } = rect;
  const pad = 14 * scale;
  const cx = x + w / 2;
  const cy = y + h / 2;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tilt);
  ctx.translate(-cx, -cy);

  // Paper frame with a soft lift.
  ctx.shadowColor = "rgba(20,16,30,0.28)";
  ctx.shadowBlur = 30 * scale;
  ctx.shadowOffsetY = 12 * scale;
  roundRect(ctx, x, y, w, h, 12 * scale);
  ctx.fillStyle = "#fdfaf3";
  ctx.fill();
  ctx.shadowColor = "transparent";

  // Image window.
  const ix = x + pad;
  const iy = y + pad;
  const iw = w - pad * 2;
  const ih = h - pad * 2 - h * 0.16;

  ctx.save();
  roundRect(ctx, ix, iy, iw, ih, 7 * scale);
  ctx.clip();
  if (image && image.width > 0 && image.height > 0) {
    // A different crop per card keeps the same asset from repeating visibly.
    drawCover(ctx, image, ix, iy, iw, ih);
  } else {
    const fallback = ctx.createLinearGradient(ix, iy, ix + iw, iy + ih);
    fallback.addColorStop(0, mix(accent, "#ffffff", 0.5));
    fallback.addColorStop(0.55, mix(accent, "#1b1720", 0.2));
    fallback.addColorStop(1, mix(accent, "#1b1720", 0.55));
    ctx.fillStyle = fallback;
    ctx.fillRect(ix, iy, iw, ih);
    // A horizon and sun keep the empty frame from reading as a grey box.
    ctx.fillStyle = withAlpha("#fff4d6", 0.6);
    ctx.beginPath();
    ctx.arc(ix + iw * 0.66, iy + ih * 0.38, iw * 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = withAlpha("#0e0c14", 0.28);
    ctx.beginPath();
    ctx.moveTo(ix, iy + ih);
    ctx.lineTo(ix, iy + ih * 0.66);
    ctx.lineTo(ix + iw * 0.36, iy + ih * 0.5);
    ctx.lineTo(ix + iw * 0.62, iy + ih * 0.7);
    ctx.lineTo(ix + iw, iy + ih * 0.54);
    ctx.lineTo(ix + iw, iy + ih);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // A quiet caption rule instead of invented names.
  ctx.fillStyle = withAlpha(INK, 0.18);
  roundRect(ctx, x + w * 0.18, y + h - h * 0.115, w * 0.46, 5 * scale, 2.5 * scale);
  ctx.fill();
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
          ? "rgba(255,255,255,0.82)"
          : withAlpha(ink, 0.72);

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

    // A soft accent disc behind the cards stops the middle reading as empty.
    const glow = ctx.createRadialGradient(
      width * 0.52,
      height * 0.42,
      0,
      width * 0.52,
      height * 0.42,
      width * 0.66,
    );
    glow.addColorStop(0, withAlpha(theme.accent, 0.22));
    glow.addColorStop(1, withAlpha(theme.accent, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);

    // Two devices, staggered so only the shell edges meet.
    const deviceW = width * (play ? 0.4 : 0.43);
    drawTiltedDevice(ctx, spec, { x: -width * 0.025, y: height * 0.272, w: deviceW }, -0.075, play);
    drawTiltedDevice(
      ctx,
      spec,
      { x: width * 0.585, y: height * 0.338, w: deviceW * 0.97 },
      0.062,
      play,
    );

    // A floating UI card is the third "screen" in the collage: the screenshot
    // again, cropped and tilted, so the stack reads as a product family.
    const miniW = width * 0.36;
    const miniH = miniW * (spec.screenshot.height / Math.max(1, spec.screenshot.width)) * 0.62;
    ctx.save();
    const mx = width * 0.32;
    const my = height * 0.735;
    ctx.translate(mx + miniW / 2, my + miniH / 2);
    ctx.rotate(-0.03);
    ctx.translate(-(mx + miniW / 2), -(my + miniH / 2));
    drawFlat(ctx, spec.screenshot, { x: mx, y: my, w: miniW, h: miniH, radius: 30 * s }, { shadow: true });
    ctx.restore();

    // Polaroids from the backdrop. They overlap card corners, never a screen
    // centre, and read as the photo-sharing layer the references lead with.
    const photo = spec.backdrop?.image ?? null;
    drawPolaroid(
      ctx,
      photo,
      { x: width * 0.015, y: height * 0.705, w: width * 0.215, h: width * 0.255 },
      -0.11,
      theme.accent,
      s,
    );
    drawPolaroid(
      ctx,
      photo,
      { x: width * 0.735, y: height * 0.675, w: width * 0.215, h: width * 0.255 },
      0.1,
      theme.accent,
      s,
    );
    drawPolaroid(
      ctx,
      photo,
      { x: width * 0.44, y: height * 0.79, w: width * 0.185, h: width * 0.22 },
      0.045,
      theme.accent,
      s,
    );

    // Two small icon medallions in the top-right, clear of the headline.
    for (const [cx, cy, d, icon, fill] of [
      [width * 0.84, height * 0.055, 86 * s, "heart", "#ffffff"],
      [width * 0.92, height * 0.087, 66 * s, "star", mix(theme.accent, "#1b1720", 0.1)],
    ] as const) {
      ctx.save();
      ctx.shadowColor = "rgba(20,16,30,0.22)";
      ctx.shadowBlur = d * 0.26;
      ctx.shadowOffsetY = d * 0.07;
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.arc(cx, cy, d / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      drawIcon(
        ctx,
        icon,
        d * 0.44,
        fill === "#ffffff" ? theme.accent : "#ffffff",
        cx - d * 0.22,
        cy - d * 0.22,
      );
    }

    drawStickerLayer(ctx, spec);

    // Accent rule + type at the top.
    ctx.fillStyle = withAlpha(theme.accent, 0.95);
    roundRect(ctx, pad, height * 0.045, 76 * s, 6 * s, 3 * s);
    ctx.fill();

    const headBox = {
      x: pad,
      y: height * 0.062,
      w: width * (play ? 0.86 : 0.72),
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
        fontSize: 128 * s * style.scale,
        lineHeight: headType.lineHeight,
        letterSpacing: headType.letterSpacing,
        align: "left",
      },
      headBox,
      {
        min: 48 * s,
        max: 158 * s,
        maxLines: 3,
        color: headColor,
        fx: textFxFor(spec, null, headColor),
        fxScale: s,
        onMeasure: captionSink(spec, headBox.x, headBox.y),
      },
    );

    const bottom = headBox.y + headline.lines.length * headline.fontSize * headType.lineHeight;
    if (spec.subhead) {
      const subBox = { x: pad, y: bottom + 18 * s, w: width * 0.62, h: height * 0.07 };
      drawFitted(
        ctx,
        spec.subhead,
        {
          family: bodyType.fontFamily,
          weight: bodyType.fontWeight,
          fontSize: 33 * s * style.scale,
          lineHeight: bodyType.lineHeight,
          letterSpacing: bodyType.letterSpacing,
          align: "left",
        },
        subBox,
        {
          min: 21 * s,
          max: 38 * s,
          maxLines: 2,
          color: bodyColor,
          onMeasure: captionSink(spec, subBox.x, subBox.y),
        },
      );
    }

    ctx.restore();
  },
};
