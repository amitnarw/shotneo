/**
 * TypePanel — P3 typography controls.
 *
 * Pairing picker (8), weight/scale/tracking sliders, alignment, and case.
 * Emits `onChange(style: TypeStyle)`. Presentational only.
 */

import { useMemo, useState } from "react";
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

  const emit = () => {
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
    });
  };

  return (
    <section className="panel" aria-label="Typography">
      <div className="panel-heading">
        <h2>Typography</h2>
        <span className="muted small">Font pairing &amp; style</span>
      </div>

      <label className="field">
        <span>Font pairing</span>
        <select
          value={pairingId}
          onChange={(e) => {
            setPairingId(e.target.value);
            // Reset weights to the pairing's defaults.
            setHeadingWeight(currentPairing!.headingWeight);
            setBodyWeight(currentPairing!.bodyWeight);
            emit();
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
              setHeadingWeight(Number(e.target.value) as 400 | 600 | 700 | 800);
              emit();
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
              setBodyWeight(Number(e.target.value) as 400 | 600);
              emit();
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
                emit();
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
              setAlign(e.target.value as "left" | "center");
              emit();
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
              setUppercase(e.target.value as "none" | "headline");
              emit();
            }}
          >
            <option value="none">None</option>
            <option value="headline">Uppercase headline</option>
          </select>
        </label>
      </div>

      <p className="muted small">
        Changes apply to all panels. Scale clamps to 85–125%, tracking to ±0.03em.
      </p>
    </section>
  );
}
