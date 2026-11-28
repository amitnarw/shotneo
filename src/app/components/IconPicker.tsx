/**
 * IconPicker — P3 icon browse for feature/stat panels.
 *
 * Renders a grid of icons from the lucide subset. Emits `onChange(name: string)`.
 * Presentational only; no sprite sheets, no icon font.
 */

import { useState } from "react";
import { ICON_NAMES, drawIcon } from "../../core/icons/lucide";

interface IconPickerProps {
  value: string | null;
  onChange(name: string | null): void;
}

const ICON_SIZE = 24;
const ICON_COLOR = "#141414";
const COLS = 8;

function iconToSvgUri(name: string): string {
  // Render the icon to a tiny canvas and return a data URI for the img src.
  // This is only used for the picker preview; the actual render uses drawIcon.
  const canvas = document.createElement("canvas");
  canvas.width = 48;
  canvas.height = 48;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  ctx.clearRect(0, 0, 48, 48);
  drawIcon(ctx, name, 24, ICON_COLOR, 12, 12);
  return canvas.toDataURL("image/png");
}

export default function IconPicker({
  value,
  onChange,
}: IconPickerProps) {
  const [previewCache, setPreviewCache] = useState<Record<string, string>>({});

  const getPreview = (name: string): string => {
    if (previewCache[name]) return previewCache[name];
    const uri = iconToSvgUri(name);
    setPreviewCache((prev) => ({ ...prev, [name]: uri }));
    return uri;
  };

  return (
    <section className="panel" aria-label="Icon picker">
      <div className="row">
        <h2 style={{ margin: 0, fontSize: 17, letterSpacing: "-0.01em" }}>
          Icon
        </h2>
        <span style={{ marginLeft: "auto", fontSize: 12, color: "var(--muted)" }}>
          Feature & stat panels
        </span>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: `repeat(${COLS}, 1fr)`, gap: 8 }}>
        {ICON_NAMES.map((name) => {
          const active = value === name;
          const preview = getPreview(name);
          return (
            <button
              key={name}
              type="button"
              role="radio"
              aria-pressed={active}
              onClick={() => onChange(name)}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 4,
                padding: 6,
                border: active
                  ? "2px solid var(--fg)"
                  : "1px solid var(--line)",
                borderRadius: 8,
                background: active
                  ? "color-mix(in srgb, var(--fg) 12%, transparent)"
                  : "transparent",
                cursor: "pointer",
                minHeight: 72,
              }}
            >
              {preview && <img src={preview} alt={name} width={ICON_SIZE} height={ICON_SIZE} />}
              <span style={{ fontSize: 11, color: "var(--muted)", overflow: "hidden", textOverflow: "ellipsis", maxWidth: "100%" }}>
                {name}
              </span>
            </button>
          );
        })}
        <button
          type="button"
          role="radio"
          aria-pressed={value === null}
          onClick={() => onChange(null)}
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 4,
            padding: 6,
            border: value === null ? "2px solid var(--fg)" : "1px solid var(--line)",
            borderRadius: 8,
            background: value === null ? "color-mix(in srgb, var(--fg) 12%, transparent)" : "transparent",
            cursor: "pointer",
            minHeight: 72,
          }}
        >
          <span style={{ fontSize: 14, color: "var(--muted)" }}>—</span>
          <span style={{ fontSize: 11, color: "var(--muted)" }}>None</span>
        </button>
      </div>

      <p className="muted small" style={{ marginTop: 10 }}>
        Vector icons drawn on canvas. No sprite sheets or icon fonts.
      </p>
    </section>
  );
}
