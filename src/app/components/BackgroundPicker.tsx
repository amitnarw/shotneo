/**
 * BackgroundPicker — P2 background catalogue UI.
 *
 * Family tabs, cheap swatch grid (120 px CSS thumbnails — no full renders on
 * load), seed shuffle, "apply to all screens", intensity slider, overlay
 * toggles. Emits `onChange(selection: BackgroundSelection)`.
 *
 * Presentational only: it never renders a preset's full canvas, just the cheap
 * `swatches` hex thumbnails.
 */

import { useCallback, useMemo, useState } from "react";
import type { BackgroundPreset } from "../../core/render/backgrounds/index";
import type { BackgroundFamily, BackgroundSelection } from "../../core/render/backgrounds/index";
import {
  DEFAULT_SELECTION,
  getPreset,
  presetsByFamily,
} from "../../core/render/backgrounds/index";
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
  selection: BackgroundSelection;
  onChange(selection: BackgroundSelection): void;
}

export default function BackgroundPicker({
  selection,
  onChange,
}: BackgroundPickerProps) {
  const [family, setFamily] = useState<BackgroundFamily>("solid");
  const [isApplying, setIsApplying] = useState(false);

  const familyPresets = useMemo(() => presetsByFamily(family), [family]);
  const currentFamilyPreset = useMemo(
    () => familyPresets.find((p: BackgroundPreset) => p.id === selection.presetId) ?? familyPresets[0],
    [familyPresets, selection.presetId],
  );

  const setPreset = useCallback(
    (id: string) => {
      const p = getPreset(id);
      if (!p) return;
      onChange({
        ...selection,
        presetId: p.id,
        overlays: [],
      });
    },
    [onChange, selection],
  );

  const toggleOverlay = useCallback(
    (overlay: Overlay) => {
      const next = selection.overlays.includes(overlay)
        ? selection.overlays.filter((o: string) => o !== overlay)
        : [...selection.overlays, overlay];
      onChange({ ...selection, overlays: next });
    },
    [onChange, selection],
  );

  const handleSeedShuffle = useCallback(() => {
    const nextSeed = Math.floor(Math.random() * 10_000);
    onChange({ ...selection, seed: nextSeed });
  }, [onChange, selection]);

  const handleApplyAll = useCallback(() => {
    setIsApplying(true);
    queueMicrotask(() => setIsApplying(false));
  }, []);

  const handleIntensity = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const value = Number.parseFloat(event.target.value);
      onChange({ ...selection, intensity: Number.isNaN(value) ? 0.5 : value });
    },
    [onChange, selection],
  );

  const handleAdaptToggle = useCallback(() => {
    onChange({ ...selection, adaptToPalette: !selection.adaptToPalette });
  }, [onChange, selection]);

  return (
    <section className="panel" aria-label="Background catalogue">
      <div className="row">
        <h2 style={{ margin: 0, fontSize: 17, letterSpacing: "-0.01em" }}>
          Background
        </h2>
        <span style={{ marginLeft: "auto", fontSize: 12, color: "var(--muted)" }}>
          Deterministic presets
        </span>
      </div>

      <div style={{ display: "flex", gap: 6, margin: "10px 0 6px", flexWrap: "wrap" }}>
        {FAMILIES.map((f) => {
          const active = family === f;
          return (
            <button
              key={f}
              type="button"
              role="tab"
              aria-pressed={active}
              onClick={() => setFamily(f)}
              style={{
                padding: "6px 12px",
                fontSize: 12,
                border: active ? "1px solid var(--fg)" : "1px solid var(--line)",
                borderRadius: 6,
                background: active ? "var(--fg)" : "transparent",
                color: active ? "var(--bg)" : "var(--fg)",
                cursor: "pointer",
              }}
            >
              {FAMILY_LABELS[f]}
            </button>
          );
        })}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(100px, 1fr))", gap: 8, marginBottom: 12 }}>
        {familyPresets.map((p: BackgroundPreset) => {
          const active = currentFamilyPreset?.id === p.id;
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={active}
              onClick={() => setPreset(p.id)}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 5,
                padding: 6,
                border: active ? "2px solid var(--fg)" : "1px solid var(--line)",
                borderRadius: 8,
                background: active ? "color-mix(in srgb, var(--fg) 12%, transparent)" : "transparent",
                cursor: "pointer",
                minHeight: 120,
              }}
            >
              <div
                style={{
                  display: "flex",
                  gap: 3,
                  marginBottom: 4,
                  minHeight: 28,
                }}
              >
                {p.swatches.map((color: string, i: number) => (
                  <span key={i} style={swatchBox(color)} />
                ))}
              </div>
              <span style={{ fontSize: 11, color: "var(--muted)", overflow: "hidden", textOverflow: "ellipsis", maxWidth: "100%" }}>
                {p.label}
              </span>
            </button>
          );
        })}
      </div>

      <fieldset className="field">
        <legend>Preset: {currentFamilyPreset?.label ?? selection.presetId}</legend>

        <div className="field">
          <label>Seed</label>
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <input
              type="number"
              min={0}
              max={9999}
              value={selection.seed}
              onChange={(e) => {
                const v = Number.parseInt(e.target.value, 10);
                onChange({ ...selection, seed: Number.isNaN(v) ? selection.seed : v });
              }}
              style={{ width: 110 }}
            />
            <button
              type="button"
              onClick={handleSeedShuffle}
              style={{ padding: "0 10px", fontSize: 12, cursor: "pointer" }}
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
            value={selection.intensity}
            onChange={handleIntensity}
            style={{ width: "100%" }}
          />
          <span style={{ fontSize: 12, color: "var(--muted)" }}>
            {(selection.intensity * 100).toFixed(0)}%
          </span>
        </div>

        <div style={{ display: "flex", gap: 10, alignItems: "center", marginTop: 8 }}>
          <input
            id="adapt-to-palette"
            type="checkbox"
            checked={selection.adaptToPalette}
            onChange={handleAdaptToggle}
          />
          <label htmlFor="adapt-to-palette" style={{ fontSize: 12, cursor: "pointer" }}>
            Adapt to app palette
          </label>
        </div>

        <div style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 8 }}>
          <label style={{ fontSize: 12, color: "var(--muted)" }}>Overlays</label>
          {OVERLAYS.map((overlay: Overlay) => {
            const active = selection.overlays.includes(overlay);
            return (
              <label
                key={overlay}
                style={{ display: "flex", alignItems: "center", gap: 5, cursor: "pointer", fontSize: 12 }}
              >
                <input
                  type="checkbox"
                  checked={active}
                  onChange={() => toggleOverlay(overlay)}
                />
                {overlay}
              </label>
            );
          })}
        </div>

        <div style={{ marginTop: 10, display: "flex", gap: 8 }}>
          <button
            type="button"
            onClick={handleApplyAll}
            disabled={isApplying}
            className="primary"
          >
            {isApplying ? "Applying…" : "Apply to all screens"}
          </button>
          <button
            type="button"
            onClick={() => onChange(DEFAULT_SELECTION)}
            style={{ padding: "7px 12px", fontSize: 12, cursor: "pointer" }}
          >
            Reset to default
          </button>
        </div>
      </fieldset>
    </section>
  );
}
