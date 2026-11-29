import type { TemplateMeta } from "../schema/template";
import { DEFAULT_TYPE_STYLE, DEFAULT_COLOUR_STYLE } from "../schema/style";
import { drawFitted } from "../render/text";
import { textFxFor } from "../render/text-fx";
import { resolveType, typeColour } from "../render/type";
import { deviceFrame, drawFlat } from "../render/frames";
import { mix, withAlpha } from "../render/color";
import { drawSticker, drawStickerLayer } from "../render/media/stickers";
import type { StickerSetting } from "../schema/media";
import { captionSink } from "./util";

/**
 * "Sticker" — the Promova archetype.
 *
 * Flat bright ground, very large type with highlight slabs, and a device with a
 * loose cluster of vector stickers around it. Highlight is on by default because
 * it is the template's identity; a user who switches it off gets plain type. The
 * default cluster only appears when the panel has no stickers of its own.
 */

const DEFAULT_CLUSTER: Array<Pick<StickerSetting, "glyph" | "x" | "y" | "size" | "rotate">> = [
  { glyph: "star", x: 0.91, y: 0.17, size: 0.11, rotate: 12 },
  { glyph: "sparkle", x: 0.09, y: 0.41, size: 0.08, rotate: -10 },
  { glyph: "squiggle", x: 0.1, y: 0.87, size: 0.14, rotate: -6 },
  { glyph: "confetti-cluster", x: 0.92, y: 0.66, size: 0.1, rotate: 8 },
];

export const sticker01: TemplateMeta = {
  id: "sticker-01",
  name: "Sticker",
  family: "playful",
  typography: "rounded",
  colour: "accent",
  background: "solid",
  density: "hero",
  device: "straight",
  profiles: ["ios", "play"],
  scene: {
    base: (spec) => mix("#fff8ef", spec.theme.accent, 0.2),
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
    const pad = (play ? 50 : 84) * s;

    const style = spec.style ?? DEFAULT_TYPE_STYLE;
    const colour = spec.colour ?? DEFAULT_COLOUR_STYLE;
    const headType = resolveType(style, "heading");
    const bodyType = resolveType(style, "body");
    const ink = "#191521";
    const headColor = colour.mode === "manual" ? typeColour(colour, theme, "heading") : ink;
    const bodyColor = colour.mode === "manual" ? typeColour(colour, theme, "body") : "#5a5264";

    ctx.save();

    // A soft accent glow gives the flat ground depth without adding a shape.
    const disc = ctx.createRadialGradient(
      width * 0.82,
      height * 0.2,
      0,
      width * 0.82,
      height * 0.2,
      width * 0.72,
    );
    disc.addColorStop(0, withAlpha(theme.accent, 0.3));
    disc.addColorStop(1, withAlpha(theme.accent, 0));
    ctx.fillStyle = disc;
    ctx.fillRect(0, 0, width, height);

    // Device geometry. A large device keeps the lower two thirds full; the
    // default sticker cluster lives on the outer edges, clear of the UI.
    const deviceW = (play ? 0.58 : 0.64) * width;
    const shellH = deviceW * (spec.frame.shell.h / spec.frame.shell.w);
    const shotAspect = spec.screenshot.height / Math.max(1, spec.screenshot.width);
    const plateW = play ? 0.58 * width : deviceW;
    const plateH = play ? plateW * shotAspect : shellH;
    const deviceX = (width - plateW) / 2;
    const deviceY = height - plateH + height * 0.02;

    if (play) {
      drawFlat(
        ctx,
        spec.screenshot,
        { x: deviceX, y: deviceY, w: plateW, h: plateH, radius: 36 * s },
        { shadow: true },
      );
    } else {
      deviceFrame(
        ctx,
        spec.frame,
        spec.screenshot,
        { x: deviceX, y: deviceY, w: plateW },
        { shadow: true, glass: true, reflection: false, tilt: 0.018 },
      );
    }

    // User stickers replace the default cluster; both sit over the device edge.
    if (spec.stickers && spec.stickers.length > 0) {
      drawStickerLayer(ctx, spec);
    } else {
      for (const sticker of DEFAULT_CLUSTER) {
        drawSticker(
          ctx,
          { ...sticker, colour: null, stickerStyle: true },
          { width, height, accent: theme.accent, paper: "#ffffff" },
        );
      }
    }

    const headBox = {
      x: pad,
      y: height * 0.07,
      w: width - pad * 2,
      h: height * 0.27,
    };
    const headlineText =
      style.uppercase === "headline" ? spec.headline.toUpperCase() : spec.headline;
    const headline = drawFitted(
      ctx,
      headlineText,
      {
        family: headType.fontFamily,
        weight: headType.fontWeight,
        fontSize: 156 * s * style.scale,
        lineHeight: headType.lineHeight,
        letterSpacing: headType.letterSpacing,
        align: "left",
      },
      headBox,
      {
        min: 58 * s,
        max: play ? 172 * s : 200 * s,
        maxLines: play ? 2 : 3,
        color: headColor,
        fx: textFxFor(
          spec,
          {
            highlight: true,
            // The slab is the app's accent, contrast-repaired against this
            // template's dark ink in `fillColours`.
            highlightColour: theme.accent,
          },
          headColor,
        ),
        fxScale: s,
        onMeasure: captionSink(spec, headBox.x, headBox.y),
      },
    );

    const bottom = headBox.y + headline.lines.length * headline.fontSize * headType.lineHeight;
    if (spec.subhead) {
      const subBox = { x: pad, y: bottom + 18 * s, w: headBox.w * 0.7, h: height * 0.08 };
      drawFitted(
        ctx,
        spec.subhead,
        {
          family: bodyType.fontFamily,
          weight: bodyType.fontWeight,
          fontSize: 34 * s * style.scale,
          lineHeight: bodyType.lineHeight,
          letterSpacing: bodyType.letterSpacing,
          align: "left",
        },
        subBox,
        {
          min: 22 * s,
          max: 40 * s,
          maxLines: 2,
          color: bodyColor,
          onMeasure: captionSink(spec, subBox.x, subBox.y),
        },
      );
    }

    ctx.restore();
  },
};
