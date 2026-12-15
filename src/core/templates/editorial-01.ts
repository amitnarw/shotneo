import type { TemplateMeta } from "../schema/template";
import { DEFAULT_TYPE_STYLE, DEFAULT_COLOUR_STYLE } from "../schema/style";
import { drawFitted } from "../render/text";
import { textFxFor } from "../render/text-fx";
import { drawStickerLayer } from "../render/media/stickers";
import { drawWordmark } from "../render/wordmark";
import { resolveType } from "../render/type";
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
    // Type always sits on this template's paper ground, so the paper ink wins
    // unless the user explicitly picked a headline colour. (A dark-derived
    // theme would otherwise wash the masthead out to white-on-cream.)
    const paperInk =
      colour.mode === "manual" && colour.headline ? colour.headline : ink;
    const headColor = paperInk;
    const bodyColor =
      colour.mode === "manual" && colour.headline ? paperInk : mix(ink, paper, 0.1);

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
        deviceScale: 0.72,
        radius: 6 * s,
        shadow: false,
        mediaStyle: "plate",
        scrim: paper,
      },
      (g) => {
        // Giant serif wordmark behind the plate (Batch 1), whisper contrast.
        // Set context only (panelCount > 1): singles crop it to fragments.
        if (g.media && g.kind !== "media" && (spec.panelCount ?? 1) > 1) {
          drawWordmark(ctx, spec, {
            alpha: 0.1,
            centerY: g.media.y + g.media.h * 0.55,
            family: FONT_FRAUNCES,
            weight: 900,
          });
        }
        // Masthead rule, attached to the headline block (not floating at the
        // top of the canvas where it reads as a stray scratch).
        const ruleY = Math.max(10 * s, g.head.y - 34 * s);
        ctx.fillStyle = rule;
        ctx.fillRect(pad, ruleY, width - pad * 2, Math.max(1, 2 * s));

        const headlineText =
          style.uppercase === "headline" ? spec.headline.toUpperCase() : spec.headline;
        drawStickerLayer(ctx, spec);
        const headline = drawFitted(
          ctx,
          headlineText,
          {
            // The headline stack is serif (Fraunces display) — that is the
            // template's premise; italic is reserved for the last word.
            family:
              style.headingFamily === "Instrument Serif" ? FONT_SERIF : FONT_FRAUNCES,
            weight: style.headingFamily === "Instrument Serif" ? headType.fontWeight : 900,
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
              {
                emphasis: lastWord(headlineText),
                emphasisFamily: FONT_FRAUNCES_ITALIC,
                // Accent-at-full-strength is too pale on paper; pull it to ink
                // until sampled contrast clears the 4.5:1 must-read floor.
                emphasisColour: mix(theme.accent, ink, 0.62),
              },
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
            weight: 600,
            fontSize: 62 * s * style.scale,
            lineHeight: bodyType.lineHeight,
            letterSpacing: bodyType.letterSpacing,
            align: g.align,
          },
          { x: g.head.x, y: subheadTop, w: g.head.w * 0.94, h: 170 * s },
          { min: 40 * s, max: 64 * s, maxLines: 2, color: bodyColor },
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

    }

    ctx.restore();
  },
};
