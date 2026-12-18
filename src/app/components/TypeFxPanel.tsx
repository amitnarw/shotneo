/**
 * TypeFxPanel — P9 controls for the selected panel's type treatments.
 *
 * Presentational: every control emits a complete `TextFx` and lets the builder
 * own persistence. The treatments are independent; combinations are the point.
 */

import type { TextFx } from "../../core/schema/media";
import { CHECK, FIELD, FIELD_LABEL_ROW, FIELD_VALUE, FIELDSET, MUTED_SMALL, ROW } from "./ui";

interface TypeFxPanelProps {
  slot: number;
  value: TextFx;
  onChange(next: TextFx): void;
}

const GRADIENT_DEFAULT: [string, string] = ["#6d28d9", "#a78bfa"];

export default function TypeFxPanel({ slot, value, onChange }: TypeFxPanelProps) {
  const patch = (next: Partial<TextFx>) => onChange({ ...value, ...next });

  return (
    <fieldset className={`${FIELDSET} fx-controls`}>
      <legend>Type treatment</legend>
      <p className={`${MUTED_SMALL} m-0`}>
        Applies to this panel's headline. Highlights follow each wrapped line, never one large
        rectangle. A gradient stays in one hue family; emphasis paints a single word.
      </p>

      <div className={CHECK}>
        <input
          id={`fx-highlight-${slot}`}
          type="checkbox"
          checked={value.highlight}
          aria-label={`Highlight headline on panel ${slot}`}
          onChange={(e) => patch({ highlight: e.target.checked })}
        />
        <label htmlFor={`fx-highlight-${slot}`}>Highlight slab</label>
      </div>
      {value.highlight && (
        <>
          <label className={FIELD}>
            <span className={FIELD_LABEL_ROW}>Highlight colour</span>
            <input
              type="color"
              value={value.highlightColour ?? "#8b7cf6"}
              aria-label={`Highlight colour for panel ${slot}`}
              onChange={(e) => patch({ highlightColour: e.target.value })}
            />
          </label>
          <label className={FIELD}>
            <span className={FIELD_LABEL_ROW}>
              Roundness <span className={FIELD_VALUE}>{Math.round(value.radius * 100)}%</span>
            </span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={value.radius}
              aria-label={`Highlight roundness for panel ${slot}`}
              onChange={(e) => patch({ radius: Number.parseFloat(e.target.value) })}
            />
          </label>
        </>
      )}

      <div className={CHECK}>
        <input
          id={`fx-outline-${slot}`}
          type="checkbox"
          checked={value.outline}
          aria-label={`Outline headline on panel ${slot}`}
          onChange={(e) => patch({ outline: e.target.checked })}
        />
        <label htmlFor={`fx-outline-${slot}`}>Outline</label>
      </div>
      {value.outline && (
        <>
          <label className={FIELD}>
            <span className={FIELD_LABEL_ROW}>Outline colour</span>
            <input
              type="color"
              value={value.outlineColour ?? "#17161c"}
              aria-label={`Outline colour for panel ${slot}`}
              onChange={(e) => patch({ outlineColour: e.target.value })}
            />
          </label>
          <label className={FIELD}>
            <span className={FIELD_LABEL_ROW}>
              Outline width <span className={FIELD_VALUE}>{value.outlineWidth.toFixed(0)} px</span>
            </span>
            <input
              type="range"
              min={1}
              max={12}
              step={0.5}
              value={value.outlineWidth}
              aria-label={`Outline width for panel ${slot}`}
              onChange={(e) => patch({ outlineWidth: Number.parseFloat(e.target.value) })}
            />
          </label>
        </>
      )}

      <div className={CHECK}>
        <input
          id={`fx-gradient-${slot}`}
          type="checkbox"
          checked={value.gradient !== null}
          aria-label={`Gradient fill on panel ${slot}`}
          onChange={(e) => patch({ gradient: e.target.checked ? GRADIENT_DEFAULT : null })}
        />
        <label htmlFor={`fx-gradient-${slot}`}>Gradient fill</label>
      </div>
      {value.gradient && (
        <div className={ROW}>
          <label className={`${FIELD} flex-[1_1_120px]`}>
            <span className={FIELD_LABEL_ROW}>From</span>
            <input
              type="color"
              value={value.gradient[0]}
              aria-label={`Gradient start colour for panel ${slot}`}
              onChange={(e) => patch({ gradient: [e.target.value, value.gradient?.[1] ?? "#ffffff"] })}
            />
          </label>
          <label className={`${FIELD} flex-[1_1_120px]`}>
            <span className={FIELD_LABEL_ROW}>To</span>
            <input
              type="color"
              value={value.gradient[1]}
              aria-label={`Gradient end colour for panel ${slot}`}
              onChange={(e) => patch({ gradient: [value.gradient?.[0] ?? "#000000", e.target.value] })}
            />
          </label>
        </div>
      )}

      <label className={FIELD}>
        <span className={FIELD_LABEL_ROW}>Emphasis word</span>
        <input
          value={value.emphasis ?? ""}
          maxLength={80}
          placeholder="One word from the headline"
          aria-label={`Emphasis word for panel ${slot}`}
          onChange={(e) => patch({ emphasis: e.target.value || null })}
        />
      </label>
      {value.emphasis && (
        <>
          <label className={FIELD}>
            <span className={FIELD_LABEL_ROW}>Emphasis colour</span>
            <input
              type="color"
              value={value.emphasisColour ?? "#7c6cf0"}
              aria-label={`Emphasis colour for panel ${slot}`}
              onChange={(e) => patch({ emphasisColour: e.target.value })}
            />
          </label>
          <div className={CHECK}>
            <input
              id={`fx-chip-${slot}`}
              type="checkbox"
              checked={value.chip}
              aria-label={`Sticker chip behind emphasis word on panel ${slot}`}
              onChange={(e) => patch({ chip: e.target.checked })}
            />
            <label htmlFor={`fx-chip-${slot}`}>Sticker chip behind the word</label>
          </div>
          {value.chip && (
            <label className={FIELD}>
              <span className={FIELD_LABEL_ROW}>
                Chip tilt <span className={FIELD_VALUE}>{(value.chipRotate ?? -4).toFixed(1)}°</span>
              </span>
              <input
                type="range"
                min={-12}
                max={12}
                step={0.5}
                value={value.chipRotate ?? -4}
                aria-label={`Emphasis chip rotation for panel ${slot}`}
                onChange={(e) => patch({ chipRotate: Number.parseFloat(e.target.value) })}
              />
            </label>
          )}
          <label className={FIELD}>
            <span className={FIELD_LABEL_ROW}>Emphasis voice</span>
            <select
              value={value.emphasisFamily ?? ""}
              aria-label={`Emphasis font voice for panel ${slot}`}
              onChange={(e) =>
                patch({ emphasisFamily: e.target.value ? e.target.value : null })
              }
            >
              <option value="">Same as headline</option>
              <option value={'"Fraunces", Georgia, "Times New Roman", serif'}>
                Serif italic (Fraunces)
              </option>
              <option value={'"Instrument Serif", Georgia, "Times New Roman", serif'}>
                Serif italic (Instrument)
              </option>
            </select>
          </label>
        </>
      )}

      <label className={FIELD}>
        <span className={FIELD_LABEL_ROW}>
          Rotation <span className={FIELD_VALUE}>{value.rotate.toFixed(1)}°</span>
        </span>
        <input
          type="range"
          min={-15}
          max={15}
          step={0.5}
          value={value.rotate}
          aria-label={`Headline rotation for panel ${slot}`}
          onChange={(e) => patch({ rotate: Number.parseFloat(e.target.value) })}
        />
      </label>

      <button
        type="button"
        className="sticker-btn sticker-btn-sm self-start"
        data-tone="paper"
        onClick={() =>
          onChange({
            ...value,
            highlight: false,
            outline: false,
            gradient: null,
            emphasis: null,
            emphasisFamily: null,
            chip: false,
            chipRotate: -4,
            rotate: 0,
          })
        }
        aria-label={`Clear type treatment on panel ${slot}`}
      >
        Clear treatment
      </button>
    </fieldset>
  );
}
