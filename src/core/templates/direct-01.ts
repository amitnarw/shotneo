import type { TemplateMeta } from "../schema/template";
import { drawFitted } from "../render/text";
import { FONT_TEXT } from "../render/fonts";
import { renderLayout } from "../render/layouts";
import { captionSink } from "./util";

/**
 * "Direct" — Play only, monochrome, no device.
 *
 * A spec sheet: flat ground, one enormous uppercase line, a hairline, and the
 * screenshot as a hard-edged plate. No accent colour at all, which is the point —
 * some apps are better served by their own screenshot than by the palette.
 *
 * Play only because the hard-edged plate and the 20% text budget are what Play
 * rewards; the same composition on iOS looks unfinished next to a device shell.
 */
export const direct01: TemplateMeta = {
  id: "direct-01",
  name: "Direct",
  family: "bold",
  typography: "grotesk",
  colour: "monochrome",
  background: "solid",
  density: "hero",
  device: "flat",
  profiles: ["play"],
  paletteAffinity: () => 0.62,

  render(ctx, spec) {
    const { width, height, theme } = spec;
    const s = width / 1320;
    const pad = 56 * s;
    const ink = theme.isDark ? "#f4f4f1" : "#0d0d0f";
    const ground = theme.isDark ? "#0d0d0f" : "#f4f4f1";

    ctx.save();
    ctx.fillStyle = ground;
    ctx.fillRect(0, 0, width, height);

    renderLayout(
      ctx,
      {
        kind: spec.layout ?? "hero",
        width,
        height,
        profile: "play",
        frame: spec.frame,
        screenshot: spec.screenshot,
        scale: s,
        pad,
        align: "left",
        radius: 0,
        shadow: false,
        scrim: ground,
      },
      (g) => {
        const headline = drawFitted(
          ctx,
          spec.headline.toUpperCase(),
          { family: FONT_TEXT, weight: 900, fontSize: 150, lineHeight: 0.98, align: "left" },
          g.head,
          {
            min: 56 * s,
            max: 160 * s,
            maxLines: 2,
            color: ink,
            onMeasure: captionSink(spec, g.head.x, g.head.y),
          },
        );
        const bottom = g.head.y + headline.lines.length * headline.fontSize * 0.98;

        // Hairline across the full width, the only ornament.
        ctx.fillStyle = ink;
        ctx.fillRect(0, bottom + 30 * s, width, Math.max(1, 2 * s));

        return bottom + 34 * s;
      },
    );

    ctx.restore();
  },
};
