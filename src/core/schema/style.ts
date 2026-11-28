/**
 * Typography, colour and icon theming for shotwright.
 *
 * P3 expands the minimal P1 `PanelStyleOverride` into a full theming system:
 * font pairings, per-panel type/colour overrides, colour contrast validation
 * and an inline icon catalogue. Keep it free of React and canvas so templates
 * and the renderer can consume it without UI dependencies.
 */

export type FontFamilyClass = "geometric" | "grotesk" | "serif" | "rounded";

export interface FontFamily {
  id: string;
  label: string;
  class: FontFamilyClass;
  weights: number[];
  asset: string;
  licence: string;
}

export interface TypeStyle {
  pairingId: string;
  headingFamily: string;
  bodyFamily: string;
  headingWeight: 400 | 600 | 700 | 800;
  bodyWeight: 400 | 600;
  scale: number; // 0.85–1.25 clamp
  tracking: number; // -0.03–0.03 (em) clamp
  align: "left" | "center";
  uppercase: "none" | "headline";
}

export interface ColourStyle {
  mode: "adapt" | "manual";
  headline?: string | null; // hex or null = theme fg
  accent?: string | null;
  backgroundBase?: string | null;
}

export interface PanelStyleOverride {
  type?: TypeStyle;
  colour?: ColourStyle;
}

export interface FontPairing {
  id: string;
  label: string;
  heading: string;
  body: string;
  headingWeight: 400 | 600 | 700 | 800;
  bodyWeight: 400 | 600;
}

export const DEFAULT_TYPE_STYLE: TypeStyle = {
  pairingId: "inter-instrument",
  headingFamily: "Inter",
  bodyFamily: "Inter",
  headingWeight: 800,
  bodyWeight: 400,
  scale: 1,
  tracking: 0,
  align: "left",
  uppercase: "none",
};

export const DEFAULT_COLOUR_STYLE: ColourStyle = {
  mode: "adapt",
  headline: null,
  accent: null,
  backgroundBase: null,
};

export const CLAMP_TYPE_STYLE = (style: TypeStyle): TypeStyle => ({
  ...style,
  scale: Math.min(1.25, Math.max(0.85, style.scale)),
  tracking: Math.min(0.03, Math.max(-0.03, style.tracking)),
});
