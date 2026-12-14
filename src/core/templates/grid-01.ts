import type { TemplateMeta } from "../schema/template";
import { DEFAULT_TYPE_STYLE, DEFAULT_COLOUR_STYLE } from "../schema/style";
import { drawFitted, fitText } from "../render/text";
import { textFxFor } from "../render/text-fx";
import { drawWordmark } from "../render/wordmark";
import { badgeRect } from "../render/badges";
import { FONT_FRAUNCES_ITALIC } from "../render/fonts";
import { drawStickerLayer } from "../render/media/stickers";
import { resolveType, typeColour } from "../render/type";
import { roundRect } from "../render/canvas";
import { ensureContrast, luminance, mix, withAlpha } from "../render/color";
import { mulberry32 } from "../render/rng";
import { captionSink, lastWord, panelSeed } from "./util";

/**
 * "Grid" — Play only, collage.
 *
 * Four crops of the same screenshot in a 2×2 grid, each quadrant taken from a
 * different band of the app. Collage templates are deliberately exempt from
 * the layout axis: the grid *is* the composition, and forcing a device band
 * into it would make it just another template.
 *
 * Cropping one screenshot four ways is what makes a collage affordable: it
 * needs no second upload and no per-slot screen picker.
 *
 * Batch 4 premium rebuild:
 *  - The subhead now exists (it was silently dropped) and sits in a COUNTED
 *    pill: the pill rect — not the text-only box — is what gets pushed to
 *    spec.captions, so the pill's ink is inside the measured caption area
 *    and can never steal the Google 20% tagline budget uncounted. The pill
 *    is sized from a pre-fit of the subhead at the exact box the text will
 *    be drawn in, so pill and text agree line for line.
 *  - Wordmark texture in the tile gutters (drawn before the tiles, skipped
 *    on the media layout), mixed-voice headline, panel-drifted crop anchors.
 *
 * A: subtle tinted pill, mixed voice. B (below): solid accent pill, chip.
 *
 * P3: consumes `spec.style` / `spec.colour`, falling back to defaults.
 */

type Ctx = Parameters<TemplateMeta["render"]>[0];
type Spec = Parameters<TemplateMeta["render"]>[1];

function renderGrid(ctx: Ctx, spec: Spec, alt: boolean): void {
  const { width, height, theme } = spec;
  const s = width / 1320;
  const pad = (alt ? 36 : 44) * s;

  const style = spec.style ?? DEFAULT_TYPE_STYLE;
  const colour = spec.colour ?? DEFAULT_COLOUR_STYLE;
  const headType = resolveType(style, "heading");
  const bodyType = resolveType(style, "body");
  const headColor = typeColour(colour, theme, "heading");
  const bodyColor = typeColour(colour, theme, "body");

  // Badge yield: a top-right badge shortens the copy column it would hit.
  const badge = badgeRect(spec);
  const badgeTopRight = badge !== null && spec.badge?.position === "top-right";
  const copyW = badgeTopRight && badge
    ? Math.max(width * 0.42, badge.x - pad - 24 * s)
    : width - pad * 2;

  const drift = mulberry32(panelSeed(spec, 404));
  const driftScale = Math.min(1, spec.panelIndex ?? 0);

  ctx.save();

  // Copy sits in the top band; the grid owns everything below it.
  const headBox = { x: pad, y: height * 0.045, w: copyW, h: height * 0.145 };
  const headlineText =
    style.uppercase === "headline" ? spec.headline.toUpperCase() : spec.headline;
  drawStickerLayer(ctx, spec);
  const headline = drawFitted(
    ctx,
    headlineText,
    {
      family: headType.fontFamily,
      weight: headType.fontWeight,
      fontSize: (alt ? 144 : 132) * s * style.scale,
      lineHeight: headType.lineHeight,
      letterSpacing: headType.letterSpacing,
      align: "left",
    },
    headBox,
    {
      min: 56 * s,
      max: alt ? 162 * s : 150 * s,
      maxLines: 2,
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
  const headBottom = headBox.y + headline.lines.length * headline.fontSize * headType.lineHeight;

  // COUNTED subhead pill. Pre-fit the subhead in its inner box, size the pill
  // to the fitted ink plus padding, draw the pill, then draw the text with
  // the identical fit. The caption box pushed for this block is the pill
  // rect itself (which fully contains the text box), so pill ink is counted
  // exactly once and never silently.
  let copyBottom = headBottom;
  if (spec.subhead) {
    const pillPadX = 28 * s;
    const pillPadY = 16 * s;
    const outerW = copyW;
    const innerW = Math.max(80 * s, outerW - pillPadX * 2);
    const innerH = 178 * s;
    const tracking = bodyType.letterSpacing ?? 0;
    const fontAt = (size: number) => `${bodyType.fontWeight} ${size}px ${bodyType.fontFamily}`;
    const measureAt = (size: number) => (text: string) => {
      ctx.font = fontAt(size);
      const gaps = Math.max(0, Array.from(text).length - 1);
      return ctx.measureText(text).width + tracking * gaps;
    };
    ctx.save();
    const fit = fitText(spec.subhead, innerW, innerH, { measureAt }, {
      min: 44 * s,
      max: 58 * s,
      maxLines: 2,
      lineHeight: bodyType.lineHeight,
    });
    const inkW = fit.lines.reduce((max, line) => Math.max(max, measureAt(fit.fontSize)(line)), 0);
    ctx.restore();

    const pillW = Math.min(outerW, inkW + pillPadX * 2);
    const pillH = fit.lines.length * fit.fontSize * bodyType.lineHeight + pillPadY * 2;
    const pillX = pad;
    const pillY = headBottom + 22 * s;
    const pillR = Math.min(pillH / 2, 30 * s);

    ctx.save();
    if (alt) {
      // Solid accent pill; text ink is forced to 4.5:1 against the accent.
      ctx.fillStyle = theme.accent;
      roundRect(ctx, pillX, pillY, pillW, pillH, pillR);
      ctx.fill();
    } else {
      ctx.fillStyle = withAlpha(theme.fg, 0.08);
      roundRect(ctx, pillX, pillY, pillW, pillH, pillR);
      ctx.fill();
      ctx.strokeStyle = withAlpha(theme.accent, 0.5);
      ctx.lineWidth = Math.max(1, 1.6 * s);
      roundRect(ctx, pillX, pillY, pillW, pillH, pillR);
      ctx.stroke();
      // Small accent tick at the pill's left edge, inside the counted rect.
      ctx.fillStyle = theme.accent;
      roundRect(ctx, pillX + 12 * s, pillY + pillH / 2 - 14 * s, 6 * s, 28 * s, 3 * s);
      ctx.fill();
    }
    ctx.restore();

    const subInk = alt
      ? ensureContrast(luminance(theme.accent) > 0.45 ? "#17141a" : "#ffffff", theme.accent, 4.5)
      : bodyColor;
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
      { x: pillX + pillPadX, y: pillY + pillPadY, w: innerW, h: innerH },
      {
        min: 44 * s,
        max: 58 * s,
        maxLines: 2,
        color: subInk,
        // The pill IS the caption box for this block: counted, not silent.
        onMeasure: () => {
          spec.captions?.push({ x: pillX, y: pillY, w: pillW, h: pillH });
        },
      },
    );
    copyBottom = pillY + pillH;
  }

  const gap = (alt ? 16 : 10) * s;
  const top = Math.max(height * (alt ? 0.285 : 0.27), copyBottom + 26 * s);
  const bottom = height * (alt ? 0.982 : 0.955);
  const tileW = (width - pad * 2 - gap) / 2;
  const tileH = (bottom - top - gap) / 2;

  // Wordmark texture behind the tiles: mostly covered, visible in the gutter
  // cross and margins. Skipped on the media layout.
  if (spec.layout !== "media") {
    drawWordmark(ctx, spec, { alpha: alt ? 0.13 : 0.09, centerY: top + tileH });
  }

  const shot = spec.screenshot;
  const targetAspect = tileW / tileH;
  // Four distinct crops rather than four quadrants: a tall screenshot cut into
  // quadrants puts the same centred widget in both top tiles. Zooming the
  // middle two and taking the top and bottom bands keeps each tile different.
  // Anchors drift a little per panel so a set's grids are not photocopies.
  const zooms = [1, 0.62, 0.62, 1];
  const baseAnchors = [0, 0.3, 0.42, 0.7];

  for (let i = 0; i < 4; i++) {
    const zoom = zooms[i] as number;
    const anchor = (baseAnchors[i] as number) + (drift() - 0.5) * 0.1 * driftScale;
    let sw = shot.width * zoom;
    let sh = sw / targetAspect;
    if (sh > shot.height) {
      sh = shot.height;
      sw = sh * targetAspect;
    }
    const sx = (shot.width - sw) / 2;
    const sy = Math.max(0, Math.min(shot.height - sh, anchor * (shot.height - sh)));

    const row = Math.floor(i / 2);
    const col = i % 2;
    const x = pad + col * (tileW + gap);
    const y = top + row * (tileH + gap);

    ctx.save();
    roundRect(ctx, x, y, tileW, tileH, (alt ? 22 : 18) * s);
    ctx.clip();
    ctx.fillStyle = withAlpha(theme.fg, 0.06);
    ctx.fillRect(x, y, tileW, tileH);
    ctx.drawImage(shot as unknown as CanvasImageSource, sx, sy, sw, sh, x, y, tileW, tileH);
    ctx.restore();

    roundRect(ctx, x, y, tileW, tileH, (alt ? 22 : 18) * s);
    ctx.strokeStyle = withAlpha(theme.fg, alt ? 0.16 : 0.1);
    ctx.lineWidth = Math.max(1, 1.2 * s);
    ctx.stroke();
  }

  // One accent tick per tile, like registration marks on a print sheet.
  ctx.fillStyle = theme.accent;
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 2; col++) {
      const x = pad + col * (tileW + gap);
      const y = top + row * (tileH + gap);
      ctx.fillRect(x + 14 * s, y + 14 * s, (alt ? 30 : 22) * s, (alt ? 6 : 4) * s);
    }
  }

  ctx.restore();
}

export const grid01: TemplateMeta = {
  id: "grid-01",
  name: "Grid",
  family: "minimal",
  typography: "grotesk",
  colour: "accent",
  background: "mesh",
  density: "collage",
  device: "flat",
  profiles: ["play"],
  scene: { base: (spec) => mix(spec.theme.bg, spec.theme.accent, 0.08) },
  paletteAffinity: () => 0.55,

  render(ctx, spec) {
    renderGrid(ctx, spec, false);
  },
};
