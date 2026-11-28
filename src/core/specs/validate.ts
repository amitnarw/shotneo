import { APPLE_RULES, APPLE_SIZES } from "./apple";
import { PLAY_FEATURE_GRAPHIC, PLAY_RULES, PLAY_SIZES } from "./play";
import type {
  AssetMeta,
  Rect,
  SetValidation,
  SizeSpec,
  Store,
  StoreRules,
  ValidationIssue,
} from "./types";
import type { ContentSlot } from "../schema/content";

export function rulesFor(store: Store): StoreRules {
  return store === "apple" ? APPLE_RULES : PLAY_RULES;
}

export function sizesFor(store: Store): SizeSpec[] {
  return store === "apple" ? APPLE_SIZES : PLAY_SIZES;
}

export function findSize(store: Store, width: number, height: number): SizeSpec | undefined {
  return sizesFor(store).find((s) => s.width === width && s.height === height);
}

/** Closest accepted size by Manhattan pixel distance — used only for error messages. */
export function nearestSize(
  store: Store,
  width: number,
  height: number,
): { spec: SizeSpec; delta: number } | undefined {
  let best: { spec: SizeSpec; delta: number } | undefined;
  for (const spec of sizesFor(store)) {
    const delta = Math.abs(width - spec.width) + Math.abs(height - spec.height);
    if (!best || delta < best.delta) best = { spec, delta };
  }
  return best;
}

export function formatSize(spec: SizeSpec): string {
  return `${spec.width}×${spec.height}`;
}

/**
 * Validate a single asset against its store's rules.
 *
 * Apple: the pixel size must match an accepted size exactly.
 * Play: sizes are constrained (range + aspect), not whitelisted.
 */
export function validateAsset(asset: AssetMeta): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const rules = rulesFor(asset.store);
  const { width, height } = asset;

  if (rules.exactSizes) {
    if (!findSize(asset.store, width, height)) {
      const near = nearestSize(asset.store, width, height);
      const hint = near
        ? ` Closest accepted size is ${formatSize(near.spec)} (off by ${near.delta} px).`
        : "";
      issues.push({
        code: "size",
        severity: "error",
        message: `${width}×${height} is not an accepted App Store screenshot size.${hint}`,
        ...(asset.id ? { assetId: asset.id } : {}),
      });
    }
  } else {
    if (rules.minSide && (width < rules.minSide || height < rules.minSide)) {
      issues.push({
        code: "size",
        severity: "error",
        message: `${width}×${height} is below the ${rules.minSide} px minimum side for Play.`,
        ...(asset.id ? { assetId: asset.id } : {}),
      });
    }
    if (rules.maxSide && (width > rules.maxSide || height > rules.maxSide)) {
      issues.push({
        code: "size",
        severity: "error",
        message: `${width}×${height} exceeds the ${rules.maxSide} px maximum side for Play.`,
        ...(asset.id ? { assetId: asset.id } : {}),
      });
    }
  }

  if (rules.maxAspect) {
    const aspect = Math.max(width, height) / Math.min(width, height);
    if (aspect > rules.maxAspect) {
      issues.push({
        code: "aspect",
        severity: "error",
        message: `Aspect ratio ${aspect.toFixed(2)}:1 exceeds the ${rules.maxAspect}:1 limit for Play.`,
        ...(asset.id ? { assetId: asset.id } : {}),
      });
    }
  }

  // The Play feature graphic has its own no-alpha rule.
  const isFeatureGraphic =
    asset.store === "play" &&
    width === PLAY_FEATURE_GRAPHIC.width &&
    height === PLAY_FEATURE_GRAPHIC.height;

  if ((!rules.allowAlpha || isFeatureGraphic) && asset.hasAlpha) {
    issues.push({
      code: "alpha",
      severity: "error",
      message: isFeatureGraphic
        ? "The Play feature graphic must not contain an alpha channel."
        : "This image has transparency. Apple rejects screenshots with an alpha channel — flatten it onto a background.",
      ...(asset.id ? { assetId: asset.id } : {}),
    });
  }

  if (rules.maxBytes && asset.bytes > rules.maxBytes) {
    issues.push({
      code: "bytes",
      severity: "error",
      message: `File is ${formatBytes(asset.bytes)}; Play allows at most ${formatBytes(rules.maxBytes)}.`,
      ...(asset.id ? { assetId: asset.id } : {}),
    });
  }

  return issues;
}

export function validateSet(assets: AssetMeta[], store: Store): SetValidation {
  const rules = rulesFor(store);
  const issues: ValidationIssue[] = [];

  for (const asset of assets) issues.push(...validateAsset(asset));

  if (assets.length < rules.minCount) {
    issues.push({
      code: "count",
      severity: "error",
      message: `A complete set needs at least ${rules.minCount} screenshots; found ${assets.length}.`,
    });
  }
  if (assets.length > rules.maxCount) {
    issues.push({
      code: "count",
      severity: "error",
      message: `A set allows at most ${rules.maxCount} screenshots; found ${assets.length}.`,
    });
  }

  // A missing required group is a warning rather than an error: App Store Connect
  // accepts a larger class and downscales, but the medium Dynamic Island class is
  // what Apple currently lists as required.
  for (const group of rules.requiredGroups) {
    const present = assets.some((a) => findSize(store, a.width, a.height)?.group === group);
    if (!present) {
      const groupSizes = APPLE_SIZES.filter((s) => s.group === group)
        .map(formatSize)
        .join(" or ");
      issues.push({
        code: "required",
        severity: "warning",
        message: `No ${group} screenshot. Apple currently lists ${groupSizes} as the required iPhone class.`,
      });
    }
  }

  return { ok: !issues.some((i) => i.severity === "error"), issues };
}

/** Sum of caption boxes as a fraction of the canvas. Conservative (ignores overlap). */
export function textAreaRatio(rects: Rect[], canvas: { w: number; h: number }): number {
  if (canvas.w <= 0 || canvas.h <= 0) return 0;
  const area = rects.reduce((sum, r) => sum + Math.max(0, r.w) * Math.max(0, r.h), 0);
  return area / (canvas.w * canvas.h);
}

/**
 * Google Play requires marketing text to occupy roughly 20% of the image or less.
 * iOS tolerates far more.
 */
export function validateTextArea(
  rects: Rect[],
  canvas: { w: number; h: number },
  profile: "ios" | "play",
): ValidationIssue[] {
  const limit = profile === "play" ? 0.2 : 0.45;
  const ratio = textAreaRatio(rects, canvas);
  if (ratio <= limit) return [];
  return [
    {
      code: "textArea",
      severity: "error",
      message: `Caption text covers ${(ratio * 100).toFixed(1)}% of the image; ${profile === "play" ? "Play" : "iOS"} allows about ${(limit * 100).toFixed(0)}%.`,
    },
  ];
}

/**
 * Per-panel Play text-area check used by the export gate.
 *
 * Google Play asks marketing text to stay under roughly 20% of the image. This is
 * conservative: it sums the caption boxes a panel actually drew and ignores
 * overlap, so a panel near the edge is flagged early.
 *
 * `panel` is part of the signature so P3 can apply per-type limits; today the
 * 20% cap applies uniformly to every panel type.
 */
export function validatePanelTextArea(
  panel: ContentSlot,
  canvasW: number,
  canvasH: number,
  captions: Array<{ x: number; y: number; w: number; h: number }>,
): { ok: boolean; ratio: number } {
  void panel;
  if (canvasW <= 0 || canvasH <= 0) return { ok: true, ratio: 0 };
  const area = captions.reduce(
    (sum, r) => sum + Math.max(0, r.w) * Math.max(0, r.h),
    0,
  );
  const ratio = area / (canvasW * canvasH);
  return { ok: ratio <= 0.2, ratio };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
