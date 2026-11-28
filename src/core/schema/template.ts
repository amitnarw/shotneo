import type { Drawable } from "../render/canvas";
import type { BackgroundKind } from "../render/backgrounds";
import type { Ctx2D, FrameGeometry } from "../render/frames";
import type { Theme } from "../render/theme";

export type StyleFamily = "minimal" | "bold" | "editorial" | "playful" | "dark";
export type TypographyClass = "geometric" | "grotesk" | "serif" | "rounded";
export type ColourTreatment = "monochrome" | "accent" | "duotone" | "full";
export type Density = "hero" | "caption" | "collage";
export type DevicePresentation = "straight" | "tilt3d" | "floating" | "flat";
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
