import { darken, dominantAccent, lighten, luminance, mix, withAlpha } from "./color";

export type Vibe = "light" | "dark" | "auto";

export interface Theme {
  bg: string;
  fg: string;
  muted: string;
  accent: string;
  surface: string;
  isDark: boolean;
}

/**
 * Derive a theme from the app's own screenshot palette, so the output looks
 * like it belongs to the app rather than to a stock template.
 */
export function themeFromPalette(palette: string[], vibe: Vibe = "auto"): Theme {
  const accent = dominantAccent(palette);

  let isDark: boolean;
  if (vibe === "dark") isDark = true;
  else if (vibe === "light") isDark = false;
  else {
    const values = palette.length > 0 ? palette : ["#ffffff"];
    const mean = values.reduce((sum, c) => sum + luminance(c), 0) / values.length;
    isDark = mean < 0.42;
  }

  const bg = isDark ? mix("#0b0b0d", accent, 0.12) : mix("#ffffff", accent, 0.035);
  const fg = isDark ? "#f6f6f4" : "#0f0f11";
  const muted = mix(fg, bg, 0.45);
  const surface = isDark ? lighten(bg, 0.07) : darken(bg, 0.025);

  return { bg, fg, muted, accent, surface, isDark };
}

export function accentGlow(theme: Theme, alpha = 0.22): string {
  return withAlpha(theme.accent, alpha);
}
