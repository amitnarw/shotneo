/**
 * Media layer order (P8).
 *
 * The full stack is background → backdrop photo → cutout (behind) → template or
 * panel art → cutout (front) → logo. These two helpers own the media ends so the
 * browser renderer and the headless demo script cannot drift apart.
 */

import type { Ctx2D } from "../frames";
import type { RenderSpec } from "../../schema/template";
import { drawBackdrop } from "./backdrop";
import { drawCutout } from "./cutout";

/** Backdrop first, then a cutout that should sit behind the app art. */
export function drawMediaBehind(ctx: Ctx2D, spec: RenderSpec): void {
  if (spec.backdrop) {
    drawBackdrop(ctx, spec.backdrop.image, spec.width, spec.height, spec.backdrop.settings);
  }
  if (spec.cutout && spec.cutout.settings.placement === "behind") {
    drawCutout(ctx, spec.cutout.image, spec.width, spec.height, spec.cutout.settings);
  }
}

/** A cutout in front of the template/device, below the logo. */
export function drawMediaFront(ctx: Ctx2D, spec: RenderSpec): void {
  if (spec.cutout && spec.cutout.settings.placement === "front") {
    drawCutout(ctx, spec.cutout.image, spec.width, spec.height, spec.cutout.settings);
  }
}
