/**
 * Statement panel — big centered type over the theme background.
 * No screenshot: the copy carries the panel.
 */

import { drawFitted } from "../text";
import { FONT_TEXT } from "../fonts";
import { withAlpha } from "../color";
import { captionSink } from "../../templates/util";
import type { Ctx2D } from "../frames";
import type { ContentSlot } from "../../schema/content";
import type { PanelStyleOverride } from "../../schema/style";
import type { RenderSpec } from "../../schema/template";

export function renderStatement(
  ctx: Ctx2D,
  spec: RenderSpec,
  panel: ContentSlot,
  _style: PanelStyleOverride | null,
): void {
  const { width, height, theme } = spec;
  const s = width / 1320;
  const pad = 96 * s;

  ctx.save();
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, width, height);

  // Contrast scrim across the top third so the headline reads on any background.
  ctx.fillStyle = withAlpha(theme.isDark ? "#ffffff" : "#000000", 0.08);
  ctx.fillRect(0, 0, width, height * 0.30);

  const head = {
    x: pad,
    y: height * 0.10,
    w: width - pad * 2,
    h: height * 0.20,
  };

  drawFitted(
    ctx,
    panel.headline,
    { family: FONT_TEXT, weight: 800, fontSize: 170, lineHeight: 1.02, align: "center" },
    head,
    {
      min: 40 * s,
      max: 170 * s,
      maxLines: 4,
      color: theme.fg,
      onMeasure: captionSink(spec, head.x, head.y),
    },
  );

  if (panel.subhead) {
    const sub = {
      x: pad,
      y: head.y + head.h * 0.62,
      w: head.w,
      h: height * 0.12,
    };
    drawFitted(
      ctx,
      panel.subhead,
      { family: FONT_TEXT, weight: 400, fontSize: 52, lineHeight: 1.4, align: "center" },
      sub,
      {
        min: 20 * s,
        max: 52 * s,
        maxLines: 2,
        color: theme.muted,
        onMeasure: captionSink(spec, sub.x, sub.y),
      },
    );
  }

  ctx.restore();
}
