/**
 * ColourPanel — P3 colour controls.
 *
 * Adapt/manual toggle, headline/accent/background colour swatches + custom
 * picker input. Emits `onChange(colour: ColourStyle)`. Presentational only.
 */

import { useState } from "react";
import type { ColourStyle } from "../../core/schema/style";
import { DEFAULT_COLOUR_STYLE } from "../../core/schema/style";

interface ColourPanelProps {
  colour: ColourStyle | null;
  onChange(colour: ColourStyle): void;
}

function swatchBox(color: string): React.CSSProperties {
  return {
    backgroundColor: color,
    width: 24,
    height: 24,
    borderRadius: 6,
    border: "1px solid rgba(0,0,0,0.12)",
    display: "inline-block",
    cursor: "pointer",
  };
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

  const emit = () => {
    onChange({
      mode,
      headline: headline || null,
      accent: accent || null,
      backgroundBase: backgroundBase || null,
    });
  };

  return (
    <section className="panel" aria-label="Colour">
      <div className="row">
        <h2 style={{ margin: 0, fontSize: 17, letterSpacing: "-0.01em" }}>
          Colour
        </h2>
        <span style={{ marginLeft: "auto", fontSize: 12, color: "var(--muted)" }}>
          Adapt or manual
        </span>
      </div>

      <div style={{ display: "flex", gap: 16, alignItems: "center", marginBottom: 12 }}>
        <input
          id="colour-mode-adapt"
          type="radio"
          value="adapt"
          checked={mode === "adapt"}
          onChange={() => {
            setMode("adapt");
            emit();
          }}
        />
        <label htmlFor="colour-mode-adapt" style={{ fontSize: 12, cursor: "pointer" }}>
          Adapt to app palette
        </label>
        <input
          id="colour-mode-manual"
          type="radio"
          value="manual"
          checked={mode === "manual"}
          onChange={() => {
            setMode("manual");
            emit();
          }}
        />
        <label htmlFor="colour-mode-manual" style={{ fontSize: 12, cursor: "pointer" }}>
          Manual colours
        </label>
      </div>

      {mode === "manual" && (
        <>
          <div className="field">
            <label>Headline</label>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <input
                type="color"
                value={headline || "#000000"}
                onChange={(e) => {
                  setHeadline(e.target.value);
                  emit();
                }}
              />
              <input
                type="text"
                value={headline}
                maxLength={7}
                placeholder="#000000"
                onChange={(e) => {
                  setHeadline(e.target.value);
                  emit();
                }}
                style={{ flex: 1, fontSize: 12, fontFamily: "ui-monospace, SFMono-Regular, monospace" }}
              />
              <span style={swatchBox(headline || "#000000")} />
            </div>
          </div>

          <div className="field">
            <label>Accent</label>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <input
                type="color"
                value={accent || "#7c6cf0"}
                onChange={(e) => {
                  setAccent(e.target.value);
                  emit();
                }}
              />
              <input
                type="text"
                value={accent}
                maxLength={7}
                placeholder="#7c6cf0"
                onChange={(e) => {
                  setAccent(e.target.value);
                  emit();
                }}
                style={{ flex: 1, fontSize: 12, fontFamily: "ui-monospace, SFMono-Regular, monospace" }}
              />
              <span style={swatchBox(accent || "#7c6cf0")} />
            </div>
          </div>

          <div className="field">
            <label>Background base</label>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <input
                type="color"
                value={backgroundBase || "#ffffff"}
                onChange={(e) => {
                  setBackgroundBase(e.target.value);
                  emit();
                }}
              />
              <input
                type="text"
                value={backgroundBase}
                maxLength={7}
                placeholder="#ffffff"
                onChange={(e) => {
                  setBackgroundBase(e.target.value);
                  emit();
                }}
                style={{ flex: 1, fontSize: 12, fontFamily: "ui-monospace, SFMono-Regular, monospace" }}
              />
              <span style={swatchBox(backgroundBase || "#ffffff")} />
            </div>
          </div>
        </>
      )}

      <p className="muted small" style={{ marginTop: 10 }}>
        In adapt mode, colours come from the app's palette. Manual overrides the
        headline, accent, and background base per export.
      </p>
    </section>
  );
}
