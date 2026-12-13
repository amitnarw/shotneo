/**
 * ColourPanel — P3 colour controls.
 *
 * Adapt/manual toggle, headline/accent/background colour swatches + custom
 * picker input. Emits `onChange(colour: ColourStyle)`. Presentational only.
 */

import { useEffect, useState } from "react";
import type { ColourStyle } from "../../core/schema/style";
import { DEFAULT_COLOUR_STYLE } from "../../core/schema/style";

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
    <section className="panel" aria-label="Colour">
      <div className="panel-heading">
        <p style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Colour</p>
        <span className="muted small">Adapt or manual</span>
      </div>

      <div className="radio-row">
        <input
          id="colour-mode-adapt"
          type="radio"
          value="adapt"
          checked={mode === "adapt"}
          onChange={() => {
            setMode("adapt");
            emit({ mode: "adapt" });
          }}
        />
        <label htmlFor="colour-mode-adapt">Adapt to app palette</label>
        <input
          id="colour-mode-manual"
          type="radio"
          value="manual"
          checked={mode === "manual"}
          onChange={() => {
            setMode("manual");
            emit({ mode: "manual" });
          }}
        />
        <label htmlFor="colour-mode-manual">Manual colours</label>
      </div>

      {mode === "manual" && (
        <>
          <label className="field">
            <span>Headline</span>
            <span className="colour-row">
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
                className="hex-input"
              />
              <span
                className="colour-swatch"
                style={{ backgroundColor: headline || "#000000" }}
              />
            </span>
          </label>

          <label className="field">
            <span>Accent</span>
            <span className="colour-row">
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
                className="hex-input"
              />
              <span
                className="colour-swatch"
                style={{ backgroundColor: accent || "#7c6cf0" }}
              />
            </span>
          </label>

          <label className="field">
            <span>Background base</span>
            <span className="colour-row">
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
                className="hex-input"
              />
              <span
                className="colour-swatch"
                style={{ backgroundColor: backgroundBase || "#ffffff" }}
              />
            </span>
          </label>
        </>
      )}

      <p className="muted small">
        In adapt mode, colours come from the app&apos;s palette. Manual overrides the
        headline, accent and background base on app and compare panels.
      </p>
    </section>
  );
}
