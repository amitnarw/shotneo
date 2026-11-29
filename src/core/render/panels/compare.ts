/**
 * Compare panel — two screenshots side by side with before/after labels.
 * `spec.screenshot` is the before screenshot; the after side is drawn dimmed
 * from the same drawable when no separate after drawable is supplied.
 */

import { drawCover } from "../canvas";
import { drawFitted } from "../text";
import { textFxFor } from "../text-fx";
import { FONT_TEXT } from "../fonts";
import { captionSink } from "../../templates/util";
import { drawStickerLayer } from "../media/stickers";
import type { Ctx2D } from "../frames";
import type { ContentSlot } from "../../schema/content";
import type { Drawable } from "../canvas";
import type { PanelStyleOverride } from "../../schema/style";
import type { RenderSpec } from "../../schema/template";

export function renderCompare(
  ctx: Ctx2D,
  spec: RenderSpec,
  panel: ContentSlot,
  _style: PanelStyleOverride | null,
): void {
  if (panel.type !== "compare") return;
  const { width, height, theme } = spec;
  const s = width / 1320;
  const pad = 64 * s;
  const half = (width - pad * 3) / 2;

  ctx.save();
  if (spec.background == null && !spec.panorama) {
    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, width, height);
  }

  const before: Drawable = spec.screenshot;
  const after: Drawable = spec.screenshot;

  const beforeRect = { x: pad, y: height * 0.14, w: half, h: height * 0.62 };
  const afterRect = { x: pad * 2 + half, y: height * 0.14, w: half, h: height * 0.62 };

  ctx.save();
  ctx.globalAlpha = 1;
  drawCover(ctx, before, beforeRect.x, beforeRect.y, beforeRect.w, beforeRect.h);
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = 0.45;
  drawCover(ctx, after, afterRect.x, afterRect.y, afterRect.w, afterRect.h);
  ctx.restore();

  const labelStyle = {
    family: FONT_TEXT,
    weight: 700,
    fontSize: 34,
    lineHeight: 1.2,
    align: "center" as const,
  };

  drawStickerLayer(ctx, spec);

  const beforeLabelBox = {
    x: beforeRect.x,
    y: beforeRect.y + beforeRect.h + 16 * s,
    w: beforeRect.w,
    h: 40 * s,
  };
  drawFitted(
    ctx,
    panel.beforeLabel || "Before",
    labelStyle,
    beforeLabelBox,
    {
      min: 16 * s,
      max: 34 * s,
      maxLines: 1,
      color: theme.fg,
      fx: textFxFor(spec),
      fxScale: s,
      onMeasure: captionSink(spec, beforeLabelBox.x, beforeLabelBox.y),
    },
  );

  const afterLabelBox = {
    x: afterRect.x,
    y: afterRect.y + afterRect.h + 16 * s,
    w: afterRect.w,
    h: 40 * s,
  };
  drawFitted(
    ctx,
    panel.afterLabel || "After",
    labelStyle,
    afterLabelBox,
    {
      min: 16 * s,
      max: 34 * s,
      maxLines: 1,
      color: theme.fg,
      fx: textFxFor(spec),
      fxScale: s,
      onMeasure: captionSink(spec, afterLabelBox.x, afterLabelBox.y),
    },
  );

  ctx.restore();
}
