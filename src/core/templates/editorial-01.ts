import type { TemplateMeta } from "../schema/template";
import { DEFAULT_TYPE_STYLE, DEFAULT_COLOUR_STYLE } from "../schema/style";
import { drawFitted } from "../render/text";
import { textFxFor } from "../render/text-fx";
import { drawStickerLayer } from "../render/media/stickers";
import { drawWordmark } from "../render/wordmark";
import { drawFlat } from "../render/frames";
import { resolveType, typeColour } from "../render/type";
import { FONT_FRAUNCES, FONT_FRAUNCES_ITALIC, FONT_SERIF } from "../render/fonts";
import { luminance, mix } from "../render/color";
import { renderLayout } from "../render/layouts";
import { captionSink, lastWord } from "./util";

/**
 * "Masthead" — the editorial one.
 *
 * A serif headline, a hairline masthead and a full-width photo plate. This is the
 * template that makes an app look considered rather than marketed, and it is the
 * reason a serif is bundled at all.
 *
 * It is the one template that always uses plates rather than a device shell: the
 * editorial voice comes from the flat image, not from hardware. The masthead is
 * rules only — no invented kicker or issue number, because those would be printed
 * on a real app's listing.
 *
 * P3: consumes `spec.style` / `spec.colour`, falling back to defaults.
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
  scene: { base: (spec) => mix("#fbfaf6", spec.theme.accent, 0.05) },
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

    const style = spec.style ?? DEFAULT_TYPE_STYLE;
    const colour = spec.colour ?? DEFAULT_COLOUR_STYLE;
    const headType = resolveType(style, "heading");
    const bodyType = resolveType(style, "body");
    const headColor = typeColour(colour, theme, "heading");
    const bodyColor = typeColour(colour, theme, "body");

    ctx.save();

    const geometry = renderLayout(
      ctx,
      {
        kind: spec.layout ?? "hero",
        width,
        height,
        profile,
        frame: spec.frame,
        screenshot: spec.screenshot,
        scale: s,
        pad,
        align: style.align,
        deviceScale: 0.845,
        radius: 6 * s,
        shadow: false,
        mediaStyle: "plate",
        scrim: paper,
      },
      (g) => {
        // Giant serif wordmark behind the plate (Batch 1), whisper contrast.
        if (g.media && g.kind !== "media") {
          drawWordmark(ctx, spec, {
            alpha: 0.1,
            centerY: g.media.y + g.media.h * 0.55,
            family: FONT_FRAUNCES,
            weight: 900,
          });
        }
        // Masthead rule.
        const ruleY = (profile === "play" ? 84 : 120) * s;
        ctx.fillStyle = rule;
        ctx.fillRect(pad, ruleY, width - pad * 2, Math.max(1, 2 * s));

        const headlineText =
          style.uppercase === "headline" ? spec.headline.toUpperCase() : spec.headline;
        drawStickerLayer(ctx, spec);
        const headline = drawFitted(
          ctx,
          headlineText,
          {
            family: style.headingFamily === "Instrument Serif" ? FONT_SERIF : headType.fontFamily,
            weight: headType.fontWeight,
            fontSize: 200 * s * style.scale,
            lineHeight: headType.lineHeight,
            letterSpacing: headType.letterSpacing,
            align: g.align,
          },
          g.head,
          {
            min: 64 * s,
            max: 206 * s,
            maxLines: 2,
            color: headColor,
            fx: textFxFor(
              spec,
              { emphasis: lastWord(headlineText), emphasisFamily: FONT_FRAUNCES_ITALIC },
              headColor,
            ),
            fxScale: s,
            onMeasure: captionSink(spec, g.head.x, g.head.y),
          },
        );
        const bottom = g.head.y + headline.lines.length * headline.fontSize * 0.98;

        if (!spec.subhead) return bottom;

        const subheadTop = bottom + 28 * s;
        const sub = drawFitted(
          ctx,
          spec.subhead,
          {
            family: bodyType.fontFamily,
            weight: bodyType.fontWeight,
            fontSize: 56 * s * style.scale,
            lineHeight: bodyType.lineHeight,
            letterSpacing: bodyType.letterSpacing,
            align: g.align,
          },
          { x: g.head.x, y: subheadTop, w: g.head.w * 0.94, h: 160 * s },
          { min: 38 * s, max: 58 * s, maxLines: 2, color: bodyColor },
        );
        return subheadTop + sub.lines.length * sub.fontSize * 1.5;
      },
    );

    // Hairline above the plate, in ink rather than white. Drawn after the media so
    // it uses the final plate position (a two-line headline pushes the plate down).
    if (geometry.media) {
      ctx.fillStyle = rule;
      ctx.fillRect(
        geometry.media.x,
        geometry.media.y - 18 * s,
        geometry.media.w,
        Math.max(1, 1.5 * s),
      );

      // Satellite crop-cards (Batch 1, Editorial Floating Cards archetype):
      // two small tilted copies of the same screenshot peel off the plate's
      // top-right and bottom-left corners. Same-capture crops only — the
      // provenance-locked floating-fragment move from the pro references.
      if (geometry.kind !== "media") {
        const shotAspect = spec.screenshot.height / Math.max(1, spec.screenshot.width);
        const satellites = [
          { fx: 0.92, fy: 0.14, rotate: -0.1 },
          { fx: 0.06, fy: 0.88, rotate: 0.08 },
        ] as const;
        for (const sat of satellites) {
          const satW = geometry.media.w * 0.24;
          const satH = satW * shotAspect;
          const satX = geometry.media.x + geometry.media.w * sat.fx - satW / 2;
          const satY = geometry.media.y + geometry.media.h * sat.fy - satH / 2;
          ctx.save();
          ctx.translate(satX + satW / 2, satY + satH / 2);
          ctx.rotate(sat.rotate);
          ctx.translate(-(satX + satW / 2), -(satY + satH / 2));
          drawFlat(
            ctx,
            spec.screenshot,
            { x: satX, y: satY, w: satW, h: satH, radius: 18 * s },
            { shadow: true },
          );
          ctx.restore();
        }
      }
    }

    ctx.restore();
  },
};
