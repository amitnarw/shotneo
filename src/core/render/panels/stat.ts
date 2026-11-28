/**
 * Stat panel — big user-typed value plus a label. Never generated.
 */

import { drawFitted } from "../text";
import { FONT_TEXT } from "../fonts";
import { withAlpha } from "../color";
import { captionSink } from "../../templates/util";
import type { Ctx2D } from "../frames";
import type { ContentSlot } from "../../schema/content";
import type { PanelStyleOverride } from "../../schema/style";
import type { RenderSpec } from "../../schema/template";

export function renderStat(
  ctx: Ctx2D,
  spec: RenderSpec,
  panel: ContentSlot,
  _style: PanelStyleOverride | null,
): void {
  if (panel.type !== "stat") return;
  const { width, height, theme } = spec;
  const s = width / 1320;
  const pad = 96 * s;

  ctx.save();
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = withAlpha(theme.accent, 0.10);
  ctx.fillRect(0, 0, width, height * 0.28);

  const valueBox = {
    x: pad,
    y: height * 0.10,
    w: width - pad * 2,
    h: height * 0.22,
  };

  drawFitted(
    ctx,
    panel.value,
    { family: FONT_TEXT, weight: 800, fontSize: 200, lineHeight: 1.0, align: "center" },
    valueBox,
    {
      min: 48 * s,
      max: 200 * s,
      maxLines: 2,
      color: theme.fg,
      onMeasure: captionSink(spec, valueBox.x, valueBox.y),
    },
  );

  const labelBox = {
    x: pad,
    y: valueBox.y + valueBox.h + 24 * s,
    w: valueBox.w,
    h: height * 0.12,
  };

  drawFitted(
    ctx,
    panel.label,
    { family: FONT_TEXT, weight: 600, fontSize: 56, lineHeight: 1.3, align: "center" },
    labelBox,
    {
      min: 20 * s,
      max: 56 * s,
      maxLines: 2,
      color: theme.muted,
      onMeasure: captionSink(spec, labelBox.x, labelBox.y),
    },
  );

  ctx.restore();
}
