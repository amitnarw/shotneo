/**
 * Media layer data (P8).
 *
 * Assets are project-level so one photo can be reused across panels; the layer
 * settings are per panel, keyed by slot in `ProjectDocument.panelMedia`. Keeping
 * the settings out of `ContentSlot` means a P7 project still parses and renders
 * exactly as it did: media is layered on top of the existing composition rather
 * than becoming part of the content model.
 *
 * Every field is bounded. The renderer clamps again, because a hand-edited
 * project file must never be able to push the device off the canvas or leave the
 * output transparent.
 */

export type MediaKind = "photo" | "cutout";

export interface MediaAsset {
  id: string;
  name: string;
  kind: MediaKind;
  width: number;
  height: number;
  /** `data:image/jpeg;base64,…` for photos, `data:image/png;base64,…` for cutouts. */
  dataUrl: string;
}

export interface BackdropSetting {
  assetId: string;
  fit: "cover" | "contain";
  /** 1 = fill the canvas; 0.5..3. */
  scale: number;
  /** Fractions of the canvas width/height, -0.5..0.5. */
  offsetX: number;
  offsetY: number;
  /** Degrees, -15..15. */
  rotate: number;
  /** 0.1..1. */
  opacity: number;
  /** Design pixels at 1320 wide, 0..40. */
  blur: number;
  /** [shadows, highlights] or null for the photo's own colour. */
  duotone: [string, string] | null;
  /** 0..0.7. Drawn as a bottom-heavy gradient over the photo. */
  scrim: number;
}

export interface CutoutSetting {
  assetId: string;
  placement: "behind" | "front";
  anchor: "left" | "right" | "center";
  /** Fraction of canvas width, 0.2..1.2. */
  width: number;
  /** Fraction of canvas height, -0.5..0.5. Bottom-anchored. */
  offsetY: number;
  flip: boolean;
  /** Degrees, -20..20. */
  rotate: number;
  shadow: boolean;
}

export interface PanelMedia {
  backdrop: BackdropSetting | null;
  cutout: CutoutSetting | null;
}

export const EMPTY_PANEL_MEDIA: PanelMedia = { backdrop: null, cutout: null };

/** Upload caps, shared by the UI, the schema and the tests. */
export const MEDIA_MAX_ASSETS = 20;
export const MEDIA_MAX_BYTES = 12 * 1024 * 1024;
/** Data URL length cap (base64 is larger than the decoded image). */
export const MEDIA_MAX_DATA_URL = 12_000_000;
export const MEDIA_MAX_EDGE = 2048;

export const BACKDROP_DEFAULTS = {
  fit: "cover",
  scale: 1,
  offsetX: 0,
  offsetY: 0,
  rotate: 0,
  opacity: 1,
  blur: 0,
  duotone: null,
  scrim: 0.35,
} as const satisfies Omit<BackdropSetting, "assetId">;

export const CUTOUT_DEFAULTS = {
  placement: "front",
  anchor: "right",
  width: 0.72,
  offsetY: 0,
  flip: false,
  rotate: 0,
  shadow: true,
} as const satisfies Omit<CutoutSetting, "assetId">;

export function defaultBackdrop(assetId: string): BackdropSetting {
  return { assetId, ...BACKDROP_DEFAULTS };
}

export function defaultCutout(assetId: string): CutoutSetting {
  return { assetId, ...CUTOUT_DEFAULTS };
}

export function hasMedia(media: PanelMedia | null | undefined): boolean {
  return Boolean(media && (media.backdrop || media.cutout));
}

/** Defensive copy for UI/serialisation; unknown values fall back to defaults. */
export function normalisePanelMedia(value: PanelMedia | null | undefined): PanelMedia {
  if (!value) return { backdrop: null, cutout: null };
  return {
    backdrop: value.backdrop
      ? {
          ...BACKDROP_DEFAULTS,
          ...value.backdrop,
          duotone: value.backdrop.duotone
            ? [value.backdrop.duotone[0], value.backdrop.duotone[1]]
            : null,
        }
      : null,
    cutout: value.cutout ? { ...CUTOUT_DEFAULTS, ...value.cutout } : null,
  };
}
