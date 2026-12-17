/**
 * BadgePanel — P9 user-typed proof block.
 *
 * Values and labels are never generated. A badge with an empty value or label
 * is hidden by the renderer, so a half-filled block cannot ship as an invented
 * rating or award.
 */

import type { BadgeSetting } from "../../core/schema/media";
import { badgeVisible } from "../../core/schema/media";
import { CHECK, FIELD, FIELD_LABEL_ROW, FIELDSET, MUTED_SMALL } from "./ui";

interface BadgePanelProps {
  slot: number;
  value: BadgeSetting | null;
  onChange(next: BadgeSetting | null): void;
}

const BLANK: BadgeSetting = {
  kind: "laurel",
  value: "",
  label: "",
  position: "top-left",
  invert: false,
};

export default function BadgePanel({ slot, value, onChange }: BadgePanelProps) {
  const badge = value ?? BLANK;
  const enabled = value !== null;
  const patch = (next: Partial<BadgeSetting>) => onChange({ ...badge, ...next });

  return (
    <fieldset className={`${FIELDSET} badge-controls`}>
      <legend>Proof badge</legend>
      <p className={`${MUTED_SMALL} m-0`}>
        Only what you type is drawn. Leave either field empty and the badge disappears.
      </p>

      <div className={CHECK}>
        <input
          id={`badge-on-${slot}`}
          type="checkbox"
          checked={enabled}
          aria-label={`Show proof badge on panel ${slot}`}
          onChange={(e) => onChange(e.target.checked ? { ...BLANK } : null)}
        />
        <label htmlFor={`badge-on-${slot}`}>Show badge</label>
      </div>

      {enabled && (
        <>
          <label className={FIELD}>
            <span className={FIELD_LABEL_ROW}>Style</span>
            <select
              value={badge.kind}
              aria-label={`Badge style for panel ${slot}`}
              onChange={(e) => patch({ kind: e.target.value as BadgeSetting["kind"] })}
            >
              <option value="laurel">Laurel</option>
              <option value="stars">Star row</option>
              <option value="ribbon">Ribbon</option>
              <option value="shield">Shield</option>
              <option value="stamp">Circular stamp</option>
            </select>
          </label>
          <label className={FIELD}>
            <span className={FIELD_LABEL_ROW}>Value</span>
            <input
              value={badge.value}
              maxLength={40}
              placeholder={badge.kind === "stars" ? "5" : "Your own words"}
              aria-label={`Badge value for panel ${slot}`}
              onChange={(e) => patch({ value: e.target.value })}
            />
          </label>
          <label className={FIELD}>
            <span className={FIELD_LABEL_ROW}>Label</span>
            <input
              value={badge.label}
              maxLength={60}
              placeholder="e.g. App Store rating"
              aria-label={`Badge label for panel ${slot}`}
              onChange={(e) => patch({ label: e.target.value })}
            />
          </label>
          <label className={FIELD}>
            <span className={FIELD_LABEL_ROW}>Position</span>
            <select
              value={badge.position}
              aria-label={`Badge position for panel ${slot}`}
              onChange={(e) => patch({ position: e.target.value as BadgeSetting["position"] })}
            >
              <option value="top-left">Top left</option>
              <option value="top-right">Top right</option>
              <option value="bottom-left">Bottom left</option>
              <option value="bottom-right">Bottom right</option>
            </select>
          </label>
          <div className={CHECK}>
            <input
              id={`badge-invert-${slot}`}
              type="checkbox"
              checked={badge.invert}
              aria-label={`Invert badge colours on panel ${slot}`}
              onChange={(e) => patch({ invert: e.target.checked })}
            />
            <label htmlFor={`badge-invert-${slot}`}>Light marks for a dark ground</label>
          </div>
          <p className={`${MUTED_SMALL} m-0`}>
            {badgeVisible(badge)
              ? "Visible on the panel."
              : "Hidden until both the value and the label are filled in."}
          </p>
        </>
      )}
    </fieldset>
  );
}
