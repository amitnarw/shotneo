import type { TemplateMeta } from "../schema/template";
import { DEFAULT_TYPE_STYLE, DEFAULT_COLOUR_STYLE } from "../schema/style";
import { drawFitted } from "../render/text";
import { textFxFor } from "../render/text-fx";
import { resolveType, typeColour } from "../render/type";
import { deviceFrame, drawFlat } from "../render/frames";
import { FONT_FRAUNCES_ITALIC } from "../render/fonts";
import { mix, withAlpha } from "../render/color";
import { mulberry32 } from "../render/rng";
import { drawSticker, drawStickerLayer } from "../render/media/stickers";
import { drawWordmark } from "../render/wordmark";
import type { StickerSetting } from "../schema/media";
import { captionSink, lastWord, panelSeed } from "./util";

/**
 * "Sticker" — the Promova archetype. Reference template for the per-word
 * sticker-chip system (`drawLine` chip plate): this is the template the chip
 * was designed on, so it stays chip-forward.
 *
 * A (registered): the last word rides a rotated, palette-tinted sticker chip
 * (white keyline + shadow, ink chosen by chip luminance in `drawLine`), over
 * the light paper ground with the giant wordmark behind the device. The
 * default glyph cluster drifts slightly per panel (`panelSeed`) so a set
 * feels placed, not photocopied; panel 0 keeps the canonical cluster.
 * B (preview): mixed-voice-led instead — full-line highlight slab with the
 * last word in serif italic on ink (never accent-on-slab), contained device.
 */

const DEFAULT_CLUSTER: Array<Pick<StickerSetting, "glyph" | "x" | "y" | "size" | "rotate">> = [
  { glyph: "star", x: 0.91, y: 0.1, size: 0.1, rotate: 12 },
  { glyph: "sparkle", x: 0.09, y: 0.41, size: 0.09, rotate: -10 },
  { glyph: "squiggle", x: 0.1, y: 0.87, size: 0.15, rotate: -6 },
  { glyph: "confetti-cluster", x: 0.92, y: 0.66, size: 0.11, rotate: 8 },
];

function renderSticker(ctx: Parameters<TemplateMeta["render"]>[0], spec: Parameters<TemplateMeta["render"]>[1], variant: "a" | "b") {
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
  // A bleeds the device ~7% of its height off the bottom edge; B contains it.
  const deviceW = (play ? 0.58 : 0.64) * width;
  const shellH = deviceW * (spec.frame.shell.h / spec.frame.shell.w);
  const shotAspect = spec.screenshot.height / Math.max(1, spec.screenshot.width);
  const plateW = play ? 0.58 * width : deviceW;
  const plateH = play ? plateW * shotAspect : shellH;
  const deviceX = (width - plateW) / 2;
  const bleed = variant === "a" ? plateH * 0.07 : 0;
  const deviceY = height - plateH + height * 0.02 + bleed;

  // Giant wordmark behind the device (never on the full-bleed media layout).
  // On this light ground it reads only when the theme ink pole is dark; the
  // layer is alpha-whispered either way, so a dark theme just goes quiet.
  if (spec.layout !== "media") {
    drawWordmark(ctx, spec, {
      alpha: variant === "a" ? 0.14 : 0.1,
      centerY: deviceY + plateH * 0.55,
    });
  }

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
  // The default cluster drifts a few percent per panel (seeded, panel 0 exact).
  if (spec.stickers && spec.stickers.length > 0) {
    drawStickerLayer(ctx, spec);
  } else {
    const drift = mulberry32(panelSeed(spec, 71));
    const driftScale = Math.min(1, spec.panelIndex ?? 0);
    for (const sticker of DEFAULT_CLUSTER) {
      drawSticker(
        ctx,
        {
          ...sticker,
          x: sticker.x + (drift() - 0.5) * 0.03 * driftScale,
          y: sticker.y + (drift() - 0.5) * 0.02 * driftScale,
          rotate: sticker.rotate + (drift() - 0.5) * 10 * driftScale,
          colour: null,
          stickerStyle: true,
        },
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
      fontSize: 168 * s * style.scale,
      lineHeight: headType.lineHeight,
      letterSpacing: headType.letterSpacing,
      align: "left",
    },
    headBox,
    {
      min: 64 * s,
      max: play ? 172 * s : 200 * s,
      maxLines: 2,
      color: headColor,
      // A: chip-forward — last word on a rotated accent chip. B: mixed voice —
      // highlight slab with a serif-italic last word kept in ink so it never
      // disappears into its own slab. User fx still wins over both defaults.
      fx: textFxFor(
        spec,
        variant === "a"
          ? { emphasis: lastWord(headlineText), chip: true, chipRotate: -5 }
          : {
              highlight: true,
              highlightColour: theme.accent,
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
    const subBox = { x: pad, y: bottom + 18 * s, w: headBox.w * 0.78, h: height * 0.09 };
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
    renderSticker(ctx, spec, "a");
  },
};
