/**
 * Lucide-style icon subset — ~40 icons as inline SVG path data.
 *
 * Zero network, zero sprite sheets, no icon font. Every icon is a single `<path>`
 * `d` attribute that `drawIcon` stamps onto a canvas with `ctx.fill()`.
 * Paths are normalized to a 24×24 viewbox and scaled to `size` at draw time.
 *
 * Six entries (star-half, image-minus, lock, unlock, clock, layout) were
 * adapted from the stroke-based Lucide originals into filled shapes derived
 * from the same geometry. They use only absolute M/L/C/Z commands with one
 * segment per letter, which is what `parseSvgPath` below handles.
 */

export interface IconDef {
  name: string;
  path: string;
}

const ICONS: IconDef[] = [
  { name: "star", path: "M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" },
  { name: "star-half", path: "M12 2L9.19 8.63L2 9.24L7.46 13.97L5.82 21L12 17.27Z" },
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
  { name: "image-minus", path: "M5 3L19 3C20.1 3 21 3.9 21 5L21 19C21 20.1 20.1 21 19 21L5 21C3.9 21 3 20.1 3 19L3 5C3 3.9 3.9 3 5 3ZM7 6C6.45 6 6 6.45 6 7L6 17C6 17.55 6.45 18 7 18L17 18C17.55 18 18 17.55 18 17L18 7C18 6.45 17.55 6 17 6ZM9 7.3C9.94 7.3 10.7 8.06 10.7 9C10.7 9.94 9.94 10.7 9 10.7C8.06 10.7 7.3 9.94 7.3 9C7.3 8.06 8.06 7.3 9 7.3ZM6 18L11 12.5L14.2 15.7L15.8 14.2L18 18ZM13.5 7.5L17.7 7.5L17.7 9.2L13.5 9.2Z" },
  { name: "link", path: "M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.73" },
  { name: "link-2", path: "M15.7 13.4l-3.77-3.77a5 5 0 00-7.07 0l-5 5a5 5 0 007.07 7.07l3.77-3.77" },
  { name: "globe", path: "M21 12a9 9 0 00-9-9 9 9 0 00-9 9c0 2.4.8 4.5 2 6.3M3 12c0-4.97 3.24-9.12 7.78-9.83M21 12c0 4.97-3.24 9.12-7.78 9.83" },
  { name: "lock", path: "M5 11L19 11C20.1 11 21 11.9 21 13L21 20C21 21.1 20.1 22 19 22L5 22C3.9 22 3 21.1 3 20L3 13C3 11.9 3.9 11 5 11ZM7 11C7 8.24 9.24 6 12 6C14.76 6 17 8.24 17 11L14.6 11C14.6 9.6 13.47 8.4 12 8.4C10.53 8.4 9.4 9.6 9.4 11ZM12 13.6C11.06 13.6 10.3 14.36 10.3 15.3C10.3 15.94 10.65 16.5 11.2 16.78L10.9 19.2L13.1 19.2L12.8 16.78C13.35 16.5 13.7 15.94 13.7 15.3C13.7 14.36 12.94 13.6 12 13.6Z" },
  { name: "unlock", path: "M5 11L19 11C20.1 11 21 11.9 21 13L21 20C21 21.1 20.1 22 19 22L5 22C3.9 22 3 21.1 3 20L3 13C3 11.9 3.9 11 5 11ZM7 11C7 8.24 9.24 6 12 6C14.1 6 15.9 7.14 16.78 8.82L14.22 10.06C13.62 9.08 12.88 8.4 12 8.4C10.53 8.4 9.4 9.6 9.4 11ZM12 13.6C11.06 13.6 10.3 14.36 10.3 15.3C10.3 15.94 10.65 16.5 11.2 16.78L10.9 19.2L13.1 19.2L12.8 16.78C13.35 16.5 13.7 15.94 13.7 15.3C13.7 14.36 12.94 13.6 12 13.6Z" },
  { name: "key", path: "M21 2l-2 2M7.7 7.7a4.7 4.7 0 010 6.6L8 16l-1 1-5-5-1-1L8 8l1 1 6.3 6.3a4.7 4.7 0 010 6.6 4.7 4.7 0 01-6.6 0L2 16l-1-1 5-5 1 1z" },
  { name: "user", path: "M19 21v-2a4 4 0 00-4-4H9a4 4 0 00-4 4v2" },
  { name: "users", path: "M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" },
  { name: "calendar", path: "M19 4H5a2 2 0 00-2 2v12a2 2 0 002 2h14a2 2 0 002-2V6a2 2 0 00-2-2z" },
  { name: "clock", path: "M12 2C17.52 2 22 6.48 22 12C22 17.52 17.52 22 12 22C6.48 22 2 17.52 2 12C2 6.48 6.48 2 12 2ZM12 4.2C7.69 4.2 4.2 7.69 4.2 12C4.2 16.31 7.69 19.8 12 19.8C16.31 19.8 19.8 16.31 19.8 12C19.8 7.69 16.31 4.2 12 4.2ZM11.1 6.4L12.9 6.4L12.9 12.4L11.1 12.4ZM11.6 12.8L15.7 14.9L16.3 13.1L12.4 11.2ZM12 10.65C12.75 10.65 13.35 11.25 13.35 12C13.35 12.75 12.75 13.35 12 13.35C11.25 13.35 10.65 12.75 10.65 12C10.65 11.25 11.25 10.65 12 10.65Z" },
  { name: "command", path: "M18 3a3 3 0 00-3 3h-1a3 3 0 00-3 3H3a3 3 0 00-3 3v1a3 3 0 003 3h1a3 3 0 003 3v1a3 3 0 003-3h1a3 3 0 003-3V9a3 3 0 00-3-3h-1a3 3 0 00-3-3H9a3 3 0 00-3-3V3a3 3 0 003 3h1a3 3 0 003 3V3a3 3 0 003 3h1a3 3 0 003-3zM9 9H6v3H3V6h3V3h3v3zM18 9h-3v3h3V6h3V3h3v3h3v3h-3z" },
  { name: "layout", path: "M4 3L9 3C9.55 3 10 3.45 10 4L10 9C10 9.55 9.55 10 9 10L4 10C3.45 10 3 9.55 3 9L3 4C3 3.45 3.45 3 4 3ZM15 3L20 3C20.55 3 21 3.45 21 4L21 9C21 9.55 20.55 10 20 10L15 10C14.45 10 14 9.55 14 9L14 4C14 3.45 14.45 3 15 3ZM4 14L9 14C9.55 14 10 14.45 10 15L10 20C10 20.55 9.55 21 9 21L4 21C3.45 21 3 20.55 3 20L3 15C3 14.45 3.45 14 4 14ZM15 14L20 14C20.55 14 21 14.45 21 15L21 20C21 20.55 20.55 21 20 21L15 21C14.45 21 14 20.55 14 20L14 15C14 14.45 14.45 14 15 14Z" },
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
