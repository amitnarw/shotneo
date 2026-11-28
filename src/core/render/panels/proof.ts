/**
 * Proof panel — a user-typed quote/rating plus an attributed source. Never generated.
 */

import { drawFitted } from "../text";
import { FONT_TEXT } from "../fonts";
import { withAlpha } from "../color";
import { captionSink } from "../../templates/util";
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
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = withAlpha(theme.accent, 0.08);
  ctx.fillRect(0, 0, width, height * 0.30);

  const quote = panel.quote ?? null;
  const source = panel.source ?? null;

  if (quote) {
    const quoteBox = {
      x: pad,
      y: height * 0.10,
      w: width - pad * 2,
      h: height * 0.20,
    };
    drawFitted(
      ctx,
      `"${quote}"`,
      { family: FONT_TEXT, weight: 700, fontSize: 110, lineHeight: 1.12, align: "center" },
      quoteBox,
      {
        min: 28 * s,
        max: 110 * s,
        maxLines: 4,
        color: theme.fg,
        onMeasure: captionSink(spec, quoteBox.x, quoteBox.y),
      },
    );
  }

  if (source) {
    const sourceTop = quote ? height * 0.32 : height * 0.14;
    const sourceBox = {
      x: pad,
      y: sourceTop,
      w: width - pad * 2,
      h: height * 0.10,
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
