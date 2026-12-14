import type { Drawable } from "../render/canvas";
import type { BackgroundKind } from "../render/backgrounds";
import type { BackgroundSelection } from "../render/backgrounds/index";
import type { ColourStyle, TypeStyle } from "./style";
import type { BackdropSetting, BadgeSetting, CutoutSetting, StickerSetting, TextFx } from "./media";
import type { Ctx2D, FrameGeometry } from "../render/frames";
import type { Theme } from "../render/theme";

export type StyleFamily = "minimal" | "bold" | "editorial" | "playful" | "dark";
export type TypographyClass = "geometric" | "grotesk" | "serif" | "rounded";
export type ColourTreatment = "monochrome" | "accent" | "duotone" | "full";
export type Density = "hero" | "caption" | "collage";
export type DevicePresentation = "straight" | "tilt3d" | "floating" | "flat";

/**
 * Composition bands, shared by every template. `hero` puts the device at the
 * bottom under a dominant headline, `device-top` leads with the screen,
 * `split` sets copy and device side by side, and `media` is a full-bleed
 * screenshot with the copy over a scrim.
 */
export type LayoutKind = "hero" | "device-top" | "split" | "media";
export type Profile = "ios" | "play";

/** A backdrop image that has already been decoded and paired with its controls. */
export interface ResolvedBackdrop {
  image: Drawable;
  settings: BackdropSetting;
}

/** A cutout image that has already been decoded and paired with its controls. */
export interface ResolvedCutout {
  image: Drawable;
  settings: CutoutSetting;
}

export interface RenderSpec {
  width: number;
  height: number;
  profile: Profile;
  headline: string;
  subhead?: string;
  /**
   * User-supplied app name for the giant background wordmark layer
   * (see render/wordmark.ts). Null/absent = no wordmark, pixels unchanged.
   */
  wordmark?: string | null;
  screenshot: Drawable;
  palette: string[];
  theme: Theme;
  seed: number;
  frame: FrameGeometry;
  /** Composition to use. Defaults to `hero` inside templates that support it. */
  layout?: LayoutKind;
  /**
   * Optional collector for the caption boxes a template actually drew. Used by the
   * Play caption-area test and available to the export validator.
   */
  captions?: Array<{ x: number; y: number; w: number; h: number }>;
  /** Per-panel typography override (falls back to project/template default). */
  style?: TypeStyle | null;
  /** Per-panel colour override (falls back to project/template default). */
  colour?: ColourStyle | null;
  /**
   * Project-level background preset. `null`/absent means "use the template's own
   * background", which keeps pre-P7 projects pixel-identical.
   */
  background?: BackgroundSelection | null;
  /** Decoded app logo, drawn top-left after the panel/template. */
  logo?: Drawable | null;
  /**
   * Decoded backdrop media, painted over the scene background but below the
   * template. `null`/absent means no backdrop layer for this panel.
   */
  backdrop?: ResolvedBackdrop | null;
  /**
   * Decoded cutout media, painted behind or in front of the template art by the
   * render pipeline. Templates may inspect this to compose around it.
   */
  cutout?: ResolvedCutout | null;
  /** P9 type treatments for the primary display text. Null/absent = none. */
  textFx?: TextFx | null;
  /** P9 vector stickers for this panel, already clamped to 0..8 by the caller. */
  stickers?: StickerSetting[] | null;
  /** P9 proof badge. Empty value/label hides it; never generated. */
  badge?: BadgeSetting | null;
  /**
   * Zero-based panel index and the number of panels in the set. Set-level
   * templates and the seamless panorama slicer use these; absent means "not
   * part of a set", which keeps single-render callers unchanged.
   */
  panelIndex?: number;
  panelCount?: number;
  /**
   * Wide backdrop for seamless sets. The pipeline draws only this panel's
   * slice; `null`/absent means the ordinary backdrop path.
   */
  panorama?: { image: Drawable } | null;
}

/**
 * The background a template used to paint for itself before P7 moved the fill
 * into `drawSceneBackground`. Recorded as data so the legacy path can be
 * reproduced exactly without the template drawing it twice.
 */
export interface TemplateScene {
  /** Opaque base colour for the whole surface. */
  base(spec: RenderSpec): string;
  /** Legacy `drawBackground` kind, when the template called it at all. */
  legacy?: BackgroundKind;
  /** Palette passed to the legacy generator. Defaults to `spec.palette`. */
  palette?(spec: RenderSpec): string[];
  /** Whether the legacy generator received the screenshot. Defaults to true. */
  shot?: boolean;
}

export interface TemplateMeta {
  id: string;
  name: string;
  family: StyleFamily;
  typography: TypographyClass;
  colour: ColourTreatment;
  background: BackgroundKind;
  density: Density;
  device: DevicePresentation;
  profiles: Profile[];
  /** How this template's own background was drawn before the central helper. */
  scene?: TemplateScene;
  /** 0..1 — how well this template suits a palette. Used to order the gallery. */
  paletteAffinity(palette: string[]): number;
  render(ctx: Ctx2D, spec: RenderSpec): void;
}

/** Design space every template is authored in. */
export const DESIGN_WIDTH = 1320;
export const DESIGN_HEIGHT = 2868;
