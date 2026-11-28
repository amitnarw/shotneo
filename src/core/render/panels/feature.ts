/**
 * Feature panel — headline plus an icon over the theme background.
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

export function renderFeature(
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

  ctx.fillStyle = withAlpha(theme.accent, 0.10);
  ctx.fillRect(0, 0, width, height * 0.26);

  const head = {
    x: pad,
    y: height * 0.10,
    w: width - pad * 2,
    h: height * 0.18,
  };

  drawFitted(
    ctx,
    panel.headline,
    { family: FONT_TEXT, weight: 800, fontSize: 150, lineHeight: 1.04, align: "center" },
    head,
    {
      min: 36 * s,
      max: 150 * s,
      maxLines: 3,
      color: theme.fg,
      onMeasure: captionSink(spec, head.x, head.y),
    },
  );

  const icon = panel.icon ?? "★";
  const iconBox = {
    x: pad,
    y: head.y + head.h + 24 * s,
    w: head.w,
    h: 64 * s,
  };
  ctx.save();
  ctx.fillStyle = theme.accent;
  ctx.font = `${700} ${48 * s}px ${FONT_TEXT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(icon, iconBox.x + iconBox.w / 2, iconBox.y + iconBox.h / 2);
  ctx.restore();

  if (panel.subhead) {
    const sub = {
      x: pad,
      y: iconBox.y + iconBox.h + 20 * s,
      w: head.w,
      h: height * 0.10,
    };
    drawFitted(
      ctx,
      panel.subhead,
      { family: FONT_TEXT, weight: 400, fontSize: 44, lineHeight: 1.4, align: "center" },
      sub,
      {
        min: 18 * s,
        max: 44 * s,
        maxLines: 2,
        color: theme.muted,
        onMeasure: captionSink(spec, sub.x, sub.y),
      },
    );
  }

  ctx.restore();
}
