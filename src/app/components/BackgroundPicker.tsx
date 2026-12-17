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
import { FIELD, FIELD_FIELDSET, MUTED_SMALL, PANEL, PANEL_TITLE, ROW } from "./ui";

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
    <section className={PANEL} aria-label="Background catalogue">
      <div className={`${ROW} justify-between`}>
        <p className={PANEL_TITLE}>Background</p>
        <span className="ml-auto text-xs text-muted">Deterministic presets</span>
      </div>

      <button
        type="button"
        aria-pressed={!active}
        onClick={() => onChange(null)}
        className={`mt-2.5 flex w-full cursor-pointer flex-col items-start gap-0.5 rounded-lg px-3 py-2 text-left ${
          !active
            ? "border-2 border-fg bg-[color-mix(in_srgb,var(--fg)_12%,transparent)]"
            : "border border-line bg-transparent"
        }`}
      >
        <span className="text-[13px] font-semibold">Template default</span>
        <span className="muted small text-[13px] text-muted">
          Use the look&apos;s own backdrop, exactly as projects rendered before backgrounds
          existed. Always safe.
        </span>
      </button>

      <div className="my-3 mb-1.5 flex flex-wrap gap-1.5">
        {FAMILIES.map((f) => {
          const isFamily = family === f;
          return (
            <button
              key={f}
              type="button"
              role="tab"
              aria-pressed={isFamily}
              onClick={() => setFamily(f)}
              className={`cursor-pointer rounded-md border px-3 py-1.5 text-xs ${
                isFamily
                  ? "border-fg bg-fg text-page"
                  : "border-line bg-transparent text-fg"
              }`}
            >
              {FAMILY_LABELS[f]}
            </button>
          );
        })}
      </div>

      <div className="mb-3 grid grid-cols-[repeat(auto-fill,minmax(100px,1fr))] gap-2">
        {familyPresets.map((p: BackgroundPreset) => {
          const isPreset = active && current.presetId === p.id;
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={isPreset}
              onClick={() => setPreset(p.id)}
              className={`flex min-h-[120px] cursor-pointer flex-col items-center gap-[5px] rounded-lg p-1.5 ${
                isPreset
                  ? "border-2 border-fg bg-[color-mix(in_srgb,var(--fg)_12%,transparent)]"
                  : "border border-line bg-transparent"
              }`}
            >
              <div className="mb-1 flex min-h-7 gap-[3px]">
                {p.swatches.map((color: string, i: number) => (
                  <span
                    key={i}
                    style={{ backgroundColor: color }}
                    className="inline-block size-6 rounded-md border border-[rgba(0,0,0,0.12)]"
                  />
                ))}
              </div>
              <span className="max-w-full overflow-hidden text-[11px] text-ellipsis text-muted">
                {p.label}
              </span>
            </button>
          );
        })}
      </div>

      <fieldset className={FIELD_FIELDSET}>
        <legend>
          {active ? `Preset: ${currentPreset?.label ?? current.presetId}` : "Template default"}
        </legend>

        {!active && (
          <p className={`${MUTED_SMALL} mt-0`}>
            Choose a preset above to tune its seed, intensity and overlays.
          </p>
        )}

        <div className={`${FIELD} mt-2`}>
          <label>Seed</label>
          <div className="flex items-center gap-1.5">
            <input
              className="w-[110px]"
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
            />
            <button
              type="button"
              onClick={handleSeedShuffle}
              disabled={!active}
              className={`px-2.5 py-0 text-xs ${active ? "cursor-pointer" : "cursor-default"}`}
            >
              Shuffle
            </button>
          </div>
        </div>

        <div className={`${FIELD} mt-2`}>
          <label>Intensity</label>
          <input
            className="w-full"
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={current.intensity}
            disabled={!active}
            onChange={handleIntensity}
          />
          <span className="text-xs text-muted">{(current.intensity * 100).toFixed(0)}%</span>
        </div>

        <div className="mt-2 flex items-center gap-2.5">
          <input
            id="adapt-to-palette"
            type="checkbox"
            checked={current.adaptToPalette}
            disabled={!active}
            onChange={handleAdaptToggle}
          />
          <label htmlFor="adapt-to-palette" className="cursor-pointer text-xs">
            Adapt to app palette
          </label>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-2">
          <label className="text-xs text-muted">Overlays</label>
          {OVERLAYS.map((overlay: Overlay) => {
            const on = current.overlays.includes(overlay);
            return (
              <label
                key={overlay}
                className={`flex items-center gap-[5px] text-xs ${
                  active ? "cursor-pointer" : "cursor-default"
                }`}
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
