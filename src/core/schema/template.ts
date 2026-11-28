import type { Drawable } from "../render/canvas";
import type { BackgroundKind } from "../render/backgrounds";
import type { ColourStyle, TypeStyle } from "./style";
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

export interface RenderSpec {
  width: number;
  height: number;
  profile: Profile;
  headline: string;
  subhead?: string;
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
  /** 0..1 — how well this template suits a palette. Used to order the gallery. */
  paletteAffinity(palette: string[]): number;
  render(ctx: Ctx2D, spec: RenderSpec): void;
}

/** Design space every template is authored in. */
export const DESIGN_WIDTH = 1320;
export const DESIGN_HEIGHT = 2868;
