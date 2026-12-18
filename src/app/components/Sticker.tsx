/**
 * Sticker Tile primitives — the chunky app-icon / pill language shared by the
 * hero headline accents, marketing CTAs, buttons, option pickers and section
 * markers. Geometry, tones, lip and press motion live in styles.css
 * (`.sticker-*`); this file adds the small React wrappers plus a compact set
 * of bold glyphs that sit inside a tile.
 */

import type { CSSProperties, HTMLAttributes, ReactNode } from "react";

export type StickerTone =
  | "yellow"
  | "teal"
  | "green"
  | "violet"
  | "pink"
  | "orange"
  | "ink"
  | "paper";

export type StickerGlyphName =
  | "arrow"
  | "arrow-right"
  | "spark"
  | "dots"
  | "poster"
  | "check"
  | "heart"
  | "bolt";

/** Bold single-colour glyph drawn inside a tile. Stroke width is tuned for
 *  the ~50% glyph-to-tile ratio so it stays legible at 18-24px. */
export function StickerGlyph({
  name,
  className = "",
}: {
  name: StickerGlyphName;
  className?: string;
}) {
  const common = {
    viewBox: "0 0 24 24",
    className: `block ${className}`.trim(),
    "aria-hidden": true,
    focusable: "false" as const,
  };
  switch (name) {
    case "arrow":
      return (
        <svg {...common}>
          <path
            d="M7 17 17 7M8.2 7H17v8.8"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "arrow-right":
      return (
        <svg {...common}>
          <path
            d="M4 12h15M13 6l6 6-6 6"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "spark":
      return (
        <svg {...common}>
          <path
            d="M12 2.2l2.35 7.45L21.8 12l-7.45 2.35L12 21.8l-2.35-7.45L2.2 12l7.45-2.35z"
            fill="currentColor"
          />
        </svg>
      );
    case "dots":
      return (
        <svg {...common}>
          <circle cx="7.5" cy="7.5" r="2.4" fill="currentColor" />
          <circle cx="16.5" cy="7.5" r="2.4" fill="currentColor" />
          <circle cx="7.5" cy="16.5" r="2.4" fill="currentColor" />
          <circle cx="16.5" cy="16.5" r="2.4" fill="currentColor" />
        </svg>
      );
    case "poster":
      return (
        <svg {...common}>
          <rect
            x="4.5"
            y="3"
            width="15"
            height="18"
            rx="2.6"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          />
          <rect x="8" y="7.2" width="8" height="1.9" rx="0.95" fill="currentColor" />
          <rect x="8" y="10.6" width="5" height="1.6" rx="0.8" fill="currentColor" opacity="0.55" />
          <circle cx="9.2" cy="16" r="1.25" fill="currentColor" />
          <circle cx="12" cy="16" r="1.25" fill="currentColor" opacity="0.65" />
          <circle cx="14.8" cy="16" r="1.25" fill="currentColor" opacity="0.4" />
        </svg>
      );
    case "check":
      return (
        <svg {...common}>
          <path
            d="M5 12.6l4.4 4.4L19 7.4"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "heart":
      return (
        <svg {...common}>
          <path
            d="M12 20.2l-1.35-1.23C5.4 14.26 2.5 11.62 2.5 8.4A4.9 4.9 0 0 1 7.4 3.5c1.6 0 3.14.75 4.1 1.94l.5.6.5-.6a5.25 5.25 0 0 1 4.1-1.94 4.9 4.9 0 0 1 4.9 4.9c0 3.22-2.9 5.86-8.15 10.57z"
            fill="currentColor"
          />
        </svg>
      );
    case "bolt":
      return (
        <svg {...common}>
          <path d="M13.2 2 4.2 13.6h6.1L9.6 22l9.2-12.4h-6.2z" fill="currentColor" />
        </svg>
      );
  }
}

/** Decorative squircle tile. `size` is the side in px; children (an SVG via
 *  StickerGlyph or a short numeral) scale from it automatically. Decorative
 *  uses must pass aria-hidden. */
export function StickerTile({
  tone = "yellow",
  size = 40,
  tilt = 0,
  className = "",
  children,
  style,
  ...rest
}: {
  tone?: StickerTone;
  size?: number;
  tilt?: number;
  className?: string;
  children?: ReactNode;
  style?: CSSProperties;
} & Omit<HTMLAttributes<HTMLSpanElement>, "children">) {
  return (
    <span
      className={`sticker-tile ${className}`.trim()}
      data-tone={tone}
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.46),
        ...(tilt ? ({ "--sticker-tilt": `${tilt}deg` } as CSSProperties) : null),
        ...style,
      }}
      {...rest}
    >
      {children}
    </span>
  );
}

/** Tiny tilted tile used as a bullet / marker before headings and rows. */
export function StickerDot({
  tone = "yellow",
  tilt = -8,
  className = "",
}: {
  tone?: StickerTone;
  tilt?: number;
  className?: string;
}) {
  return (
    <span
      className={`sticker-dot ${className}`.trim()}
      data-tone={tone}
      style={{ "--sticker-tilt": `${tilt}deg` } as CSSProperties}
      aria-hidden="true"
    />
  );
}

/** Compact list of the tones used by decorative row markers. */
export const STICKER_TONES: readonly StickerTone[] = [
  "yellow",
  "teal",
  "green",
  "violet",
  "pink",
] as const;
