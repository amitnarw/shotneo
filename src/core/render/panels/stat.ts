/**
 * Stat panel — a user-typed value at 45–60% of canvas height with its label
 * beneath, on a full-canvas vector field.
 */

import { drawFitted } from "../text";
import { textFxFor } from "../text-fx";
import { FONT_TEXT } from "../fonts";
import { withAlpha } from "../color";
import { captionSink } from "../../templates/util";
import { fillArtboard, ring, rule } from "./decor";
import { drawStickerLayer } from "../media/stickers";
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
  fillArtboard(ctx, spec);

  // Full-height tick marks keep the field from reading as empty space.
  ctx.fillStyle = withAlpha(theme.accent, 0.24);
  for (let i = 0; i <= 16; i++) {
    const y = (height * i) / 16;
    const tick = (i % 4 === 0 ? 34 : 16) * s;
    ctx.fillRect(pad - tick, y, tick, Math.max(2, 3 * s));
    ctx.fillRect(width - pad, y, tick, Math.max(2, 3 * s));
  }

  ring(ctx, spec, width / 2, height * 0.5, Math.min(width * 0.44, height * 0.29), 0.14);
  rule(ctx, spec, height * 0.2, pad, width - pad, 0.12);
  rule(ctx, spec, height * 0.83, pad, width - pad, 0.12);

  const valueBox = {
    x: pad,
    y: height * 0.26,
    w: width - pad * 2,
    h: height * 0.5,
  };

  drawStickerLayer(ctx, spec);

  drawFitted(
    ctx,
    panel.value,
    { family: FONT_TEXT, weight: 800, fontSize: 200, lineHeight: 1.0, align: "center" },
    valueBox,
    {
      min: 48 * s,
      max: 260 * s,
      maxLines: 2,
      color: theme.fg,
      fx: textFxFor(spec),
      fxScale: s,
      onMeasure: captionSink(spec, valueBox.x, valueBox.y),
    },
  );

  const labelBox = {
    x: pad,
    y: height * 0.79,
    w: valueBox.w,
    h: height * 0.09,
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
