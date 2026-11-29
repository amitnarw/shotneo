/**
 * Proof panel — an oversized vector quote mark, the quote and its source.
 * The quote/source fields are user-typed; the generated headline is a safe fallback.
 */

import { drawFitted } from "../text";
import { textFxFor } from "../text-fx";
import { FONT_TEXT } from "../fonts";
import { withAlpha } from "../color";
import { captionSink } from "../../templates/util";
import { edgeMarks, fillArtboard, quoteMark, ring, rule, starRow } from "./decor";
import { drawStickerLayer } from "../media/stickers";
import type { Ctx2D } from "../frames";
import type { ContentSlot } from "../../schema/content";
import type { PanelStyleOverride } from "../../schema/style";
import type { RenderSpec } from "../../schema/template";

export function renderProof(
  ctx: Ctx2D,
  spec: RenderSpec,
  panel: ContentSlot,
  _style: PanelStyleOverride | null,
): void {
  if (panel.type !== "proof") return;
  const { width, height, theme } = spec;
  const s = width / 1320;
  const pad = 96 * s;

  ctx.save();
  fillArtboard(ctx, spec);
  edgeMarks(ctx, spec);
  ring(ctx, spec, width / 2, height * 0.5, Math.min(width * 0.44, height * 0.3), 0.12);
  rule(ctx, spec, height * 0.16, pad, width - pad, 0.12);
  rule(ctx, spec, height * 0.88, pad, width - pad, 0.12);

  quoteMark(
    ctx,
    width / 2,
    height * 0.31,
    240 * s,
    withAlpha(theme.accent, 0.42),
  );

  const quote = panel.quote?.trim() ? panel.quote : panel.headline;
  const source = panel.source?.trim() ? panel.source : panel.subhead;

  drawStickerLayer(ctx, spec);

  if (quote) {
    const quoteBox = {
      x: pad,
      y: height * 0.4,
      w: width - pad * 2,
      h: height * 0.28,
    };
    drawFitted(
      ctx,
      `"${quote}"`,
      { family: FONT_TEXT, weight: 700, fontSize: 110, lineHeight: 1.12, align: "center" },
      quoteBox,
      {
        min: 28 * s,
        max: 110 * s,
        maxLines: 5,
        color: theme.fg,
        fx: textFxFor(spec),
        fxScale: s,
        onMeasure: captionSink(spec, quoteBox.x, quoteBox.y),
      },
    );
  }

  starRow(ctx, spec, width / 2, height * 0.74, 44 * s);

  if (source) {
    const sourceBox = {
      x: pad,
      y: height * 0.79,
      w: width - pad * 2,
      h: height * 0.08,
    };
    drawFitted(
      ctx,
      `— ${source}`,
      { family: FONT_TEXT, weight: 400, fontSize: 44, lineHeight: 1.3, align: "center" },
      sourceBox,
      {
        min: 18 * s,
        max: 44 * s,
        maxLines: 2,
        color: theme.muted,
        onMeasure: captionSink(spec, sourceBox.x, sourceBox.y),
      },
    );
  }

  ctx.restore();
}
