import type { TemplateMeta } from "../schema/template";
import { DEFAULT_TYPE_STYLE, DEFAULT_COLOUR_STYLE } from "../schema/style";
import { drawFitted } from "../render/text";
import { textFxFor } from "../render/text-fx";
import { drawStickerLayer } from "../render/media/stickers";
import { resolveType, typeColour } from "../render/type";
import { roundRect } from "../render/canvas";
import { mix, withAlpha } from "../render/color";
import { captionSink } from "./util";

/**
 * "Grid" — Play only, collage.
 *
 * Four crops of the same screenshot in a 2×2 grid, each quadrant taken from a
 * different corner of the app. Collage templates are deliberately exempt from the
 * layout axis: the grid *is* the composition, and forcing a device band into it
 * would make it just another template.
 *
 * Cropping one screenshot four ways is what makes a collage affordable: it needs no
 * second upload and no per-slot screen picker.
 *
 * P3: consumes `spec.style` / `spec.colour`, falling back to defaults.
 */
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
    const { width, height, theme } = spec;
    const s = width / 1320;
    const pad = 44 * s;

    const style = spec.style ?? DEFAULT_TYPE_STYLE;
    const colour = spec.colour ?? DEFAULT_COLOUR_STYLE;
    const headType = resolveType(style, "heading");
    const headColor = typeColour(colour, theme, "heading");

    ctx.save();

    // Copy sits in the top band; the grid owns everything below it.
    const headBox = { x: pad, y: height * 0.045, w: width - pad * 2, h: height * 0.19 };
    const headlineText =
      style.uppercase === "headline" ? spec.headline.toUpperCase() : spec.headline;
    drawStickerLayer(ctx, spec);
    drawFitted(
      ctx,
      headlineText,
      {
        family: headType.fontFamily,
        weight: headType.fontWeight,
        fontSize: 96 * s * style.scale,
        lineHeight: headType.lineHeight,
        letterSpacing: headType.letterSpacing,
        align: "left",
      },
      headBox,
      {
        min: 44 * s,
        max: 108 * s,
        maxLines: 2,
        color: headColor,
        fx: textFxFor(spec, null, headColor),
        fxScale: s,
        onMeasure: captionSink(spec, headBox.x, headBox.y),
      },
    );

    const gap = 10 * s;
    const top = height * 0.27;
    const bottom = height * 0.955;
    const tileW = (width - pad * 2 - gap) / 2;
    const tileH = (bottom - top - gap) / 2;

    const shot = spec.screenshot;
    const targetAspect = tileW / tileH;
    // Four distinct crops rather than four quadrants: a tall screenshot cut into
    // quadrants puts the same centred widget in both top tiles. Zooming the middle
    // two and taking the top and bottom bands keeps each tile different.
    const zooms = [1, 0.62, 0.62, 1];
    const anchors = [0, 0.3, 0.42, 0.7];

    for (let i = 0; i < 4; i++) {
      const zoom = zooms[i] as number;
      const anchor = anchors[i] as number;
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
      roundRect(ctx, x, y, tileW, tileH, 18 * s);
      ctx.clip();
      ctx.fillStyle = withAlpha(theme.fg, 0.06);
      ctx.fillRect(x, y, tileW, tileH);
      ctx.drawImage(shot as unknown as CanvasImageSource, sx, sy, sw, sh, x, y, tileW, tileH);
      ctx.restore();

      roundRect(ctx, x, y, tileW, tileH, 18 * s);
      ctx.strokeStyle = withAlpha(theme.fg, 0.1);
      ctx.lineWidth = Math.max(1, 1.2 * s);
      ctx.stroke();
    }

    // One accent tick per tile, like registration marks on a print sheet.
    ctx.fillStyle = theme.accent;
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 2; col++) {
        const x = pad + col * (tileW + gap);
        const y = top + row * (tileH + gap);
        ctx.fillRect(x + 14 * s, y + 14 * s, 22 * s, 4 * s);
      }
    }

    ctx.restore();
  },
};
