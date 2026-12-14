/**
 * Text layout for canvas. Canvas has no line breaking, so we implement it once.
 *
 * Everything here is deterministic and testable: measurement is injected, so the
 * pure functions can be unit-tested without a browser.
 */

import { harmoniseGradient, luminance } from "./color";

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
  /** Optional: only the treatment paths need these. */
  strokeStyle?: string | CanvasGradient | CanvasPattern;
  lineWidth?: number;
  lineJoin?: CanvasLineJoin;
  lineCap?: CanvasLineCap;
  strokeText?(text: string, x: number, y: number): void;
  createLinearGradient?(x0: number, y0: number, x1: number, y1: number): CanvasGradient;
  letterSpacing?: string;
  translate?(x: number, y: number): void;
  rotate?(angle: number): void;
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
    /** Reports one box per rendered (wrapped) line, for aligned decoration. */
    onLines?: (lines: TextLineBox[]) => void;
    /** P9 type treatments. Absent draws exactly like P8. */
    fx?: TextFxLike | null;
    /** Design-pixel scale for outline width, usually `width / 1320`. */
    fxScale?: number;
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
  const drawStyle: TextStyle = {
    ...style,
    fontSize: result.fontSize,
    letterSpacing: corrected.letterSpacing,
  };
  const lineHeight = result.fontSize * style.lineHeight;
  const measure = makeCtxMeasure(ctx, drawStyle);
  const inkWidth = result.lines.reduce((max, line) => Math.max(max, measure(line)), 0);
  const align = style.align ?? "left";
  const blockWidth = Math.min(box.w, Math.max(1, inkWidth));
  const blockX =
    align === "center" ? box.x + (box.w - blockWidth) / 2 : align === "right" ? box.x + box.w - blockWidth : box.x;
  const blockH = result.lines.length * lineHeight;

  const fx = options.fx ?? null;
  const rotate = fx ? Math.min(15, Math.max(-15, fx.rotate)) : 0;
  const angle = (rotate * Math.PI) / 180;

  ctx.save();
  if (rotate !== 0 && ctx.translate && ctx.rotate) {
    const cx = blockX + blockWidth / 2;
    const cy = box.y + blockH / 2;
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.translate(-cx, -cy);
  }

  if (options.color) ctx.fillStyle = options.color;

  // One gradient for the whole ink block: each line samples the same horizontal
  // ramp, and both stops are visible even when the headline is left-aligned.
  // The pair is harmonised here as well as in `textFxFor`, so a direct caller
  // cannot paint a rainbow by handing this function two unrelated hues.
  let gradient: CanvasGradient | null = null;
  if (fx?.gradient && ctx.createLinearGradient) {
    const pair = harmoniseGradient(fx.gradient);
    gradient = ctx.createLinearGradient(blockX, 0, blockX + blockWidth, 0);
    gradient.addColorStop(0, pair[0]);
    gradient.addColorStop(1, pair[1]);
  }

  const lineBoxes: TextLineBox[] = [];
  for (let i = 0; i < result.lines.length; i++) {
    const line = result.lines[i] as string;
    const y = box.y + i * lineHeight;
    const lineWidth = measure(line);
    const lineX =
      align === "center" ? box.x + (box.w - lineWidth) / 2 : align === "right" ? box.x + box.w - lineWidth : box.x;

    lineBoxes.push({ text: line, x: lineX, y, w: lineWidth, h: lineHeight });

    if (fx?.highlight) {
      drawHighlight(
        ctx,
        fx,
        lineX,
        y,
        lineWidth,
        result.fontSize,
        lineHeight,
        box.w,
        options.color,
      );
    }

    drawLine(ctx, line, lineX, y, drawStyle, {
      color: options.color,
      gradient,
      fx,
      scale: options.fxScale ?? 1,
      measure,
      fontSize: result.fontSize,
    });
  }

  ctx.restore();

  if (options.onLines) options.onLines(lineBoxes);

  if (options.onMeasure) {
    const w = Math.min(box.w, inkWidth);
    const h = blockH;
    if (rotate !== 0) {
      const cos = Math.abs(Math.cos(angle));
      const sin = Math.abs(Math.sin(angle));
      options.onMeasure({ w: w * cos + h * sin, h: w * sin + h * cos });
    } else {
      options.onMeasure({ w, h });
    }
  }

  return result;
}

/** Per-line ink box in unrotated canvas coordinates. */
export interface TextLineBox {
  text: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

/** The subset of `TextFx` the renderer reads; kept structural so text.ts does
 * not depend on the schema module. */
export interface TextFxLike {
  highlight: boolean;
  highlightColour: string | null;
  radius: number;
  outline: boolean;
  outlineColour: string | null;
  outlineWidth: number;
  gradient: [string, string] | null;
  emphasis: string | null;
  emphasisColour: string | null;
  emphasisFamily?: string | null;
  chip?: boolean;
  chipRotate?: number;
  rotate: number;
}

function drawHighlight(
  ctx: TextCtx,
  fx: TextFxLike,
  x: number,
  y: number,
  lineWidth: number,
  fontSize: number,
  lineHeight: number,
  maxWidth: number,
  ink?: string,
): void {
  // Slab padding is capped against the line height, not the font size, so a
  // tight headline cannot grow a heavy band around the glyphs.
  const padX = Math.min(fontSize * 0.16, lineHeight * 0.18);
  const w = Math.min(maxWidth, lineWidth + padX * 2);
  // Slightly shorter than the line box so consecutive slabs read as separate
  // lines rather than one merged rectangle.
  const h = lineHeight * 0.86;
  const left = x - padX;
  const top = y + (lineHeight - h) / 2;
  const radius = Math.min(h / 2, Math.max(0, fx.radius) * (h / 2));
  // No colour means "theme", resolved upstream. This fallback still picks the
  // opposite pole from the glyphs instead of defaulting to a yellow sticker.
  const fallback = luminance(ink ?? "#000000") > 0.45 ? "#1b1a22" : "#f7f3ea";

  ctx.save();
  ctx.fillStyle = fx.highlightColour ?? fallback;
  roundRectPath(ctx, left, top, w, h, radius);
  (ctx as TextCtx & { fill?: () => void }).fill?.();
  ctx.restore();
}

function roundRectPath(ctx: TextCtx, x: number, y: number, w: number, h: number, r: number): void {
  const anyCtx = ctx as TextCtx & {
    beginPath?: () => void;
    moveTo?: (x: number, y: number) => void;
    lineTo?: (x: number, y: number) => void;
    quadraticCurveTo?: (cx: number, cy: number, x: number, y: number) => void;
    closePath?: () => void;
    fill?: () => void;
  };
  if (!anyCtx.beginPath || !anyCtx.moveTo || !anyCtx.lineTo) return;
  const radius = Math.max(0, Math.min(r, Math.min(w, h) / 2));
  anyCtx.beginPath();
  anyCtx.moveTo(x + radius, y);
  anyCtx.lineTo(x + w - radius, y);
  if (anyCtx.quadraticCurveTo) {
    anyCtx.quadraticCurveTo(x + w, y, x + w, y + radius);
    anyCtx.lineTo(x + w, y + h - radius);
    anyCtx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    anyCtx.lineTo(x + radius, y + h);
    anyCtx.quadraticCurveTo(x, y + h, x, y + h - radius);
    anyCtx.lineTo(x, y + radius);
    anyCtx.quadraticCurveTo(x, y, x + radius, y);
  } else {
    anyCtx.lineTo(x + w, y);
    anyCtx.lineTo(x + w, y + h);
    anyCtx.lineTo(x, y + h);
    anyCtx.lineTo(x, y);
  }
  anyCtx.closePath?.();
}

interface LinePaint {
  color?: string;
  gradient: CanvasGradient | null;
  fx: TextFxLike | null;
  scale: number;
  measure: Measure;
  fontSize: number;
}

/**
 * Draw one line. Native letter-spacing gets a single `fillText` (kerning is
 * preserved). Emphasis or emulated tracking falls back to glyph-by-glyph,
 * which is also how a per-character colour change is applied.
 */
function drawLine(
  ctx: TextCtx,
  line: string,
  x: number,
  y: number,
  style: TextStyle,
  paint: LinePaint,
): void {
  const tracking = style.letterSpacing ?? 0;
  const nativeSpacing = supportsLetterSpacing(ctx);
  const emphasis = paint.fx?.emphasis?.trim() ?? "";
  const chars = Array.from(line);
  const ranges = emphasis ? emphasisRanges(line, emphasis) : [];

  ctx.save();
  ctx.textBaseline = "top";
  ctx.textAlign = "left";

  const baseFill = paint.gradient ?? paint.color ?? "#000000";
  const outline = paint.fx?.outline && typeof ctx.strokeText === "function";
  if (outline) {
    ctx.strokeStyle = paint.fx?.outlineColour ?? "#000000";
    ctx.lineWidth = Math.max(1, (paint.fx?.outlineWidth ?? 4) * paint.scale);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
  }

  const setFill = (em: boolean) => {
    if (em && paint.fx?.emphasisColour) ctx.fillStyle = paint.fx.emphasisColour;
    else ctx.fillStyle = baseFill;
  };

  if (ranges.length === 0 && (nativeSpacing || tracking === 0)) {
    if (nativeSpacing) ctx.letterSpacing = `${tracking}px`;
    setFill(false);
    if (outline) ctx.strokeText?.(line, x, y);
    ctx.fillText(line, x, y);
    ctx.restore();
    return;
  }

  // Manual path: reset native tracking so it is not applied twice.
  if (nativeSpacing) ctx.letterSpacing = "0px";

  // Mixed-voice emphasis: the emphasis run switches family (serif italic inside
  // a sans headline). Widths must be measured in the run font or the cursor
  // would drift; the block-level fit still uses the base voice, which is close
  // enough for a one-word run and keeps fit behaviour deterministic.
  const emFamily = paint.fx?.emphasisFamily ?? null;
  const baseFont = `${style.weight} ${style.fontSize}px ${style.family}`;
  const emFont = emFamily ? `italic 600 ${style.fontSize}px ${emFamily}` : null;
  const fontSetter = ctx as TextCtx & { font: string };
  const widths = chars.map((ch, i) => {
    if (emFont && inRanges(i, ranges)) {
      fontSetter.font = emFont;
      const w = ctx.measureText(ch).width;
      fontSetter.font = baseFont;
      return w;
    }
    return ctx.measureText(ch).width;
  });

  // Sticker-chip emphasis: a rotated saturated plate behind the emphasis run,
  // drawn before the glyphs so the word sits on it like a physical sticker.
  const chip = Boolean(paint.fx?.chip && ranges.length > 0);
  let chipInk: string | null = null;
  if (chip) {
    const [start, end] = ranges[0] as [number, number];
    let spanX = x;
    for (let i = 0; i < start; i++) spanX += (widths[i] as number) + tracking;
    let spanW = 0;
    for (let i = start; i < end; i++) spanW += (widths[i] as number) + tracking;
    spanW = Math.max(0, spanW - tracking);
    const chipColour = paint.fx?.emphasisColour ?? "#c9005f";
    chipInk = luminance(chipColour) > 0.45 ? "#17141a" : "#ffffff";
    const padX = style.fontSize * 0.16;
    const chipH = style.fontSize * 1.08;
    // Never let the plate swallow the preceding word: keep a clear gap after
    // the previous glyph (usually the space before the run), rotation included.
    let chipX = spanX - padX;
    let chipW = spanW + padX * 2;
    if (start > 0) {
      const prevEnd = spanX - tracking - (widths[start - 1] as number);
      const minX = prevEnd + style.fontSize * 0.07;
      if (chipX < minX) {
        chipW -= minX - chipX;
        chipX = minX;
      }
    }
    const cx = chipX + chipW / 2;
    const cy = y + style.fontSize * 0.58;
    const chipCtx = ctx as TextCtx & {
      shadowColor?: string; shadowBlur?: number; shadowOffsetX?: number; shadowOffsetY?: number;
      strokeStyle?: string; lineWidth?: number; save?: () => void; restore?: () => void;
      translate?: (x: number, y: number) => void; rotate?: (a: number) => void; fill?: () => void; stroke?: () => void;
    };
    chipCtx.save?.();
    if (chipCtx.translate && chipCtx.rotate) {
      chipCtx.translate(cx, cy);
      chipCtx.rotate(((paint.fx?.chipRotate ?? -4) * Math.PI) / 180);
      chipCtx.translate(-cx, -cy);
    }
    if (chipCtx.shadowColor !== undefined) {
      chipCtx.shadowColor = "rgba(23,20,16,0.28)";
      chipCtx.shadowBlur = style.fontSize * 0.14;
      chipCtx.shadowOffsetX = 0;
      chipCtx.shadowOffsetY = style.fontSize * 0.07;
    }
    ctx.fillStyle = chipColour;
    roundRectPath(ctx, chipX, cy - chipH / 2, chipW, chipH, chipH * 0.32);
    chipCtx.fill?.();
    if (chipCtx.shadowColor !== undefined) chipCtx.shadowBlur = 0;
    if (chipCtx.stroke) {
      chipCtx.strokeStyle = "rgba(255,255,255,0.92)";
      chipCtx.lineWidth = Math.max(1, style.fontSize * 0.045);
      chipCtx.stroke();
    }
    chipCtx.restore?.();
  }

  let cursor = x;

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i] as string;
    const em = inRanges(i, ranges);
    if (emFont) fontSetter.font = em ? emFont : baseFont;
    if (em && chip && chipInk) ctx.fillStyle = chipInk;
    else setFill(em);
    if (outline) ctx.strokeText?.(ch, cursor, y);
    ctx.fillText(ch, cursor, y);
    cursor += (widths[i] as number) + tracking;
  }
  if (emFont) fontSetter.font = baseFont;

  ctx.restore();
}

/** Case-insensitive emphasis range in UTF-16 indices; first occurrence only.
 *
 * Emphasis is a typographic accent on one word, never a second fill colour for
 * a phrase or a whole line. Anything containing whitespace, or matching the
 * complete line, is ignored rather than painted.
 */
export function emphasisRanges(line: string, emphasis: string): Array<[number, number]> {
  const needle = emphasis.trim();
  if (!needle || /\s/.test(needle)) return [];
  if (line.trim().toLowerCase() === needle.toLowerCase()) return [];
  const haystack = line.toLowerCase();
  const lower = needle.toLowerCase();
  const isWord = (ch: string | undefined) => Boolean(ch && /[\p{L}\p{N}]/u.test(ch));
  let from = 0;
  while (from <= haystack.length) {
    const index = haystack.indexOf(lower, from);
    if (index < 0) return [];
    const before = index > 0 ? haystack[index - 1] : undefined;
    const after = haystack[index + lower.length];
    if (!isWord(before) && !isWord(after)) return [[index, index + needle.length]];
    from = index + 1;
  }
  return [];
}

function inRanges(index: number, ranges: Array<[number, number]>): boolean {
  for (const [start, end] of ranges) if (index >= start && index < end) return true;
  return false;
}
