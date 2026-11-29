/**
 * Statement panel — vertically centred display type over a full-canvas field.
 * No screenshot: the copy carries the panel. Decoration is vector only.
 */

import { drawFitted } from "../text";
import { textFxFor } from "../text-fx";
import { FONT_TEXT } from "../fonts";
import { withAlpha } from "../color";
import { captionSink } from "../../templates/util";
import { edgeMarks, fillArtboard, ring, rule } from "./decor";
import { drawStickerLayer } from "../media/stickers";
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
  fillArtboard(ctx, spec);
  edgeMarks(ctx, spec);

  // An oversized vector lockup behind the type keeps the whole field alive.
  ring(ctx, spec, width / 2, height * 0.5, Math.min(width * 0.42, height * 0.28), 0.22);
  ring(ctx, spec, width / 2, height * 0.5, Math.min(width * 0.28, height * 0.19), 0.1);
  rule(ctx, spec, height * 0.2, pad, width - pad);
  rule(ctx, spec, height * 0.8, pad, width - pad);

  const head = {
    x: pad,
    y: height * 0.36,
    w: width - pad * 2,
    h: height * 0.26,
  };

  ctx.fillStyle = withAlpha(theme.bg, 0.06);
  ctx.fillRect(pad, head.y - 20 * s, head.w, head.h + 40 * s);

  drawStickerLayer(ctx, spec);

  drawFitted(
    ctx,
    panel.headline,
    { family: FONT_TEXT, weight: 800, fontSize: 170, lineHeight: 1.04, align: "center" },
    head,
    {
      min: 40 * s,
      max: 170 * s,
      maxLines: 4,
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
      h: height * 0.1,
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
