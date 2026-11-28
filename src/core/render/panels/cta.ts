/**
 * Cta panel — a download line plus an optional sub line and logo.
 */

import { drawFitted } from "../text";
import { FONT_TEXT } from "../fonts";
import { captionSink } from "../../templates/util";
import type { Ctx2D } from "../frames";
import type { ContentSlot } from "../../schema/content";
import type { PanelStyleOverride } from "../../schema/style";
import type { RenderSpec } from "../../schema/template";

export function renderCta(
  ctx: Ctx2D,
  spec: RenderSpec,
  panel: ContentSlot,
  _style: PanelStyleOverride | null,
): void {
  if (panel.type !== "cta") return;
  const { width, height, theme } = spec;
  const s = width / 1320;
  const pad = 96 * s;

  ctx.save();
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = theme.accent;
  ctx.fillRect(0, 0, width, height * 0.10);

  const lineBox = {
    x: pad,
    y: height * 0.16,
    w: width - pad * 2,
    h: height * 0.16,
  };

  drawFitted(
    ctx,
    panel.line,
    { family: FONT_TEXT, weight: 800, fontSize: 130, lineHeight: 1.04, align: "center" },
    lineBox,
    {
      min: 32 * s,
      max: 130 * s,
      maxLines: 3,
      color: theme.isDark ? "#0f0f11" : "#ffffff",
      onMeasure: captionSink(spec, lineBox.x, lineBox.y),
    },
  );

  if (panel.sub) {
    const subBox = {
      x: pad,
      y: lineBox.y + lineBox.h + 24 * s,
      w: lineBox.w,
      h: height * 0.10,
    };
    drawFitted(
      ctx,
      panel.sub,
      { family: FONT_TEXT, weight: 400, fontSize: 48, lineHeight: 1.4, align: "center" },
      subBox,
      {
        min: 20 * s,
        max: 48 * s,
        maxLines: 2,
        color: theme.muted,
        onMeasure: captionSink(spec, subBox.x, subBox.y),
      },
    );
  }

  ctx.restore();
}
