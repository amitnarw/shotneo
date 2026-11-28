import type { TemplateMeta } from "../schema/template";
import { drawFlat, drawDevice } from "../render/frames";
import { drawFitted } from "../render/text";
import { FONT_TEXT } from "../render/fonts";
import { accentGlow } from "../render/theme";
import { roundRect } from "../render/canvas";

/**
 * "Air" — the minimal baseline.
 *
 * Left-aligned, generous whitespace, one accent rule, the device as the only
 * focal point. Deliberately restrained: this is the template that must never
 * look wrong regardless of what the app's screenshots contain.
 */
export const minimal01: TemplateMeta = {
  id: "minimal-01",
  name: "Air",
  family: "minimal",
  typography: "grotesk",
  colour: "accent",
  background: "solid",
  density: "hero",
  device: "straight",
  profiles: ["ios", "play"],
  paletteAffinity: () => 0.75,

  render(ctx, spec) {
    const { width, height, profile, theme } = spec;
    const s = width / 1320;

    ctx.save();
    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, width, height);

    if (profile === "play") {
      renderPlay(ctx, spec, s);
      ctx.restore();
      return;
    }

    // Soft accent glow behind the device.
    const glowCx = width / 2;
    const glowCy = height * 0.68;
    const glow = ctx.createRadialGradient(glowCx, glowCy, 0, glowCx, glowCy, width * 0.62);
    glow.addColorStop(0, accentGlow(theme, 0.24));
    glow.addColorStop(1, accentGlow(theme, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);

    // Accent rule.
    ctx.fillStyle = theme.accent;
    roundRect(ctx, 96 * s, 196 * s, 92 * s, 8 * s, 4 * s);
    ctx.fill();

    // Headline.
    const headline = drawFitted(
      ctx,
      spec.headline,
      { family: FONT_TEXT, weight: 800, fontSize: 120, lineHeight: 1.04, align: "left" },
      { x: 96 * s, y: 252 * s, w: 1128 * s, h: 360 * s },
      { min: 56 * s, max: 172 * s, maxLines: 2, color: theme.fg },
    );

    // Subhead sits directly under the measured headline, so a short headline
    // does not leave a hole in the layout.
    const headlineBottom = 252 * s + headline.lines.length * headline.fontSize * 1.04;
    if (spec.subhead) {
      drawFitted(
        ctx,
        spec.subhead,
        { family: FONT_TEXT, weight: 400, fontSize: 44, lineHeight: 1.4, align: "left" },
        { x: 96 * s, y: headlineBottom + 34 * s, w: 1000 * s, h: 132 * s },
        { min: 34 * s, max: 48 * s, maxLines: 2, color: theme.muted },
      );
    }

    // Device, anchored from the bottom so any canvas height works.
    const deviceW = 800 * s;
    const shellH = (deviceW * spec.frame.shell.h) / spec.frame.shell.w;
    const deviceY = height - 168 * s - shellH;

    drawDevice(
      ctx,
      spec.frame,
      spec.screenshot,
      { x: (width - deviceW) / 2, y: deviceY, w: deviceW },
      { shadow: true, tilt: 0 },
    );

    ctx.restore();
  },
};

function renderPlay(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  spec: Parameters<TemplateMeta["render"]>[1],
  s: number,
): void {
  const { width, height, theme } = spec;
  const pad = 48 * s;

  // Caption band is ~16% of a 9:16 canvas, under Play's 20% guidance.
  const headline = drawFitted(
    ctx,
    spec.headline,
    { family: FONT_TEXT, weight: 800, fontSize: 96, lineHeight: 1.06, align: "left" },
    { x: pad, y: 96 * s, w: width - pad * 2, h: 300 * s },
    { min: 48 * s, max: 108 * s, maxLines: 2, color: theme.fg },
  );

  const ruleY = 96 * s + headline.lines.length * headline.fontSize * 1.06 + 28 * s;

  ctx.fillStyle = theme.accent;
  roundRect(ctx, pad, ruleY, 80 * s, 6 * s, 3 * s);
  ctx.fill();

  // Flat crop: no bezel, which is what Play asks for.
  drawFlat(
    ctx,
    spec.screenshot,
    {
      x: pad,
      y: ruleY + 44 * s,
      w: width - pad * 2,
      h: height - (ruleY + 44 * s) - 48 * s,
      radius: 28 * s,
    },
    { shadow: false },
  );
}
