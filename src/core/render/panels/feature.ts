/**
 * Feature panel — headline plus a large vector icon over a full-canvas field.
 * No screenshot: the copy and the icon carry the panel.
 */

import { drawFitted } from "../text";
import { textFxFor } from "../text-fx";
import { FONT_TEXT } from "../fonts";
import { withAlpha } from "../color";
import { captionSink } from "../../templates/util";
import { drawIcon } from "../../icons/lucide";
import { edgeMarks, fillArtboard, ring, rule } from "./decor";
import { drawStickerLayer } from "../media/stickers";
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
  fillArtboard(ctx, spec);
  edgeMarks(ctx, spec);

  const icon = panel.icon ?? "star";
  const iconSize = 200 * s;
  ring(ctx, spec, width / 2, height * 0.23, iconSize * 0.82, 0.18);
  drawIcon(
    ctx,
    icon,
    iconSize,
    theme.accent,
    width / 2 - iconSize / 2,
    height * 0.23 - iconSize / 2,
  );
  rule(ctx, spec, height * 0.35, pad, width - pad, 0.14);

  const head = {
    x: pad,
    y: height * 0.4,
    w: width - pad * 2,
    h: height * 0.24,
  };

  drawStickerLayer(ctx, spec);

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
      fx: textFxFor(spec),
      fxScale: s,
      onMeasure: captionSink(spec, head.x, head.y),
    },
  );

  if (panel.subhead) {
    const sub = {
      x: pad,
      y: height * 0.66,
      w: head.w,
      h: height * 0.12,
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

  // Three quiet dots anchor the lower field without adding copy.
  ctx.fillStyle = withAlpha(theme.accent, 0.45);
  for (const dx of [-1, 0, 1]) {
    ctx.beginPath();
    ctx.arc(width / 2 + dx * 28 * s, height * 0.83, 9 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  rule(ctx, spec, height * 0.92, pad, width - pad, 0.12);

  ctx.restore();
}
