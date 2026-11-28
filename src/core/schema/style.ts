/**
 * Minimal per-panel style overrides.
 *
 * P1 defines the shape; P3 expands it into a full theming system. Keep it small
 * so templates and the renderer can consume it without knowing about the UI.
 */

export interface TypeStyle {
  pairingId: string;
  scale: number;
  tracking: number;
  align: "left" | "center";
}

export interface ColourStyle {
  mode: "adapt" | "manual";
  headline?: string;
  accent?: string;
  backgroundBase?: string;
}

export interface PanelStyleOverride {
  type?: TypeStyle;
  colour?: ColourStyle;
}
