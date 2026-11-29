/**
 * BackgroundPicker — P2 background catalogue UI.
 *
 * Family tabs, cheap swatch grid (120 px CSS thumbnails — no full renders on
 * load), seed shuffle, intensity slider, overlay toggles. Emits
 * `onChange(selection: BackgroundSelection | null)`.
 *
 * `null` is a real choice, not a missing value: it means "use the template's own
 * backdrop", which is also what every pre-P7 project renders. The option is
 * labelled "Template default" so the difference is visible.
 *
 * Presentational only: it never renders a preset's full canvas, just the cheap
 * `swatches` hex thumbnails.
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import type { BackgroundPreset } from "../../core/render/backgrounds/index";
import type { BackgroundFamily, BackgroundSelection } from "../../core/render/backgrounds/index";
import { DEFAULT_SELECTION, getPreset, presetsByFamily } from "../../core/render/backgrounds/index";
import type { Overlay } from "../../core/render/backgrounds/overlays";
import { OVERLAYS } from "../../core/render/backgrounds/overlays";

const FAMILIES: BackgroundFamily[] = [
  "solid",
  "gradient",
  "mesh",
  "geometry",
  "organic",
  "atmosphere",
  "app",
  "art",
];

const FAMILY_LABELS: Record<BackgroundFamily, string> = {
  solid: "Solid",
  gradient: "Gradient",
  mesh: "Mesh",
  geometry: "Geometry",
  organic: "Organic",
  atmosphere: "Atmosphere",
  app: "App",
  art: "Art",
};

function swatchBox(color: string): React.CSSProperties {
  return {
    backgroundColor: color,
    width: 24,
    height: 24,
    borderRadius: 6,
    border: "1px solid rgba(0,0,0,0.12)",
    display: "inline-block",
  };
}

interface BackgroundPickerProps {
  selection: BackgroundSelection | null;
  onChange(selection: BackgroundSelection | null): void;
}

export default function BackgroundPicker({ selection, onChange }: BackgroundPickerProps) {
  const [family, setFamily] = useState<BackgroundFamily>(() => {
    const preset = selection ? getPreset(selection.presetId) : undefined;
    return preset?.family ?? "solid";
  });

  // Opening a project can change the preset family without a click here.
  useEffect(() => {
    if (!selection) return;
    const preset = getPreset(selection.presetId);
    if (preset) setFamily(preset.family);
  }, [selection?.presetId]);

  const familyPresets = useMemo(() => presetsByFamily(family), [family]);
  const active = selection !== null;
  const current = selection ?? DEFAULT_SELECTION;
  const currentPreset = getPreset(current.presetId);

  const setPreset = useCallback(
    (id: string) => {
      const p = getPreset(id);
      if (!p) return;
      onChange({ ...current, presetId: p.id, overlays: [] });
    },
    [onChange, current],
  );

  const toggleOverlay = useCallback(
    (overlay: Overlay) => {
      if (!selection) return;
      const next = selection.overlays.includes(overlay)
        ? selection.overlays.filter((o: string) => o !== overlay)
        : [...selection.overlays, overlay];
      onChange({ ...selection, overlays: next });
    },
    [onChange, selection],
  );

  const handleSeedShuffle = useCallback(() => {
    if (!selection) return;
    onChange({ ...selection, seed: Math.floor(Math.random() * 10_000) });
  }, [onChange, selection]);

  const handleIntensity = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      if (!selection) return;
      const value = Number.parseFloat(event.target.value);
      onChange({ ...selection, intensity: Number.isNaN(value) ? 0.5 : value });
    },
    [onChange, selection],
  );

  const handleAdaptToggle = useCallback(() => {
    if (!selection) return;
    onChange({ ...selection, adaptToPalette: !selection.adaptToPalette });
  }, [onChange, selection]);

  return (
    <section className="panel" aria-label="Background catalogue">
      <div className="row">
        <h2 style={{ margin: 0, fontSize: 17, letterSpacing: "-0.01em" }}>Background</h2>
        <span style={{ marginLeft: "auto", fontSize: 12, color: "var(--muted)" }}>
          Deterministic presets
        </span>
      </div>

      <button
        type="button"
        aria-pressed={!active}
        onClick={() => onChange(null)}
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
          gap: 2,
          width: "100%",
          marginTop: 10,
          padding: "8px 12px",
          textAlign: "left",
          border: !active ? "2px solid var(--fg)" : "1px solid var(--line)",
          borderRadius: 8,
          background: !active ? "color-mix(in srgb, var(--fg) 12%, transparent)" : "transparent",
          cursor: "pointer",
        }}
      >
        <span style={{ fontSize: 13, fontWeight: 600 }}>Template default</span>
        <span className="muted small">
          Use the look&apos;s own backdrop, exactly as projects rendered before backgrounds
          existed. Always safe.
        </span>
      </button>

      <div style={{ display: "flex", gap: 6, margin: "12px 0 6px", flexWrap: "wrap" }}>
        {FAMILIES.map((f) => {
          const isFamily = family === f;
          return (
            <button
              key={f}
              type="button"
              role="tab"
              aria-pressed={isFamily}
              onClick={() => setFamily(f)}
              style={{
                padding: "6px 12px",
                fontSize: 12,
                border: isFamily ? "1px solid var(--fg)" : "1px solid var(--line)",
                borderRadius: 6,
                background: isFamily ? "var(--fg)" : "transparent",
                color: isFamily ? "var(--bg)" : "var(--fg)",
                cursor: "pointer",
              }}
            >
              {FAMILY_LABELS[f]}
            </button>
          );
        })}
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(100px, 1fr))",
          gap: 8,
          marginBottom: 12,
        }}
      >
        {familyPresets.map((p: BackgroundPreset) => {
          const isPreset = active && current.presetId === p.id;
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={isPreset}
              onClick={() => setPreset(p.id)}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 5,
                padding: 6,
                border: isPreset ? "2px solid var(--fg)" : "1px solid var(--line)",
                borderRadius: 8,
                background: isPreset
                  ? "color-mix(in srgb, var(--fg) 12%, transparent)"
                  : "transparent",
                cursor: "pointer",
                minHeight: 120,
              }}
            >
              <div style={{ display: "flex", gap: 3, marginBottom: 4, minHeight: 28 }}>
                {p.swatches.map((color: string, i: number) => (
                  <span key={i} style={swatchBox(color)} />
                ))}
              </div>
              <span
                style={{
                  fontSize: 11,
                  color: "var(--muted)",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  maxWidth: "100%",
                }}
              >
                {p.label}
              </span>
            </button>
          );
        })}
      </div>

      <fieldset className="field" style={{ minWidth: 0 }}>
        <legend>
          {active ? `Preset: ${currentPreset?.label ?? current.presetId}` : "Template default"}
        </legend>

        {!active && (
          <p className="muted small" style={{ marginTop: 0 }}>
            Choose a preset above to tune its seed, intensity and overlays.
          </p>
        )}

        <div className="field">
          <label>Seed</label>
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <input
              type="number"
              min={0}
              max={9999}
              value={current.seed}
              disabled={!active}
              onChange={(e) => {
                if (!selection) return;
                const v = Number.parseInt(e.target.value, 10);
                onChange({ ...selection, seed: Number.isNaN(v) ? selection.seed : v });
              }}
              style={{ width: 110 }}
            />
            <button
              type="button"
              onClick={handleSeedShuffle}
              disabled={!active}
              style={{ padding: "0 10px", fontSize: 12, cursor: active ? "pointer" : "default" }}
            >
              Shuffle
            </button>
          </div>
        </div>

        <div className="field">
          <label>Intensity</label>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={current.intensity}
            disabled={!active}
            onChange={handleIntensity}
            style={{ width: "100%" }}
          />
          <span style={{ fontSize: 12, color: "var(--muted)" }}>
            {(current.intensity * 100).toFixed(0)}%
          </span>
        </div>

        <div style={{ display: "flex", gap: 10, alignItems: "center", marginTop: 8 }}>
          <input
            id="adapt-to-palette"
            type="checkbox"
            checked={current.adaptToPalette}
            disabled={!active}
            onChange={handleAdaptToggle}
          />
          <label htmlFor="adapt-to-palette" style={{ fontSize: 12, cursor: "pointer" }}>
            Adapt to app palette
          </label>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", marginTop: 8 }}>
          <label style={{ fontSize: 12, color: "var(--muted)" }}>Overlays</label>
          {OVERLAYS.map((overlay: Overlay) => {
            const on = current.overlays.includes(overlay);
            return (
              <label
                key={overlay}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 5,
                  cursor: active ? "pointer" : "default",
                  fontSize: 12,
                }}
              >
                <input
                  type="checkbox"
                  checked={on}
                  disabled={!active}
                  onChange={() => toggleOverlay(overlay)}
                />
                {overlay}
              </label>
            );
          })}
        </div>
      </fieldset>
    </section>
  );
}
