/**
 * ColourPanel — P3 colour controls.
 *
 * Adapt/manual toggle, headline/accent/background colour swatches + custom
 * picker input. Emits `onChange(colour: ColourStyle)`. Presentational only.
 */

import { useEffect, useState } from "react";
import type { ColourStyle } from "../../core/schema/style";
import { DEFAULT_COLOUR_STYLE } from "../../core/schema/style";
import { FIELD, FIELD_LABEL_ROW, MUTED_SMALL, PANEL, PANEL_HEADING, PANEL_TITLE } from "./ui";

interface ColourPanelProps {
  colour: ColourStyle | null;
  onChange(colour: ColourStyle): void;
}

export default function ColourPanel({
  colour: colourProp,
  onChange,
}: ColourPanelProps) {
  const colour = colourProp ?? DEFAULT_COLOUR_STYLE;
  const [mode, setMode] = useState(colour.mode);
  const [headline, setHeadline] = useState(colour.headline ?? "");
  const [accent, setAccent] = useState(colour.accent ?? "");
  const [backgroundBase, setBackgroundBase] = useState(colour.backgroundBase ?? "");

  const emit = (patch: Partial<ColourStyle> = {}) => {
    onChange({
      mode,
      headline: headline || null,
      accent: accent || null,
      backgroundBase: backgroundBase || null,
      ...patch,
    });
  };

  // Opening a project can replace the colour style; mirror it so the manual
  // hex fields and mode radios do not describe the previous project.
  useEffect(() => {
    if (!colourProp) return;
    setMode(colourProp.mode);
    setHeadline(colourProp.headline ?? "");
    setAccent(colourProp.accent ?? "");
    setBackgroundBase(colourProp.backgroundBase ?? "");
  }, [colourProp]);

  return (
    <section className={PANEL} aria-label="Colour">
      <div className={PANEL_HEADING}>
        <p className={PANEL_TITLE}>Colour</p>
        <span className={`${MUTED_SMALL} text-[12px] whitespace-nowrap`}>Adapt or manual</span>
      </div>

      <div className="radio-row flex flex-wrap items-center gap-2">
        <label
          className={`sticker-choice relative inline-flex min-h-11 cursor-pointer items-center rounded-full px-3.5 py-2 text-xs font-semibold has-[input:focus-visible]:[outline:3px_solid_var(--focus)] has-[input:focus-visible]:outline-offset-2 ${
            mode === "adapt" ? "selected" : ""
          }`}
        >
          <input
            id="colour-mode-adapt"
            className="sr-only"
            type="radio"
            value="adapt"
            checked={mode === "adapt"}
            onChange={() => {
              setMode("adapt");
              emit({ mode: "adapt" });
            }}
          />
          Adapt to app palette
        </label>
        <label
          className={`sticker-choice relative inline-flex min-h-11 cursor-pointer items-center rounded-full px-3.5 py-2 text-xs font-semibold has-[input:focus-visible]:[outline:3px_solid_var(--focus)] has-[input:focus-visible]:outline-offset-2 ${
            mode === "manual" ? "selected" : ""
          }`}
        >
          <input
            id="colour-mode-manual"
            className="sr-only"
            type="radio"
            value="manual"
            checked={mode === "manual"}
            onChange={() => {
              setMode("manual");
              emit({ mode: "manual" });
            }}
          />
          Manual colours
        </label>
      </div>

      {mode === "manual" && (
        <>
          <label className={FIELD}>
            <span className={FIELD_LABEL_ROW}>Headline</span>
            <span className="colour-row flex items-center gap-2 [&_input[type=color]]:h-8 [&_input[type=color]]:w-[34px] [&_input[type=color]]:rounded-md [&_input[type=color]]:border [&_input[type=color]]:border-line [&_input[type=color]]:bg-transparent [&_input[type=color]]:p-0.5">
              <input
                type="color"
                aria-label="Headline colour picker"
                value={headline || "#000000"}
                onChange={(e) => {
                  setHeadline(e.target.value);
                  emit({ headline: e.target.value });
                }}
              />
              <input
                type="text"
                aria-label="Headline colour hex"
                value={headline}
                maxLength={7}
                placeholder="#000000"
                onChange={(e) => {
                  setHeadline(e.target.value);
                  emit({ headline: e.target.value });
                }}
                className="hex-input min-w-0 flex-1 font-mono text-xs"
              />
              <span
                className="colour-swatch inline-block size-6 flex-none rounded-md border border-line"
                style={{ backgroundColor: headline || "#000000" }}
              />
            </span>
          </label>

          <label className={FIELD}>
            <span className={FIELD_LABEL_ROW}>Accent</span>
            <span className="colour-row flex items-center gap-2 [&_input[type=color]]:h-8 [&_input[type=color]]:w-[34px] [&_input[type=color]]:rounded-md [&_input[type=color]]:border [&_input[type=color]]:border-line [&_input[type=color]]:bg-transparent [&_input[type=color]]:p-0.5">
              <input
                type="color"
                aria-label="Accent colour picker"
                value={accent || "#7c6cf0"}
                onChange={(e) => {
                  setAccent(e.target.value);
                  emit({ accent: e.target.value });
                }}
              />
              <input
                type="text"
                aria-label="Accent colour hex"
                value={accent}
                maxLength={7}
                placeholder="#7c6cf0"
                onChange={(e) => {
                  setAccent(e.target.value);
                  emit({ accent: e.target.value });
                }}
                className="hex-input min-w-0 flex-1 font-mono text-xs"
              />
              <span
                className="colour-swatch inline-block size-6 flex-none rounded-md border border-line"
                style={{ backgroundColor: accent || "#7c6cf0" }}
              />
            </span>
          </label>

          <label className={FIELD}>
            <span className={FIELD_LABEL_ROW}>Background base</span>
            <span className="colour-row flex items-center gap-2 [&_input[type=color]]:h-8 [&_input[type=color]]:w-[34px] [&_input[type=color]]:rounded-md [&_input[type=color]]:border [&_input[type=color]]:border-line [&_input[type=color]]:bg-transparent [&_input[type=color]]:p-0.5">
              <input
                type="color"
                aria-label="Background colour picker"
                value={backgroundBase || "#ffffff"}
                onChange={(e) => {
                  setBackgroundBase(e.target.value);
                  emit({ backgroundBase: e.target.value });
                }}
              />
              <input
                type="text"
                aria-label="Background colour hex"
                value={backgroundBase}
                maxLength={7}
                placeholder="#ffffff"
                onChange={(e) => {
                  setBackgroundBase(e.target.value);
                  emit({ backgroundBase: e.target.value });
                }}
                className="hex-input min-w-0 flex-1 font-mono text-xs"
              />
              <span
                className="colour-swatch inline-block size-6 flex-none rounded-md border border-line"
                style={{ backgroundColor: backgroundBase || "#ffffff" }}
              />
            </span>
          </label>
        </>
      )}

      <p className={MUTED_SMALL}>
        In adapt mode, colours come from the app&apos;s palette. Manual overrides the
        headline, accent and background base on app and compare panels.
      </p>
    </section>
  );
}
