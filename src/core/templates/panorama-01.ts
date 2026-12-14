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
import { mix, withAlpha } from "../render/color";
import { mulberry32 } from "../render/rng";
import { drawStickerLayer } from "../render/media/stickers";
import { captionSink, lastWord, panelSeed } from "./util";

/**
 * "Panorama" — built for seamless sets.
 *
 * The shared backdrop slice is painted by the pipeline before the template, so
 * the panel only adds scrims, a small device and per-panel type. With no
 * backdrop (or with seamless off) the template paints its own gradient
 * horizon, which keeps it usable as a normal single panel.
 *
 * Batch 4 premium rebuild — set continuity is the whole point of this
 * template, so everything that must join across panels is authored in SET
 * coordinates and sliced per panel:
 *  - the fallback sky (sun, halo, both ridges) is placed in whole-set space
 *    (global x = fraction * slicedWidth, then offset by -panelIndex*width),
 *    so a stitched set shows ONE horizon, not the same sun repeated;
 *  - the giant wordmark is sliced by drawWordmark via panelIndex/panelCount
 *    (sized for the whole set width, offset per panel), so the joined set
 *    reads as one continuous word — verified by rendering panels 0..2 and
 *    stitching them side by side (out/variants/batch4/panorama-stitched.png);
 *  - set-global jitter derives from spec.seed ONLY (identical on every
 *    panel). panelSeed drives only the per-panel device tilt, which is a
 *    separate object on each panel and may vary without breaking the join.
 *
 * Warp decision (deliberately deferred, see REPORT): a yaw strip-slice warp
 * of the device was considered and rejected for this batch. Strip-slicing
 * the screenshot is Canvas2D-parity-safe, but it cannot warp the device
 * shell with it — the result is a bent screen inside a straight shell, i.e.
 * mush at thumbnail size — and panorama panels by definition carry set
 * slots 1-3, which the compliance research reserves for straight, app-in-
 * use presentation. Bleed + continuous composition ships instead.
 *
 * A: mixed-voice headline, wordmark alpha 0.14, sun centred in the set.
 * B (below): chip headline, stronger wordmark, sun off-centre, bigger bleed.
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
  sliced: boolean,
): void {
  if (spec.layout === "media") return;
  const previous = spec.theme;
  spec.theme = { ...previous, fg: ink };
  try {
    drawWordmark(ctx, spec, { alpha, centerY, sliced });
  } finally {
    spec.theme = previous;
  }
}

/** Ridge polyline in set-global fractions, sheared into this panel's space. */
function ridgePath(
  ctx: Ctx,
  slicedWidth: number,
  offsetX: number,
  height: number,
  yFracs: readonly number[],
  jitterAmt: number,
  rng: () => number,
): void {
  const xs = [0, 0.12, 0.26, 0.41, 0.55, 0.7, 0.84, 1] as const;
  ctx.beginPath();
  for (let i = 0; i < xs.length; i++) {
    const gx = (xs[i] as number) * slicedWidth + offsetX;
    const gy = ((yFracs[i] as number) + (rng() - 0.5) * jitterAmt) * height;
    if (i === 0) ctx.moveTo(gx, gy);
    else ctx.lineTo(gx, gy);
  }
  ctx.lineTo(slicedWidth + offsetX, height);
  ctx.lineTo(offsetX, height);
  ctx.closePath();
}

function renderPanorama(ctx: Ctx, spec: Spec, alt: boolean): void {
  const { width, height, profile, theme } = spec;
  const s = width / 1320;
  const play = profile === "play";
  const pad = (play ? 50 : 82) * s;
  const index = spec.panelIndex ?? 0;
  const count = Math.max(1, spec.panelCount ?? 1);
  const slicedWidth = width * count;
  const offsetX = -index * width;

  const style = spec.style ?? DEFAULT_TYPE_STYLE;
  const colour = spec.colour ?? DEFAULT_COLOUR_STYLE;
  const headType = resolveType(style, "heading");
  const bodyType = resolveType(style, "body");

  const mediaGround = Boolean(spec.backdrop || spec.panorama);
  const headColor =
    colour.mode === "manual" ? typeColour(colour, theme, "heading") : mediaGround ? "#ffffff" : "#f7f3ea";
  const bodyColor =
    colour.mode === "manual"
      ? typeColour(colour, theme, "body")
      : mediaGround
        ? "rgba(255,255,255,0.9)"
        : "rgba(247,243,234,0.82)";

  // Badge yield: a top-right badge owns the panel-dot corner.
  const badge = badgeRect(spec);
  const yieldTopRight = badge !== null && spec.badge?.position === "top-right";

  ctx.save();

  if (!spec.background && !mediaGround) {
    // Vertical wash: identical on every panel, therefore continuous by
    // construction when panels are joined.
    const wash = ctx.createLinearGradient(0, 0, 0, height);
    wash.addColorStop(0, mix("#151a33", theme.accent, 0.24));
    wash.addColorStop(0.5, mix("#3a3454", theme.accent, 0.16));
    wash.addColorStop(0.74, "#b87963");
    wash.addColorStop(1, "#16141f");
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, width, height);

    // Sun + halo + ridges in SET coordinates. The rng is seeded from
    // spec.seed alone (same sequence on every panel) so the horizon joins.
    const setRng = mulberry32(spec.seed + 777);
    const sunGlobalX = slicedWidth * (alt ? 0.62 : 0.5) + (setRng() - 0.5) * slicedWidth * 0.02;
    const sunLocalX = sunGlobalX + offsetX;
    const sunY = height * 0.55;
    const haloR = Math.max(width * 0.55, slicedWidth * 0.18);
    const halo = ctx.createRadialGradient(sunLocalX, sunY, 0, sunLocalX, sunY, haloR);
    halo.addColorStop(0, "rgba(255,236,196,0.82)");
    halo.addColorStop(1, "rgba(255,220,170,0)");
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, width, height * 0.78);
    ctx.beginPath();
    ctx.arc(sunLocalX, sunY, width * 0.045, 0, Math.PI * 2);
    ctx.fillStyle = "#fff4d6";
    ctx.fill();

    // Back ridge, then front ridge — one horizon across the whole set.
    ctx.fillStyle = "rgba(58,50,80,0.9)";
    ridgePath(ctx, slicedWidth, offsetX, height, [0.7, 0.675, 0.705, 0.665, 0.7, 0.675, 0.705, 0.685], 0.01, setRng);
    ctx.fill();
    ctx.fillStyle = "rgba(14,13,20,0.92)";
    ridgePath(ctx, slicedWidth, offsetX, height, [0.79, 0.765, 0.795, 0.755, 0.79, 0.765, 0.795, 0.775], 0.01, setRng);
    ctx.fill();
  }

  // Top and bottom scrims: white type at the top, the small device at the
  // bottom, both guaranteed legible over an unknown panorama frame.
  const top = ctx.createLinearGradient(0, 0, 0, height * 0.45);
  top.addColorStop(0, "rgba(8,7,12,0.64)");
  top.addColorStop(0.55, "rgba(8,7,12,0.2)");
  top.addColorStop(1, "rgba(8,7,12,0)");
  ctx.fillStyle = top;
  ctx.fillRect(0, 0, width, height * 0.45);

  const bottomScrim = ctx.createLinearGradient(0, height * 0.72, 0, height);
  bottomScrim.addColorStop(0, "rgba(8,7,12,0)");
  bottomScrim.addColorStop(1, "rgba(8,7,12,0.55)");
  ctx.fillStyle = bottomScrim;
  ctx.fillRect(0, height * 0.72, width, height * 0.28);

  // THE set-sliced wordmark: sized for slicedWidth and offset by
  // panelIndex*width inside drawWordmark, so panels join into one word.
  // White ink over the scrims; behind the device, above the sky.
  drawWordmarkInk(
    ctx,
    spec,
    "#ffffff",
    alt ? 0.2 : 0.14,
    height * (alt ? 0.5 : 0.46),
    count > 1,
  );

  // Panel dots: a set-position mark, not copy. They make a panorama sheet
  // read left-to-right without adding a caption to each panel. Hidden when
  // a top-right badge owns that corner.
  if (count > 1 && !yieldTopRight) {
    const dotY = height * 0.038;
    const gap = 30 * s;
    const start = width - pad - (count - 1) * gap;
    for (let i = 0; i < count; i++) {
      ctx.beginPath();
      ctx.arc(start + i * gap, dotY, 7 * s, 0, Math.PI * 2);
      ctx.fillStyle =
        i === Math.min(count - 1, Math.max(0, index))
          ? withAlpha(theme.accent, 1)
          : withAlpha("#ffffff", 0.45);
      ctx.fill();
    }
  }

  // Device, lower-right, bleeding off the bottom edge. Its tilt drifts by
  // panelSeed (a per-panel object); its position is identical per panel so
  // the stitched set has one rhythm.
  const deviceW = width * (play ? (alt ? 0.4 : 0.38) : alt ? 0.46 : 0.4);
  const shellH = deviceW * (spec.frame.shell.h / spec.frame.shell.w);
  const shotAspect = spec.screenshot.height / Math.max(1, spec.screenshot.width);
  const plateH = play ? deviceW * shotAspect : shellH;
  const deviceX = width * 0.56;
  const deviceY = height - plateH * (alt ? 0.72 : 0.82);
  const panelRng = mulberry32(panelSeed(spec, 406));
  const tiltDrift = (panelRng() - 0.5) * 0.02 * Math.min(1, index);

  if (play) {
    drawFlat(
      ctx,
      spec.screenshot,
      { x: deviceX, y: deviceY, w: deviceW, h: plateH, radius: 32 * s },
      { shadow: true },
    );
  } else {
    deviceFrame(
      ctx,
      spec.frame,
      spec.screenshot,
      { x: deviceX, y: deviceY, w: deviceW },
      { shadow: true, glass: true, reflection: false, tilt: (alt ? 0.07 : 0.05) + tiltDrift },
    );
  }

  drawStickerLayer(ctx, spec);

  // Type at the top. The copy column stops short of the device.
  ctx.fillStyle = withAlpha(theme.accent, 0.95);
  roundRect(ctx, pad, height * 0.062, 78 * s, 6 * s, 3 * s);
  ctx.fill();

  const headBox = {
    x: pad,
    y: height * 0.078,
    w: width * (play ? 0.84 : 0.7),
    h: height * 0.21,
  };
  const headlineText =
    style.uppercase === "headline" ? spec.headline.toUpperCase() : spec.headline;
  const headline = drawFitted(
    ctx,
    headlineText,
    {
      family: headType.fontFamily,
      weight: headType.fontWeight,
      fontSize: 150 * s * style.scale,
      lineHeight: headType.lineHeight,
      letterSpacing: headType.letterSpacing,
      align: "left",
    },
    headBox,
    {
      min: 58 * s,
      max: 166 * s,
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
    const subBox = { x: pad, y: bottom + 18 * s, w: width * 0.62, h: height * 0.065 };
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

export const panorama01: TemplateMeta = {
  id: "panorama-01",
  name: "Panorama",
  family: "editorial",
  typography: "grotesk",
  colour: "full",
  background: "mesh",
  density: "hero",
  device: "tilt3d",
  profiles: ["ios", "play"],
  scene: {
    base: (spec) => mix("#11131f", spec.theme.accent, 0.2),
  },
  paletteAffinity(palette) {
    const cool = palette.filter((c) => {
      const n = Number.parseInt(c.slice(1), 16);
      const r = (n >> 16) & 255;
      const b = n & 255;
      return b >= r;
    }).length;
    return 0.56 + Math.min(0.32, cool * 0.065);
  },

  render(ctx, spec) {
    renderPanorama(ctx, spec, false);
  },
};
