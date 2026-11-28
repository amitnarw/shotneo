import type { TemplateMeta } from "../schema/template";
import { drawFlat } from "../render/frames";
import { drawFitted } from "../render/text";
import { FONT_SERIF, FONT_TEXT } from "../render/fonts";
import { luminance, mix } from "../render/color";

/**
 * "Masthead" — the editorial one.
 *
 * A serif headline, hairline rules and a photo-plate screenshot that bleeds off
 * the bottom. This is the template that makes an app look considered rather
 * than marketed, and it is the reason a serif is bundled at all.
 */
export const editorial01: TemplateMeta = {
  id: "editorial-01",
  name: "Masthead",
  family: "editorial",
  typography: "serif",
  colour: "duotone",
  background: "solid",
  density: "caption",
  device: "flat",
  profiles: ["ios", "play"],
  paletteAffinity(palette) {
    // Reads best with light, low-saturation palettes.
    const light = palette.filter((c) => luminance(c) > 0.6).length;
    return 0.55 + Math.min(0.3, light * 0.1);
  },

  render(ctx, spec) {
    const { width, height, profile, theme } = spec;
    const s = width / 1320;
    const pad = (profile === "play" ? 64 : 96) * s;
    const paper = mix("#fbfaf6", theme.accent, 0.05);
    const ink = "#161514";
    const rule = mix(ink, paper, 0.72);

    ctx.save();
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, width, height);

    // Masthead rule with a small caps kicker.
    const ruleY = (profile === "play" ? 96 : 132) * s;
    ctx.fillStyle = rule;
    ctx.fillRect(pad, ruleY, width - pad * 2, Math.max(1, 2 * s));

    drawFitted(
      ctx,
      "A BETTER WAY",
      { family: FONT_TEXT, weight: 600, fontSize: 24, lineHeight: 1.2, align: "left" },
      { x: pad, y: ruleY + 22 * s, w: (width - pad * 2) * 0.6, h: 44 * s },
      { min: 16 * s, max: 26 * s, maxLines: 1, color: mix(ink, paper, 0.35) },
    );

    drawFitted(
      ctx,
      "01",
      { family: FONT_TEXT, weight: 600, fontSize: 24, lineHeight: 1.2, align: "right" },
      { x: width - pad - 120 * s, y: ruleY + 22 * s, w: 120 * s, h: 44 * s },
      { min: 16 * s, max: 26 * s, maxLines: 1, color: mix(ink, paper, 0.35) },
    );

    const headlineTop = ruleY + (profile === "play" ? 96 : 150) * s;

    const headline = drawFitted(
      ctx,
      spec.headline,
      { family: FONT_SERIF, weight: 400, fontSize: 200, lineHeight: 0.98, align: "left" },
      { x: pad, y: headlineTop, w: width - pad * 2, h: 480 * s },
      { min: 84 * s, max: 206 * s, maxLines: 2, color: ink },
    );

    const headlineBottom = headlineTop + headline.lines.length * headline.fontSize * 0.98;
    let blockBottom = headlineBottom;

    if (spec.subhead) {
      const subheadTop = headlineBottom + 30 * s;
      const sub = drawFitted(
        ctx,
        spec.subhead,
        { family: FONT_TEXT, weight: 400, fontSize: 38, lineHeight: 1.5, align: "left" },
        { x: pad, y: subheadTop, w: (width - pad * 2) * 0.86, h: 160 * s },
        { min: 26 * s, max: 40 * s, maxLines: 2, color: mix(ink, paper, 0.32) },
      );
      blockBottom = subheadTop + sub.lines.length * sub.fontSize * 1.5;
    }

    // The plate sits directly under the text block and runs off the bottom of the
    // canvas, so there is no dead band between copy and image.
    const plateTop = blockBottom + 70 * s;
    drawFlat(
      ctx,
      spec.screenshot,
      {
        x: pad,
        y: plateTop,
        w: width - pad * 2,
        h: height - plateTop + 60 * s,
        radius: 6 * s,
      },
      { shadow: false },
    );

    // Hairline above the plate, in the ink colour rather than white.
    ctx.fillStyle = rule;
    ctx.fillRect(pad, plateTop - 18 * s, width - pad * 2, Math.max(1, 1.5 * s));

    ctx.restore();
  },
};
