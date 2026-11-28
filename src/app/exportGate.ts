import { findSize, rulesFor, validateAsset, validateTextArea } from "../core/specs";
import type { AssetMeta, SetValidation, Store, ValidationIssue } from "../core/specs";
import type { RenderedAsset } from "../core/render/set";

/**
 * The last gate before a file is written to disk.
 *
 * Store count limits are per device class, not per archive. An export of eight screens
 * at two iPhone sizes is sixteen files but eight screenshots in each console slot, so
 * counting the archive would reject a perfectly valid set. Asset rules run per file;
 * count and required-class rules run per size folder.
 *
 * It is deliberately a pure function over metadata, not over canvas state: the same
 * inputs the ZIP will contain go in, and the exact issues the panel shows come out.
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
  const rules = rulesFor(input.store);
  const metas = screenshotMetas(input.assets, input.store);
  const issues: ValidationIssue[] = [];

  for (const meta of metas) issues.push(...validateAsset(meta));

  // Group by exact folder. Each size is uploaded to its own console slot, so each has
  // its own 3-10 (Apple) or 2-8 (Play) limit.
  const folders = new Map<string, AssetMeta[]>();
  for (const meta of metas) {
    const key = `${meta.width}x${meta.height}`;
    const list = folders.get(key) ?? [];
    list.push(meta);
    folders.set(key, list);
  }

  // Per-panel Play text-area check: marketing text must stay under roughly 20% of the
  // image. Each asset is one panel at one size, so this is the per-panel check.
  if (input.store === "play") {
    for (const asset of input.assets) {
      if (!asset.captions) continue;
      issues.push(
        ...validateTextArea(asset.captions, { w: asset.width, h: asset.height }, "play"),
      );
    }
  }

  for (const [folder, list] of folders) {
    if (list.length < rules.minCount) {
      issues.push({
        code: "count",
        severity: "error",
        message: `${folder} has ${list.length} screenshot${list.length === 1 ? "" : "s"}; that slot needs at least ${rules.minCount}.`,
      });
    }
    if (list.length > rules.maxCount) {
      issues.push({
        code: "count",
        severity: "error",
        message: `${folder} has ${list.length} screenshots; that slot allows at most ${rules.maxCount}.`,
      });
    }
  }

  // A missing required device class is a warning: the console accepts a larger class
  // and downscales, but it currently lists one iPhone class as required.
  for (const group of rules.requiredGroups) {
    const present = metas.some((meta) => findSize(input.store, meta.width, meta.height)?.group === group);
    if (!present) {
      issues.push({
        code: "required",
        severity: "warning",
        message: `No ${group} screenshot. Apple currently lists that iPhone class as required.`,
      });
    }
  }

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
