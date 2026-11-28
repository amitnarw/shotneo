/**
 * Text layout for canvas. Canvas has no line breaking, so we implement it once.
 *
 * Everything here is deterministic and testable: measurement is injected, so the
 * pure functions can be unit-tested without a browser.
 */

export type Measure = (text: string) => number;

/** The subset of a 2D context we need. Satisfied by DOM and node canvases. */
export interface TextCtx {
  font: string;
  textAlign: CanvasTextAlign;
  textBaseline: CanvasTextBaseline;
  fillStyle: string | CanvasGradient | CanvasPattern;
  globalAlpha: number;
  measureText(text: string): { width: number };
  fillText(text: string, x: number, y: number): void;
  save(): void;
  restore(): void;
}

export interface TextStyle {
  family: string;
  weight: number;
  fontSize: number;
  /** Multiple of fontSize. */
  lineHeight: number;
  /** Extra tracking in px. Negative is tighter. */
  letterSpacing?: number;
  align?: CanvasTextAlign;
  maxLines?: number;
}

export function fontString(style: Pick<TextStyle, "weight" | "fontSize" | "family">): string {
  return `${style.weight} ${style.fontSize}px ${style.family}`;
}

/**
 * Greedy word wrap. Explicit newlines are honoured.
 * CJK text has no spaces, so a single long "word" is split by character.
 */
export function wrapWords(text: string, maxWidth: number, measure: Measure): string[] {
  const lines: string[] = [];

  for (const paragraph of text.split(/\r?\n/)) {
    const trimmed = paragraph.trim();
    if (!trimmed) {
      lines.push("");
      continue;
    }

    const words = trimmed.split(/\s+/).filter(Boolean);
    const first = words[0];
    if (first === undefined) continue;

    let line = first;

    for (let i = 1; i < words.length; i++) {
      const word = words[i] as string;
      const candidate = `${line} ${word}`;
      if (measure(candidate) <= maxWidth) {
        line = candidate;
      } else {
        lines.push(line);
        line = word;
      }
    }

    // A single word wider than the box: break it by character.
    if (words.length === 1 && measure(line) > maxWidth) {
      let chunk = "";
      const chars = Array.from(line);
      for (let i = 0; i < chars.length; i++) {
        const ch = chars[i] as string;
        if (measure(chunk + ch) > maxWidth && chunk.length > 0) {
          lines.push(chunk);
          chunk = ch;
        } else {
          chunk += ch;
        }
      }
      if (chunk) line = chunk;
      else continue;
    }

    lines.push(line);
  }

  return lines;
}

/**
 * Redistribute words between adjacent lines to even out line lengths.
 * This is what removes the "ragged second line" look of a greedy wrap.
 */
export function balanceLines(lines: string[], maxWidth: number, measure: Measure): string[] {
  if (lines.length < 2) return lines;
  const out = [...lines];

  for (let pass = 0; pass < 4; pass++) {
    let changed = false;
    for (let i = 0; i < out.length - 1; i++) {
      const current = out[i] as string;
      const next = out[i + 1] as string;
      const words = current.split(" ");
      if (words.length <= 1) continue;

      const moved = words[words.length - 1] as string;
      const shortened = words.slice(0, -1).join(" ");
      const lengthened = `${moved} ${next}`;

      if (measure(lengthened) > maxWidth) continue;

      const before = Math.abs(measure(current) - measure(next));
      const after = Math.abs(measure(shortened) - measure(lengthened));
      if (after < before - 1) {
        out[i] = shortened;
        out[i + 1] = lengthened;
        changed = true;
      }
    }
    if (!changed) break;
  }

  return out;
}

export interface FitEnv {
  /** Returns a measure function for a given font size. */
  measureAt(fontSize: number): Measure;
}

export interface FitOptions {
  min?: number;
  max?: number;
  lineHeight: number;
  maxLines?: number;
  balance?: boolean;
}

export interface FitResult {
  fontSize: number;
  lines: string[];
  /** True when even the minimum size could not fit: text was clamped. */
  overflow: boolean;
}

/**
 * Binary-search the largest font size at which the wrapped block fits the box.
 */
export function fitText(
  text: string,
  maxWidth: number,
  maxHeight: number,
  env: FitEnv,
  options: FitOptions,
): FitResult {
  const min = options.min ?? 20;
  const max = options.max ?? 160;
  const maxLines = options.maxLines ?? 4;
  const balance = options.balance ?? true;

  const layoutAt = (size: number): { lines: string[]; fits: boolean } => {
    const measure = env.measureAt(size);
    let lines = wrapWords(text, maxWidth, measure);
    if (balance) lines = balanceLines(lines, maxWidth, measure);
    const height = lines.length * size * options.lineHeight;
    const fits = lines.length <= maxLines && height <= maxHeight;
    return { lines, fits };
  };

  let lo = Math.max(4, Math.round(min));
  let hi = Math.max(lo, Math.round(max));
  let best: { size: number; lines: string[] } | null = null;

  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const { lines, fits } = layoutAt(mid);
    if (fits) {
      best = { size: mid, lines };
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }

  if (best) return { fontSize: best.size, lines: best.lines, overflow: false };

  const fallback = layoutAt(Math.max(4, Math.round(min)));
  return { fontSize: Math.max(4, Math.round(min)), lines: fallback.lines, overflow: true };
}

/**
 * Optical corrections. Large display type needs tighter tracking; small text
 * needs slightly looser tracking. These two lines do most of the work.
 */
export function applyOpticalCorrections(fontSize: number): { letterSpacing: number } {
  if (fontSize > 72) return { letterSpacing: -0.022 * fontSize };
  if (fontSize < 24) return { letterSpacing: 0.01 * fontSize };
  return { letterSpacing: -0.008 * fontSize };
}

/** Build a measure function from a real context, including tracking. */
export function makeCtxMeasure(ctx: TextCtx, style: TextStyle): Measure {
  ctx.font = fontString(style);
  const tracking = style.letterSpacing ?? 0;
  return (text: string) => {
    const base = ctx.measureText(text).width;
    if (tracking === 0) return base;
    const gaps = Math.max(0, Array.from(text).length - 1);
    return base + tracking * gaps;
  };
}

function supportsLetterSpacing(ctx: TextCtx): boolean {
  return "letterSpacing" in ctx;
}

/**
 * Draw already-wrapped lines. `box` is the top-left origin; width is used for
 * alignment only.
 */
export function drawBlock(
  ctx: TextCtx,
  lines: string[],
  style: TextStyle,
  box: { x: number; y: number; w: number },
): void {
  ctx.save();
  ctx.font = fontString(style);
  ctx.textBaseline = "top";
  ctx.textAlign = style.align ?? "left";

  const tracking = style.letterSpacing ?? 0;
  const emulated = tracking !== 0 && !supportsLetterSpacing(ctx);

  if (!emulated && supportsLetterSpacing(ctx)) {
    (ctx as TextCtx & { letterSpacing: string }).letterSpacing = `${tracking}px`;
  }

  const lineHeight = style.fontSize * style.lineHeight;
  const anchorX =
    style.align === "center" ? box.x + box.w / 2 : style.align === "right" ? box.x + box.w : box.x;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] as string;
    const y = box.y + i * lineHeight;

    if (!emulated) {
      ctx.fillText(line, anchorX, y);
      continue;
    }

    // Manual tracking: measure the run, then draw glyph by glyph.
    const chars = Array.from(line);
    const widths = chars.map((c) => ctx.measureText(c).width);
    const total = widths.reduce((a, b) => a + b, 0) + tracking * Math.max(0, chars.length - 1);
    let x =
      style.align === "center" ? anchorX - total / 2 : style.align === "right" ? anchorX - total : anchorX;
    ctx.textAlign = "left";
    for (let j = 0; j < chars.length; j++) {
      ctx.fillText(chars[j] as string, x, y);
      x += (widths[j] as number) + tracking;
    }
  }

  ctx.restore();
}

/** Convenience: fit then draw. `color` is applied explicitly so a caller cannot
 * accidentally draw text in the background colour by inheriting fillStyle. */
export function drawFitted(
  ctx: TextCtx,
  text: string,
  style: TextStyle,
  box: { x: number; y: number; w: number; h: number },
  options: {
    min: number;
    max: number;
    maxLines: number;
    color?: string;
    /** Reports the measured ink box, so caption area can be validated. */
    onMeasure?: (measured: { w: number; h: number }) => void;
  },
): FitResult {
  const env: FitEnv = {
    measureAt: (fontSize) => makeCtxMeasure(ctx, { ...style, fontSize }),
  };
  const result = fitText(text, box.w, box.h, env, {
    min: options.min,
    max: options.max,
    maxLines: options.maxLines,
    lineHeight: style.lineHeight,
  });

  const corrected = applyOpticalCorrections(result.fontSize);
  ctx.save();
  if (options.color) ctx.fillStyle = options.color;
  drawBlock(ctx, result.lines, { ...style, fontSize: result.fontSize, letterSpacing: corrected.letterSpacing }, box);
  ctx.restore();

  if (options.onMeasure) {
    const measure = makeCtxMeasure(ctx, { ...style, fontSize: result.fontSize, letterSpacing: corrected.letterSpacing });
    const widest = result.lines.reduce((max, line) => Math.max(max, measure(line)), 0);
    options.onMeasure({
      w: Math.min(box.w, widest),
      h: result.lines.length * result.fontSize * style.lineHeight,
    });
  }

  return result;
}
