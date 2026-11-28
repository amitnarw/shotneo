/**
 * Lucide-style icon subset — ~40 icons as inline SVG path data.
 *
 * Zero network, zero sprite sheets, no icon font. Every icon is a single `<path>`
 * `d` attribute that `drawIcon` stamps onto a canvas with `ctx.fill()`.
 * Paths are normalized to a 24×24 viewbox and scaled to `size` at draw time.
 */

export interface IconDef {
  name: string;
  path: string;
}

const ICONS: IconDef[] = [
  { name: "star", path: "M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" },
  { name: "star-half", path: "M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" },
  { name: "heart", path: "M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41 0.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" },
  { name: "shield", path: "M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z" },
  { name: "check", path: "M20 6L9 17l-5-5z" },
  { name: "check-circle", path: "M22 11c0-5-4-9-9-9-5 0-9 4-9 9 0 1 0 2 .1 3 .2 1 .6 1.9 1.3 2.6 1.2 1.3 2.8 2.2 4.4 2.2 1 0 2-.2 2.8-.6 1.2-.7 2.2-1.7 2.9-2.8.7-1 1-2.1 1-3.2 0-1.9-.9-3.6-2.2-4.8-1-.9-2.2-1.4-3.5-1.4-1.8 0-3.5.8-4.6 2.2-1.1 1.4-1.7 3-1.7 4.7 0 4 3.3 7.2 7.4 7.9.4.1.8.2 1.3.2 1 0 2-.4 2.7-.9 1.8-1.2 2.8-2.9 2.8-4.7 0-1.1-.3-2.1-.8-2.9 1.2-.1 2.3-.1 3.4.1 1.1.2 2.1.8 2.9 1.7" },
  { name: "x", path: "M18 6L6 18M6 6l12 12" },
  { name: "play", path: "M5 3l14 12-14 12z" },
  { name: "pause", path: "M10 5v14l11-7z" },
  { name: "arrow-right", path: "M5 12h14L12 2l0 10-10 10z" },
  { name: "arrow-left", path: "M19 12H5l7-7 0 10-7-7z" },
  { name: "arrow-up", path: "M12 19l7-7-7-7v14z" },
  { name: "arrow-down", path: "M12 5l7 7-7 7V5z" },
  { name: "chevron-right", path: "M9 18l6-6-6-6" },
  { name: "chevron-left", path: "M15 18l-6-6 6-6" },
  { name: "chevron-up", path: "M18 15l-6-6 6-6" },
  { name: "chevron-down", path: "M6 15l6 6-6 6" },
  { name: "plus", path: "M12 5v14M5 12h14" },
  { name: "minus", path: "M5 12h14" },
  { name: "menu", path: "M3 12h18M3 6h18M3 18h18" },
  { name: "x-circle", path: "M12 22c5.52 0 10-4.48 10-10S17.52 2 12 2 2 6.48 2 12s4.48 10 10 10z" },
  { name: "alert-circle", path: "M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.99 3.65 9.09 8.43 9.87l-.17 1.14A1 1 0 003 22h18a1 1 0 001-1c0-4.99-3.65-9.09-8.43-9.87l.17-1.14A9.9 9.9 0 0022 12z" },
  { name: "alert-triangle", path: "M21.73 18l-8-14a.5.5 0 00-.46 0l-8 14A.5.5 0 004 21h16a.5.5 0 00.73-.39zM12 9l3.33 7h-6.66L12 9zM12 17a1 1 0 100-2 1 1 0 000 2z" },
  { name: "info", path: "M12 22c5.52 0 10-4.48 10-10S17.52 2 12 2 2 6.48 2 12s4.48 10 10 10zM13 15h-2v-4h2v4z" },
  { name: "help-circle", path: "M12 22c5.52 0 10-4.48 10-10S17.52 2 12 2 2 6.48 2 12s4.48 10 10 10zM13.1 13h-2.2c-.3 0-.6-.3-.6-.6v-1c0-.3.3-.6.6-.6h2.2c.3 0 .6.3.6.6v1c0 .3-.3.6-.6.6z" },
  { name: "copy", path: "M16 4h2a2 2 0 012 2v14a2 2 0 01-2 2H8a2 2 0 01-2-2V6a2 2 0 012-2h2m0 0V4a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2h8a2 2 0 002-2z" },
  { name: "download", path: "M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3" },
  { name: "upload", path: "M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12" },
  { name: "trash", path: "M3 6h18M19 6v14c0 1.1-0.9 2-2 2H7c-1.1 0-2-0.9-2-2V6m16 0V5a2 2 0 00-2-2H9a2 2 0 00-2-2H7a2 2 0 00-2 2v1m16 0v14c0 1.1-0.9 2-2 2H7c-1.1 0-2-0.9-2-2V6m16 0v14c0 1.1-0.9 2-2 2H7c-1.1 0-2-0.9-2-2V6m16 0V6" },
  { name: "edit", path: "M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7M18.6 8.6l-12.8 12.8L4 21.6l12.8-12.8z" },
  { name: "save", path: "M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z" },
  { name: "image", path: "M18 6H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V8a2 2 0 00-2-2z" },
  { name: "image-minus", path: "M18 6H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V8a2 2 0 00-2-2z" },
  { name: "link", path: "M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.73" },
  { name: "link-2", path: "M15.7 13.4l-3.77-3.77a5 5 0 00-7.07 0l-5 5a5 5 0 007.07 7.07l3.77-3.77" },
  { name: "globe", path: "M21 12a9 9 0 00-9-9 9 9 0 00-9 9c0 2.4.8 4.5 2 6.3M3 12c0-4.97 3.24-9.12 7.78-9.83M21 12c0 4.97-3.24 9.12-7.78 9.83" },
  { name: "lock", path: "M12 17a5 5 0 01-5-5V7a5 5 0 0110 0v5a5 5 0 01-5 5z" },
  { name: "unlock", path: "M12 17a5 5 0 01-5-5V7a5 5 0 0110 0v5a5 5 0 01-5 5z" },
  { name: "key", path: "M21 2l-2 2M7.7 7.7a4.7 4.7 0 010 6.6L8 16l-1 1-5-5-1-1L8 8l1 1 6.3 6.3a4.7 4.7 0 010 6.6 4.7 4.7 0 01-6.6 0L2 16l-1-1 5-5 1 1z" },
  { name: "user", path: "M19 21v-2a4 4 0 00-4-4H9a4 4 0 00-4 4v2" },
  { name: "users", path: "M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" },
  { name: "calendar", path: "M19 4H5a2 2 0 00-2 2v12a2 2 0 002 2h14a2 2 0 002-2V6a2 2 0 00-2-2z" },
  { name: "clock", path: "M12 22c5.52 0 10-4.48 10-10S17.52 2 12 2 2 6.48 2 12s4.48 10 10 10z" },
  { name: "command", path: "M18 3a3 3 0 00-3 3h-1a3 3 0 00-3 3H3a3 3 0 00-3 3v1a3 3 0 003 3h1a3 3 0 003 3v1a3 3 0 003-3h1a3 3 0 003-3V9a3 3 0 00-3-3h-1a3 3 0 00-3-3H9a3 3 0 00-3-3V3a3 3 0 003 3h1a3 3 0 003 3V3a3 3 0 003 3h1a3 3 0 003-3zM9 9H6v3H3V6h3V3h3v3zM18 9h-3v3h3V6h3V3h3v3h3v3h-3z" },
  { name: "layout", path: "M3 21h18V3H3z" },
];

export const ICON_NAMES: string[] = ICONS.map((i) => i.name);

export function iconPath(name: string): string {
  const icon = ICONS.find((i) => i.name === name);
  if (!icon) throw new Error(`Unknown icon: ${name}`);
  return icon.path;
}

/** Resolve an icon name to path data, falling back to "star" when unknown. */
export function resolveIcon(name: string | null | undefined): string {
  if (!name) return iconPath("star");
  try {
    return iconPath(name);
  } catch {
    return iconPath("star");
  }
}

/**
 * Draw an icon onto a canvas context.
 * Paths are authored in a 24×24 viewbox and scaled to `size`.
 */
export function drawIcon(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  name: string,
  size: number,
  color: string,
  x: number,
  y: number,
): void {
  const path = resolveIcon(name);
  ctx.save();
  ctx.fillStyle = color;
  const scale = size / 24;
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  // Begin a new path from the SVG `d` data.
  ctx.beginPath();
  parseSvgPath(ctx, path);
  ctx.fill();
  ctx.restore();
}

/** Minimal SVG path parser supporting M, L, C, Q, Z, and relative variants. */
function parseSvgPath(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  d: string,
): void {
  // Tokenise into command letters and number sequences. SVG paths can concatenate
  // coordinates without spaces (e.g. "-1.64-7.03"), so we extract numbers with a
  // regex rather than splitting on whitespace.
  const tokens = d.match(/([MLCQZmlcqz])|([-+]?[0-9]*\.?[0-9]+(?:[eE][-+]?[0-9]+)?)/g);
  if (!tokens) return;

  let i = 0;
  let cx = 0;
  let cy = 0;

  while (i < tokens.length) {
    const token = tokens[i] as string;
    const upper = token.toUpperCase();

    if (upper === "M" || upper === "L" || upper === "C" || upper === "Q" || upper === "Z") {
      const rel = token === token.toLowerCase();
      const cmd = upper;
      i++;

      // Collect the numeric arguments for this command.
      const argCount = cmd === "M" || cmd === "L" ? 2 : cmd === "C" ? 6 : cmd === "Q" ? 4 : 0;
      const nums: number[] = [];
      for (let n = 0; n < argCount && i < tokens.length; n++) {
        const next = tokens[i] as string;
        if (next.length === 1 && "MLCQZmlcqz".includes(next)) break;
        nums.push(Number(next));
        i++;
      }

      const nx = (n: number) => (rel ? cx + n : n);
      const ny = (n: number) => (rel ? cy + n : n);

      switch (cmd) {
        case "M":
          cx = nx(nums[0] as number);
          cy = ny(nums[1] as number);
          ctx.moveTo(cx, cy);
          break;
        case "L":
          cx = nx(nums[0] as number);
          cy = ny(nums[1] as number);
          ctx.lineTo(cx, cy);
          break;
        case "C": {
          const x1 = nx(nums[0] as number);
          const y1 = ny(nums[1] as number);
          const x2 = nx(nums[2] as number);
          const y2 = ny(nums[3] as number);
          cx = nx(nums[4] as number);
          cy = ny(nums[5] as number);
          ctx.bezierCurveTo(x1, y1, x2, y2, cx, cy);
          break;
        }
        case "Q": {
          const x1 = nx(nums[0] as number);
          const y1 = ny(nums[1] as number);
          cx = nx(nums[2] as number);
          cy = ny(nums[3] as number);
          ctx.quadraticCurveTo(x1, y1, cx, cy);
          break;
        }
        case "Z":
          ctx.closePath();
          cx = 0;
          cy = 0;
          break;
      }
    } else {
      i++;
    }
  }
}
