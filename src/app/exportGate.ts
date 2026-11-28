import { validateAsset, validateSet } from "../core/specs";
import type { AssetMeta, SetValidation, Store, ValidationIssue } from "../core/specs";
import type { RenderedAsset } from "../core/render/set";

/**
 * The last gate before a file is written to disk.
 *
 * It is deliberately a pure function over metadata, not over canvas state: the same
 * inputs the ZIP will contain go in, and the exact issues the panel shows come out.
 * The builder calls it after rendering, so "Export anyway" is acknowledging a real
 * report rather than a pre-flight guess.
 */

export interface FeatureGraphicMeta {
  id: string;
  width: number;
  height: number;
  bytes: number;
  hasAlpha: boolean;
}

export interface ValidateExportInput {
  assets: RenderedAsset[];
  store: Store;
  featureGraphic?: FeatureGraphicMeta;
}

export function screenshotMetas(assets: RenderedAsset[], store: Store): AssetMeta[] {
  return assets.map((asset) => ({
    id: asset.filename,
    store,
    width: asset.width,
    height: asset.height,
    bytes: asset.bytes,
    hasAlpha: asset.hasAlpha,
  }));
}

export function validateExport(input: ValidateExportInput): SetValidation {
  const issues: ValidationIssue[] = [
    ...validateSet(screenshotMetas(input.assets, input.store), input.store).issues,
  ];

  if (input.featureGraphic) {
    const meta: AssetMeta = {
      id: input.featureGraphic.id,
      store: input.store,
      width: input.featureGraphic.width,
      height: input.featureGraphic.height,
      bytes: input.featureGraphic.bytes,
      hasAlpha: input.featureGraphic.hasAlpha,
    };
    issues.push(...validateAsset(meta));
  }

  return { ok: !issues.some((issue) => issue.severity === "error"), issues };
}

/** True when the export must be acknowledged before a file is saved. */
export function needsAcknowledgement(validation: SetValidation): boolean {
  return !validation.ok;
}

export function errorCount(validation: SetValidation): number {
  return validation.issues.filter((issue) => issue.severity === "error").length;
}

export function warningCount(validation: SetValidation): number {
  return validation.issues.filter((issue) => issue.severity === "warning").length;
}
