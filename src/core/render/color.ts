/** Small colour helpers. All values are 6-digit hex strings. */

export interface Rgb {
  r: number;
  g: number;
  b: number;
}

export function parseHex(hex: string): Rgb {
  const h = hex.replace("#", "").trim();
  const full =
    h.length === 3
      ? h
          .split("")
          .map((c) => c + c)
          .join("")
      : h;
  const n = Number.parseInt(full.slice(0, 6), 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

export function toHex({ r, g, b }: Rgb): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return `#${((clamp(r) << 16) | (clamp(g) << 8) | clamp(b)).toString(16).padStart(6, "0")}`;
}

/** Relative luminance, 0..1. */
export function luminance(hex: string): number {
  const { r, g, b } = parseHex(hex);
  const ch = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b);
}

export function saturation(hex: string): number {
  const { r, g, b } = parseHex(hex);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return max === 0 ? 0 : (max - min) / max;
}

export function mix(a: string, b: string, t: number): string {
  const x = parseHex(a);
  const y = parseHex(b);
  return toHex({
    r: x.r + (y.r - x.r) * t,
    g: x.g + (y.g - x.g) * t,
    b: x.b + (y.b - x.b) * t,
  });
}

export function lighten(hex: string, t: number): string {
  return mix(hex, "#ffffff", t);
}

export function darken(hex: string, t: number): string {
  return mix(hex, "#000000", t);
}

export function withAlpha(hex: string, alpha: number): string {
  const { r, g, b } = parseHex(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** WCAG contrast ratio, 1..21. Used to keep type treatments legible. */
export function contrastRatio(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  const lighter = Math.max(la, lb);
  const darker = Math.min(la, lb);
  return (lighter + 0.05) / (darker + 0.05);
}

export interface Hsl {
  h: number;
  s: number;
  l: number;
}

/** RGB → HSL. Hue is degrees 0..360, saturation and lightness 0..1. */
export function rgbToHsl(hex: string): Hsl {
  const { r, g, b } = parseHex(hex);
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return { h: 0, s: 0, l };
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h: number;
  if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6;
  else if (max === gn) h = ((bn - rn) / d + 2) / 6;
  else h = ((rn - gn) / d + 4) / 6;
  return { h: h * 360, s, l };
}

export function hslToHex({ h, s, l }: Hsl): string {
  const hue = (((h % 360) + 360) % 360) / 360;
  if (s === 0) {
    const v = l * 255;
    return toHex({ r: v, g: v, b: v });
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const channel = (t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  return toHex({
    r: channel(hue + 1 / 3) * 255,
    g: channel(hue) * 255,
    b: channel(hue - 1 / 3) * 255,
  });
}

/** Shortest distance between two hues on the colour wheel, 0..180. */
export function hueDistance(a: string, b: string): number {
  const ha = rgbToHsl(a).h;
  const hb = rgbToHsl(b).h;
  const raw = Math.abs(ha - hb) % 360;
  return raw > 180 ? 360 - raw : raw;
}

/**
 * Keep a headline gradient in one hue family.
 *
 * A two-stop gradient is a lighting cue, not a palette: if the stops sit more
 * than 40° apart on the colour wheel the result reads as two unrelated colours
 * (or, line by line, as a rainbow). The second stop is remapped to a
 * lighter/darker shade of the first instead. A white or black stop is allowed
 * through: it is a tint or shade of the other colour, not a second hue.
 */
export function harmoniseGradient(pair: [string, string]): [string, string] {
  const [first, second] = pair;
  const a = rgbToHsl(first);
  const b = rgbToHsl(second);
  // A white/black stop is a tint or shade of the other colour, not a second hue.
  if (a.s < 0.08 || b.s < 0.08) return [first, second];
  if (hueDistance(first, second) <= 40) return [first, second];
  const lightness = a.l > 0.55 ? Math.max(0.1, a.l - 0.24) : Math.min(0.9, a.l + 0.24);
  return [first, hslToHex({ h: a.h, s: a.s, l: lightness })];
}

/**
 * Return `colour`, or the closest lighter/darker version of it that reaches
 * `min` contrast against `against`. Used for highlight slabs and outlines so a
 * user's requested colour is kept when it is legible and repaired when it is
 * not. Correction moves away from the reference colour, not toward it.
 */
export function ensureContrast(colour: string, against: string, min = 4.5): string {
  if (contrastRatio(colour, against) >= min) return colour;
  const { h, s, l } = rgbToHsl(colour);
  const away = luminance(against) > 0.45 ? -1 : 1;
  let best = colour;
  let bestRatio = contrastRatio(colour, against);
  for (let step = 1; step <= 20; step++) {
    const nextL = Math.min(1, Math.max(0, l + away * step * 0.05));
    const candidate = hslToHex({ h, s, l: nextL });
    const ratio = contrastRatio(candidate, against);
    if (ratio > bestRatio) {
      best = candidate;
      bestRatio = ratio;
    }
    if (ratio >= min) return candidate;
    if (nextL === 0 || nextL === 1) break;
  }
  return bestRatio > contrastRatio(colour, against) ? best : away > 0 ? "#ffffff" : "#000000";
}

/** The most saturated colour in a palette, ignoring near-white and near-black. */
export function dominantAccent(palette: string[], fallback = "#4f46e5"): string {
  const candidates = palette.filter((c) => {
    const l = luminance(c);
    return l > 0.06 && l < 0.94;
  });
  let best: { c: string; s: number } | undefined;
  for (const c of candidates) {
    const s = saturation(c);
    if (!best || s > best.s) best = { c, s };
  }
  return best ? best.c : (palette[0] ?? fallback);
}
