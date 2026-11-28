/**
 * Panel renderers.
 *
 * Each renderer draws one non-`app` panel into the canvas: statement, feature,
 * stat, proof, compare, cta. `app` panels are owned by the templates and are
 * never dispatched here. Every renderer inherits theme, palette and background
 * from `spec`, draws with `fillText` over a contrast scrim, and reports its
 * caption boxes through `spec.captions` so the Play 20% text-area test can
 * measure them.
 */

import type { Ctx2D } from "../frames";
import type { ContentSlot } from "../../schema/content";
import type { PanelStyleOverride } from "../../schema/style";
import type { RenderSpec } from "../../schema/template";
import { renderStatement } from "./statement";
import { renderFeature } from "./feature";
import { renderStat } from "./stat";
import { renderProof } from "./proof";
import { renderCompare } from "./compare";
import { renderCta } from "./cta";

/**
 * Draw one panel. `app` panels are a no-op here: templates own them.
 */
export function renderPanel(
  ctx: Ctx2D,
  spec: RenderSpec,
  panel: ContentSlot,
  style: PanelStyleOverride | null,
): void {
  switch (panel.type) {
    case "statement":
      renderStatement(ctx, spec, panel, style);
      return;
    case "feature":
      renderFeature(ctx, spec, panel, style);
      return;
    case "stat":
      renderStat(ctx, spec, panel, style);
      return;
    case "proof":
      renderProof(ctx, spec, panel, style);
      return;
    case "compare":
      renderCompare(ctx, spec, panel, style);
      return;
    case "cta":
      renderCta(ctx, spec, panel, style);
      return;
    case "app":
      return;
  }
}
