/**
 * Media layer data (P8, extended in P9).
 *
 * Assets are project-level so one photo can be reused across panels; the layer
 * settings are per panel, keyed by slot in `ProjectDocument.panelMedia`. Keeping
 * the settings out of `ContentSlot` means a P7 project still parses and renders
 * exactly as it did: media is layered on top of the existing composition rather
 * than becoming part of the content model.
 *
 * P9 adds three decoration groups to the same per-panel record:
 * `textFx` (type treatments), `stickers` (vector primitives) and `badge`
 * (user-typed proof). All default to empty, so a v4 project renders unchanged
 * until the user turns something on.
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
  /**
   * `behind` tucks the cutout under the device; `front` puts it over the device.
   * P9 changed the default to `behind`: a subject painted over the app UI reads
   * as a mistake rather than a composition.
   */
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

/**
 * Type treatments applied to the primary display text of a panel.
 *
 * All colours are opaque hex (or null to inherit the theme). Highlights are
 * drawn per rendered line, so a wrapped headline gets a slab per line rather
 * than one rectangle behind the block.
 */
export interface TextFx {
  highlight: boolean;
  highlightColour: string | null;
  /** 0..1 fraction of the line height. */
  radius: number;
  outline: boolean;
  outlineColour: string | null;
  /** Design pixels at 1320 wide, 1..12. */
  outlineWidth: number;
  gradient: [string, string] | null;
  /** Exact substring (case-insensitive) painted in `emphasisColour`. */
  emphasis: string | null;
  emphasisColour: string | null;
  /**
   * Mixed-voice emphasis: when set, the emphasis word is drawn in this font
   * stack (serif italic inside a sans headline is the premium tell) instead of
   * merely recoloured. Null keeps the headline voice.
   */
  emphasisFamily: string | null;
  /**
   * Sticker-chip emphasis: the emphasis word sits on a rotated saturated chip
   * (the "Sound / Explore / Place" device from pro screenshot sets) instead of
   * a flat colour swap. Requires `emphasis`.
   */
  chip: boolean;
  /** Chip rotation, degrees -12..12. */
  chipRotate: number;
  /** Degrees, -15..15. Rotates the whole type block. */
  rotate: number;
}

export interface StickerSetting {
  glyph: string;
  /** Fractions of canvas width/height, 0..1. */
  x: number;
  y: number;
  /** Fraction of canvas width, 0.03..0.4. */
  size: number;
  /** Degrees, -180..180. */
  rotate: number;
  /** `null` uses the template palette. */
  colour: string | null;
  /** Thick paper outline plus a soft shadow, so it reads as a physical sticker. */
  stickerStyle: boolean;
}

export type BadgeKind = "laurel" | "stars" | "ribbon" | "shield" | "stamp";

export interface BadgeSetting {
  kind: BadgeKind;
  /** Always typed by the user. Empty hides the badge. */
  value: string;
  label: string;
  position: "top-left" | "top-right" | "bottom-left" | "bottom-right";
  /** Light marks for dark grounds; dark marks for light grounds. */
  invert: boolean;
}

export interface PanelMedia {
  backdrop: BackdropSetting | null;
  cutout: CutoutSetting | null;
  textFx: TextFx;
  stickers: StickerSetting[];
  badge: BadgeSetting | null;
}

/**
 * Set-level media (P10): one backdrop sliced across every panel in the set.
 *
 * `panoramaAssetId` points into the same project-level asset library, so a
 * panorama can be reused like any photo. The flag is deliberately separate from
 * the per-panel backdrop: turning seamless on must not silently overwrite what
 * the user configured for a panel, and turning it off restores those pixels.
 */
export interface SetFx {
  seamless: boolean;
  panoramaAssetId: string | null;
}

export const EMPTY_SET_FX: SetFx = {
  seamless: false,
  panoramaAssetId: null,
};

/** Every text treatment off; the default for v4 projects and new panels. */
export const EMPTY_TEXT_FX: TextFx = {
  highlight: false,
  highlightColour: null,
  radius: 0.45,
  outline: false,
  outlineColour: null,
  outlineWidth: 6,
  gradient: null,
  emphasis: null,
  emphasisColour: null,
  emphasisFamily: null,
  chip: false,
  chipRotate: -4,
  rotate: 0,
};

export const EMPTY_PANEL_MEDIA: PanelMedia = {
  backdrop: null,
  cutout: null,
  textFx: EMPTY_TEXT_FX,
  stickers: [],
  badge: null,
};

/** Upload caps, shared by the UI, the schema and the tests. */
export const MEDIA_MAX_ASSETS = 20;
export const MEDIA_MAX_BYTES = 12 * 1024 * 1024;
/** Data URL length cap (base64 is larger than the decoded image). */
export const MEDIA_MAX_DATA_URL = 12_000_000;
export const MEDIA_MAX_EDGE = 2048;
/** A panel may carry at most this many vector stickers. */
export const MEDIA_MAX_STICKERS = 8;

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
  placement: "behind",
  anchor: "left",
  width: 0.44,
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

export function defaultSticker(glyph = "star"): StickerSetting {
  return { glyph, x: 0.5, y: 0.5, size: 0.16, rotate: 0, colour: null, stickerStyle: false };
}

export function hasMedia(media: PanelMedia | null | undefined): boolean {
  return Boolean(media && (media.backdrop || media.cutout));
}

/** True when any P9 decoration is switched on. */
export function hasDecoration(media: PanelMedia | null | undefined): boolean {
  if (!media) return false;
  return (
    hasTextFx(media.textFx) ||
    (Array.isArray(media.stickers) && media.stickers.length > 0) ||
    Boolean(
      media.badge &&
        (media.badge.value ?? "").trim().length > 0 &&
        (media.badge.label ?? "").trim().length > 0,
    )
  );
}

/** True when any treatment would change the pixels of the primary text. */
export function hasTextFx(fx: TextFx | null | undefined): boolean {
  if (!fx) return false;
  return Boolean(
    fx.highlight ||
      fx.outline ||
      fx.gradient ||
      (fx.emphasis && fx.emphasis.trim().length > 0) ||
      Math.abs(fx.rotate) > 0.001,
  );
}

function clamp(value: number, min: number, max: number, fallback: number): number {
  return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
}

function hexOrNull(value: unknown): string | null {
  return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value) ? value : null;
}

export function normaliseTextFx(value: Partial<TextFx> | null | undefined): TextFx {
  const fx = value ?? {};
  const gradient = Array.isArray(fx.gradient) ? fx.gradient : null;
  return {
    highlight: Boolean(fx.highlight),
    highlightColour: hexOrNull(fx.highlightColour),
    radius: clamp(Number(fx.radius), 0, 1, EMPTY_TEXT_FX.radius),
    outline: Boolean(fx.outline),
    outlineColour: hexOrNull(fx.outlineColour),
    outlineWidth: clamp(Number(fx.outlineWidth), 1, 12, EMPTY_TEXT_FX.outlineWidth),
    gradient:
      gradient && gradient.length === 2 ? [hexOrNull(gradient[0]) ?? "#ffffff", hexOrNull(gradient[1]) ?? "#000000"] : null,
    emphasis: typeof fx.emphasis === "string" ? fx.emphasis.slice(0, 80) : null,
    emphasisColour: hexOrNull(fx.emphasisColour),
    emphasisFamily:
      typeof fx.emphasisFamily === "string" &&
      /^(Fraunces|Instrument Serif|Archivo|Inter)\b/.test(fx.emphasisFamily)
        ? fx.emphasisFamily.slice(0, 120)
        : null,
    chip: Boolean(fx.chip),
    chipRotate: clamp(Number(fx.chipRotate), -12, 12, EMPTY_TEXT_FX.chipRotate),
    rotate: clamp(Number(fx.rotate), -15, 15, 0),
  };
}

export function normaliseSticker(value: Partial<StickerSetting>): StickerSetting {
  return {
    glyph: typeof value.glyph === "string" && value.glyph ? value.glyph.slice(0, 40) : "star",
    x: clamp(Number(value.x), 0, 1, 0.5),
    y: clamp(Number(value.y), 0, 1, 0.5),
    size: clamp(Number(value.size), 0.03, 0.4, 0.16),
    rotate: clamp(Number(value.rotate), -180, 180, 0),
    colour: hexOrNull(value.colour),
    stickerStyle: Boolean(value.stickerStyle),
  };
}

/** Clamp the sticker list to the documented maximum (0..8). */
export function clampStickers(stickers: readonly StickerSetting[] | null | undefined): StickerSetting[] {
  if (!Array.isArray(stickers)) return [];
  return stickers.slice(0, MEDIA_MAX_STICKERS).map((sticker) => normaliseSticker(sticker));
}

/** A badge with an empty value or label is hidden, never invented. */
export function badgeVisible(badge: BadgeSetting | null | undefined): badge is BadgeSetting {
  return Boolean(
    badge && (badge.value ?? "").trim().length > 0 && (badge.label ?? "").trim().length > 0,
  );
}

export function normaliseBadge(value: BadgeSetting | null | undefined): BadgeSetting | null {
  if (!value) return null;
  const kinds: BadgeKind[] = ["laurel", "stars", "ribbon", "shield", "stamp"];
  const positions: BadgeSetting["position"][] = ["top-left", "top-right", "bottom-left", "bottom-right"];
  return {
    kind: kinds.includes(value.kind) ? value.kind : "laurel",
    value: typeof value.value === "string" ? value.value.slice(0, 40) : "",
    label: typeof value.label === "string" ? value.label.slice(0, 60) : "",
    position: positions.includes(value.position) ? value.position : "top-left",
    invert: Boolean(value.invert),
  };
}

export function normaliseSetFx(value: Partial<SetFx> | null | undefined): SetFx {
  return {
    seamless: Boolean(value?.seamless),
    panoramaAssetId:
      typeof value?.panoramaAssetId === "string" && value.panoramaAssetId.length > 0
        ? value.panoramaAssetId.slice(0, 160)
        : null,
  };
}

/** Defensive copy for UI/serialisation; unknown values fall back to defaults. */
export function normalisePanelMedia(value: PanelMedia | null | undefined): PanelMedia {
  if (!value) return { ...EMPTY_PANEL_MEDIA };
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
    textFx: normaliseTextFx(value.textFx),
    stickers: clampStickers(value.stickers),
    badge: normaliseBadge(value.badge),
  };
}
