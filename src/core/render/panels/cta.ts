/**
 * CTA panel — a centred call to action in the lower half with vector-only
 * decoration above and below it. No screenshot is involved.
 */

import { drawFitted } from "../text";
import { textFxFor } from "../text-fx";
import { FONT_TEXT } from "../fonts";
import { withAlpha } from "../color";
import { captionSink } from "../../templates/util";
import { drawIcon } from "../../icons/lucide";
import { fillArtboard, pill, ring, rule } from "./decor";
import { drawStickerLayer } from "../media/stickers";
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
  fillArtboard(ctx, spec);

  // A stronger accent wash below the midline gives the CTA a clear home.
  ctx.fillStyle = withAlpha(theme.accent, 0.1);
  ctx.fillRect(0, height * 0.46, width, height * 0.54);

  ring(ctx, spec, width / 2, height * 0.26, Math.min(width * 0.3, height * 0.2), 0.2);
  drawIcon(ctx, "download", 190 * s, theme.accent, width / 2 - 95 * s, height * 0.26 - 95 * s);
  rule(ctx, spec, height * 0.46, pad, width - pad, 0.2);

  const line = panel.line || panel.headline;
  const lineBox = {
    x: pad,
    y: height * 0.49,
    w: width - pad * 2,
    h: height * 0.16,
  };

  drawStickerLayer(ctx, spec);

  drawFitted(
    ctx,
    line,
    { family: FONT_TEXT, weight: 800, fontSize: 130, lineHeight: 1.04, align: "center" },
    lineBox,
    {
      min: 32 * s,
      max: 130 * s,
      maxLines: 3,
      color: theme.fg,
      fx: textFxFor(spec),
      fxScale: s,
      onMeasure: captionSink(spec, lineBox.x, lineBox.y),
    },
  );

  const sub = panel.sub || panel.subhead;
  if (sub) {
    const subBox = {
      x: pad,
      y: height * 0.67,
      w: lineBox.w,
      h: height * 0.1,
    };
    drawFitted(
      ctx,
      sub,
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

  // Vector badge where an uploaded logo would sit — geometry, never text.
  const badgeW = 320 * s;
  const badgeH = 104 * s;
  pill(
    ctx,
    width / 2 - badgeW / 2,
    height * 0.8,
    badgeW,
    badgeH,
    withAlpha(theme.accent, 0.85),
  );
  drawIcon(
    ctx,
    "arrow-down",
    52 * s,
    theme.isDark ? "#0f0f11" : "#ffffff",
    width / 2 - 26 * s,
    height * 0.8 + 26 * s,
  );
  rule(ctx, spec, height * 0.94, pad, width - pad, 0.12);

  ctx.restore();
}
