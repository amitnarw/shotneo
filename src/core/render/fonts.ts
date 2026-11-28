/**
 * Font stacks. Fonts are bundled and loaded before rendering — never rely on a
 * system font, or output changes between machines.
 */
export const FONT_TEXT = '"Inter", system-ui, -apple-system, "Segoe UI", sans-serif';
export const FONT_SERIF = '"Instrument Serif", Georgia, "Times New Roman", serif';

/** Wait for the bundled fonts before the first render. */
export async function ensureFonts(): Promise<void> {
  if (typeof document === "undefined" || !document.fonts) return;
  await Promise.all([
    document.fonts.load(`400 64px "Inter"`),
    document.fonts.load(`600 64px "Inter"`),
    document.fonts.load(`700 64px "Inter"`),
    document.fonts.load(`800 64px "Inter"`),
    document.fonts.load(`400 64px "Instrument Serif"`),
  ]);
  await document.fonts.ready;
}
