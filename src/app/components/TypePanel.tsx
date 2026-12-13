/**
 * TypePanel — P3 typography controls.
 *
 * Pairing picker (8), weight/scale/tracking sliders, alignment, and case.
 * Emits `onChange(style: TypeStyle)`. Presentational only.
 */

import { useEffect, useMemo, useState } from "react";
import type { TypeStyle } from "../../core/schema/style";
import { DEFAULT_TYPE_STYLE } from "../../core/schema/style";
import { PAIRINGS, PAIRING_BY_ID } from "../../core/render/fonts/catalog";

interface TypePanelProps {
  style: TypeStyle | null;
  onChange(style: TypeStyle): void;
}

const SLIDERS: Array<{
  key: keyof TypeStyle;
  label: string;
  min: number;
  max: number;
  step: number;
  format: (v: number) => string;
}> = [
  {
    key: "scale",
    label: "Scale",
    min: 0.85,
    max: 1.25,
    step: 0.01,
    format: (v) => `${(v * 100).toFixed(0)}%`,
  },
  {
    key: "tracking",
    label: "Tracking",
    min: -0.03,
    max: 0.03,
    step: 0.005,
    format: (v) => `${(v * 100).toFixed(0)}em`,
  },
];

export default function TypePanel({
  style: styleProp,
  onChange,
}: TypePanelProps) {
  const style = styleProp ?? DEFAULT_TYPE_STYLE;

  const [pairingId, setPairingId] = useState(style.pairingId);
  const [headingWeight, setHeadingWeight] = useState(style.headingWeight);
  const [bodyWeight, setBodyWeight] = useState(style.bodyWeight);
  const [scale, setScale] = useState(style.scale);
  const [tracking, setTracking] = useState(style.tracking);
  const [align, setAlign] = useState(style.align);
  const [uppercase, setUppercase] = useState(style.uppercase);

  const currentPairing = useMemo(
    () => PAIRING_BY_ID.get(pairingId) ?? PAIRINGS[0],
    [pairingId],
  );

  // Opening a project replaces the whole style object; mirror it instead of
  // keeping a stale local copy that the next change would write back.
  useEffect(() => {
    if (!styleProp) return;
    setPairingId(styleProp.pairingId);
    setHeadingWeight(styleProp.headingWeight);
    setBodyWeight(styleProp.bodyWeight);
    setScale(styleProp.scale);
    setTracking(styleProp.tracking);
    setAlign(styleProp.align);
    setUppercase(styleProp.uppercase);
  }, [styleProp]);

  /**
   * Emit the complete style in the same event as the visible change. Reading
   * state first would write the previous value back and make every control lag
   * one interaction behind.
   */
  const emit = (patch: Partial<TypeStyle> = {}) => {
    onChange({
      pairingId,
      headingFamily: currentPairing!.heading,
      bodyFamily: currentPairing!.body,
      headingWeight,
      bodyWeight,
      scale,
      tracking,
      align,
      uppercase,
      ...patch,
    });
  };

  return (
    <section className="panel" aria-label="Typography">
      <div className="panel-heading">
        <p style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Typography</p>
        <span className="muted small">Font pairing &amp; style</span>
      </div>

      <label className="field">
        <span>Font pairing</span>
        <select
          value={pairingId}
          onChange={(e) => {
            const id = e.target.value;
            const next = PAIRING_BY_ID.get(id) ?? PAIRINGS[0]!;
            setPairingId(id);
            // Reset weights to the pairing's defaults.
            setHeadingWeight(next.headingWeight);
            setBodyWeight(next.bodyWeight);
            onChange({
              pairingId: id,
              headingFamily: next.heading,
              bodyFamily: next.body,
              headingWeight: next.headingWeight,
              bodyWeight: next.bodyWeight,
              scale,
              tracking,
              align,
              uppercase,
            });
          }}
        >
          {PAIRINGS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>
      </label>

      <div className="two-fields">
        <label className="field">
          <span>Heading weight</span>
          <select
            value={headingWeight}
            onChange={(e) => {
              const weight = Number(e.target.value) as 400 | 600 | 700 | 800;
              setHeadingWeight(weight);
              emit({ headingWeight: weight });
            }}
          >
            {[400, 600, 700, 800].map((w) => (
              <option key={w} value={w}>
                {w}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Body weight</span>
          <select
            value={bodyWeight}
            onChange={(e) => {
              const weight = Number(e.target.value) as 400 | 600;
              setBodyWeight(weight);
              emit({ bodyWeight: weight });
            }}
          >
            {[400, 600].map((w) => (
              <option key={w} value={w}>
                {w}
              </option>
            ))}
          </select>
        </label>
      </div>

      {SLIDERS.map(({ key, label, min, max, step, format }) => {
        const value = key === "scale" ? scale : tracking;
        return (
          <label className="field" key={key}>
            <span>
              {label}
              <span className="field-value">{format(value)}</span>
            </span>
            <input
              type="range"
              min={min}
              max={max}
              step={step}
              value={value}
              onChange={(e) => {
                const v = Number.parseFloat(e.target.value);
                if (key === "scale") setScale(v);
                else setTracking(v);
                emit(key === "scale" ? { scale: v } : { tracking: v });
              }}
            />
          </label>
        );
      })}

      <div className="two-fields">
        <label className="field">
          <span>Alignment</span>
          <select
            value={align}
            onChange={(e) => {
              const next = e.target.value as "left" | "center";
              setAlign(next);
              emit({ align: next });
            }}
          >
            <option value="left">Left</option>
            <option value="center">Center</option>
          </select>
        </label>
        <label className="field">
          <span>Case</span>
          <select
            value={uppercase}
            onChange={(e) => {
              const next = e.target.value as "none" | "headline";
              setUppercase(next);
              emit({ uppercase: next });
            }}
          >
            <option value="none">None</option>
            <option value="headline">Uppercase headline</option>
          </select>
        </label>
      </div>

      <p className="muted small">
        Applies to app and compare panels, which draw your screenshot through a template.
        For statement, feature, stat, proof and CTA headlines use that panel&apos;s Type
        treatment.
      </p>
    </section>
  );
}
