import type { TemplateMeta } from "../schema/template";
import { DEFAULT_TYPE_STYLE, DEFAULT_COLOUR_STYLE } from "../schema/style";
import { drawFitted } from "../render/text";
import { textFxFor } from "../render/text-fx";
import { resolveType, typeColour } from "../render/type";
import { deviceFrame } from "../render/frames";
import { roundRect } from "../render/canvas";
import { FONT_FRAUNCES, FONT_FRAUNCES_ITALIC, FONT_SERIF } from "../render/fonts";
import { mix } from "../render/color";
import { mulberry32 } from "../render/rng";
import { drawStickerLayer } from "../render/media/stickers";
import { drawWordmark } from "../render/wordmark";
import { captionSink, lastWord, panelSeed, paperTone } from "./util";

/**
 * "Mono" — the Stoic archetype.
 *
 * Paper ground, serif display against sans body copy, one straight device and
 * tiny rules. Single-hue discipline: premium comes from scale and space, not
 * colour noise. A keeps the centred broadsheet and bleeds the device off the
 * bottom edge; B goes left-aligned with a right-shifted, contained device and
 * the giant Fraunces wordmark carrying more of the field. The last word takes
 * a Fraunces-italic voice in an ink-tinted accent — never a raw accent word,
 * which would fail contrast on paper.
 */

function renderMono(ctx: Parameters<TemplateMeta["render"]>[0], spec: Parameters<TemplateMeta["render"]>[1], variant: "a" | "b") {
  const { width, height, profile, theme } = spec;
  const s = width / 1320;
  const play = profile === "play";
  const pad = (play ? 62 : 108) * s;
  const align: "left" | "center" = play || variant === "b" ? "left" : "center";

  const style = spec.style ?? DEFAULT_TYPE_STYLE;
  const colour = spec.colour ?? DEFAULT_COLOUR_STYLE;
  const bodyType = resolveType(style, "body");
  const ink = "#1b1a18";
  const muted = "#5b5750";
  const headColor = colour.mode === "manual" ? typeColour(colour, theme, "heading") : ink;
  const bodyColor = colour.mode === "manual" ? typeColour(colour, theme, "body") : muted;
  // Single-hue emphasis: ink leaned slightly toward the accent, so the italic
  // word stays near-ink on paper at full contrast.
  const emphasisInk = colour.mode === "manual" ? headColor : mix(ink, theme.accent, 0.2);

  ctx.save();

  // Per-panel drift on the small rules (seeded; panel 0 keeps the canonical
  // lengths) so a set breathes without changing the system.
  const drift = mulberry32(panelSeed(spec, 13));
  const driftScale = Math.min(1, spec.panelIndex ?? 0);
  const ruleScale = 1 + (drift() - 0.5) * 0.35 * driftScale;

  // A hairline at the top and a small square are the only decoration. The
  // composition then fills the vertical thirds instead of leaving a band:
  // headline in the upper third, body and rule beneath, device from the
  // midline down, quill in the quiet bottom-left corner.
  ctx.fillStyle = mix(ink, theme.accent, 0.25);
  ctx.fillRect(pad, height * 0.052, width - pad * 2, Math.max(1.5, 2 * s));
  ctx.fillStyle = theme.accent;
  roundRect(ctx, pad, height * 0.078, 13 * s, 13 * s, 2.5 * s);
  ctx.fill();

  const ruleY = height * 0.102;
  ctx.fillStyle = mix(ink, theme.accent, 0.5);
  roundRect(ctx, pad, ruleY, 54 * s * ruleScale, 3 * s, 1.5 * s);
  ctx.fill();

  // Device geometry: a single straight frame in the lower half. A bleeds it
  // ~4% of its height off the bottom; B contains it, shifted right for the
  // left-aligned broadsheet balance.
  const frameRatio = spec.frame.shell.h / spec.frame.shell.w;
  const shotAspect = spec.screenshot.height / Math.max(1, spec.screenshot.width);
  const plateW = play
    ? Math.min(width * 0.62, (height * 0.54) / Math.max(0.1, shotAspect))
    : Math.min((variant === "a" ? width * 0.7 : width * 0.62), (height * 0.58) / frameRatio);
  const plateH = play ? plateW * shotAspect : plateW * frameRatio;
  const deviceX = (width - plateW) / 2 + (variant === "b" && !play ? width * 0.05 : 0);
  const deviceY = height * 0.455 + (variant === "a" ? plateH * 0.04 : height * 0.015);

  // Giant serif wordmark behind the device (never on the media layout).
  if (spec.layout !== "media") {
    drawWordmark(ctx, spec, {
      alpha: variant === "a" ? 0.13 : 0.17,
      centerY: deviceY + plateH * 0.55,
      family: FONT_FRAUNCES,
      weight: 900,
    });
  }

  if (play) {
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.14)";
    ctx.shadowBlur = plateW * 0.04;
    ctx.shadowOffsetY = plateW * 0.014;
    ctx.fillStyle = "#f3efe7";
    roundRect(ctx, deviceX, deviceY, plateW, plateH, 26 * s);
    ctx.fill();
    ctx.restore();
    ctx.save();
    roundRect(ctx, deviceX, deviceY, plateW, plateH, 26 * s);
    ctx.clip();
    ctx.drawImage(
      spec.screenshot as unknown as CanvasImageSource,
      deviceX,
      deviceY,
      plateW,
      plateH,
    );
    ctx.restore();
  } else {
    deviceFrame(
      ctx,
      spec.frame,
      spec.screenshot,
      { x: deviceX, y: deviceY, w: plateW },
      { shadow: true, glass: true, reflection: false, tilt: 0 },
    );
  }

  drawStickerLayer(ctx, spec);

  const headBox = {
    x: pad,
    y: height * 0.115,
    w: width - pad * 2,
    h: height * 0.24,
  };
  const headlineText =
    style.uppercase === "headline" ? spec.headline.toUpperCase() : spec.headline;
  const headline = drawFitted(
    ctx,
    headlineText,
    {
      family: FONT_SERIF,
      weight: 400,
      fontSize: 192 * s * style.scale,
      lineHeight: 1.02,
      letterSpacing: -0.012 * 192 * s,
      align,
    },
    headBox,
    {
      min: 64 * s,
      max: 206 * s,
      maxLines: 2,
      color: headColor,
      fx: textFxFor(
        spec,
        {
          emphasis: lastWord(headlineText),
          emphasisFamily: FONT_FRAUNCES_ITALIC,
          emphasisColour: emphasisInk,
        },
        headColor,
      ),
      fxScale: s,
      onMeasure: captionSink(spec, headBox.x, headBox.y),
    },
  );

  const bottom = headBox.y + headline.lines.length * headline.fontSize * 1.02;
  let blockBottom = bottom;
  if (spec.subhead) {
    const subBox = {
      x: pad,
      y: Math.min(bottom + 26 * s, height * 0.35),
      w: width - pad * 2,
      h: height * 0.09,
    };
    const sub = drawFitted(
      ctx,
      spec.subhead,
      {
        family: bodyType.fontFamily,
        weight: 500,
        fontSize: 56 * s * style.scale,
        lineHeight: bodyType.lineHeight,
        letterSpacing: 0.01 * 56 * s,
        align,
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
    blockBottom = subBox.y + sub.lines.length * sub.fontSize * bodyType.lineHeight;
  }

  // A thin rule closes the type block so the gap above the device reads as
  // deliberate margin rather than a missing element. The quill anchors the
  // bottom-left corner in both variants; B lengthens the closing rule with
  // its stronger wordmark field.
  const typeRuleY = Math.min(height * 0.43, Math.max(height * 0.285, blockBottom + 34 * s));
  ctx.fillStyle = mix(ink, theme.accent, 0.4);
  roundRect(ctx, pad, typeRuleY, (variant === "b" ? 190 : 136) * s * ruleScale, 2.5 * s, 1.25 * s);
  ctx.fill();
  drawQuill(ctx, pad + 6 * s, height * 0.878, 108 * s, ink, theme.accent);

  ctx.restore();
}

export const mono01: TemplateMeta = {
  id: "mono-01",
  name: "Mono",
  family: "editorial",
  typography: "serif",
  colour: "monochrome",
  background: "grain",
  density: "hero",
  device: "straight",
  profiles: ["ios", "play"],
  scene: {
    base: (spec) => paperTone(spec.theme.accent, 0.05),
  },
  paletteAffinity(palette) {
    const light = palette.filter((c) => {
      const n = Number.parseInt(c.slice(1), 16);
      const lum =
        (((n >> 16) & 255) * 0.2126 + ((n >> 8) & 255) * 0.7152 + (n & 255) * 0.0722) / 255;
      return lum > 0.6;
    }).length;
    return 0.64 + Math.min(0.24, light * 0.06);
  },
  render(ctx, spec) {
    renderMono(ctx, spec, "a");
  },
};

/** A small vector quill: one feather, one spine, one nib. */
function drawQuill(
  ctx: Parameters<TemplateMeta["render"]>[0],
  x: number,
  y: number,
  size: number,
  ink: string,
  accent: string,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.32);
  ctx.fillStyle = mix(ink, accent, 0.12);
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.78);
  ctx.bezierCurveTo(size * 0.42, -size * 0.42, size * 0.36, size * 0.02, size * 0.06, size * 0.52);
  ctx.bezierCurveTo(-size * 0.08, size * 0.18, -size * 0.16, -size * 0.34, 0, -size * 0.78);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = accent;
  ctx.lineWidth = Math.max(1.5, size * 0.03);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-size * 0.02, -size * 0.56);
  ctx.quadraticCurveTo(size * 0.02, size * 0.06, size * 0.02, size * 0.66);
  ctx.stroke();

  // Barbs: short strokes fanning off the spine, so the mark reads as a quill
  // rather than a leaf.
  ctx.lineWidth = Math.max(1, size * 0.018);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const t = -0.42 + i * 0.19;
      const fromX = size * 0.0;
      const fromY = size * t;
      ctx.beginPath();
      ctx.moveTo(fromX, fromY);
      ctx.quadraticCurveTo(
        side * size * 0.1,
        fromY - size * 0.04,
        side * size * 0.16,
        fromY - size * 0.14,
      );
      ctx.stroke();
    }
  }

  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(-size * 0.035, size * 0.56);
  ctx.lineTo(size * 0.07, size * 0.56);
  ctx.lineTo(size * 0.018, size * 0.82);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
