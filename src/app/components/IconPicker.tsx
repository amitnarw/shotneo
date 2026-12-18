/**
 * IconPicker — P3 icon browse for feature/stat panels.
 *
 * Renders a grid of icons from the lucide subset. Emits `onChange(name: string)`.
 * Presentational only; no sprite sheets, no icon font.
 */

import { useState } from "react";
import { ICON_NAMES, drawIcon } from "../../core/icons/lucide";
import { MUTED_SMALL, PANEL, PANEL_HEADING, PANEL_TITLE } from "./ui";

interface IconPickerProps {
  value: string | null;
  onChange(name: string | null): void;
}

const ICON_SIZE = 24;
const ICON_COLOR = "#141414";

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
    <section className={PANEL} aria-label="Icon picker">
      <div className={PANEL_HEADING}>
        <p className={PANEL_TITLE}>Icon</p>
        <span className={`${MUTED_SMALL} text-[12px] whitespace-nowrap`}>Feature panels</span>
      </div>

      <div
        className="icon-grid grid grid-cols-8 gap-2"
        role="radiogroup"
        aria-label="Icon for the selected feature panel"
      >
        {ICON_NAMES.map((name) => {
          const active = value === name;
          const preview = getPreview(name);
          return (
            <button
              key={name}
              type="button"
              role="radio"
              aria-checked={active}
              aria-label={name}
              onClick={() => onChange(name)}
              className={`icon-choice sticker-choice flex min-h-18 cursor-pointer flex-col items-center gap-1 rounded-xl p-1.5 ${active ? "active selected" : ""}`}
            >
              {preview && <img src={preview} alt="" width={ICON_SIZE} height={ICON_SIZE} />}
              <span className="icon-name max-w-full overflow-hidden text-[11px] text-ellipsis text-muted">{name}</span>
            </button>
          );
        })}
        <button
          type="button"
          role="radio"
          aria-checked={value === null}
          aria-label="No icon"
          onClick={() => onChange(null)}
          className={`icon-choice sticker-choice flex min-h-18 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl p-1.5 ${
            value === null ? "active selected" : ""
          }`}
        >
          <span className="icon-none max-w-full overflow-hidden text-sm text-ellipsis text-muted">—</span>
          <span className="icon-name max-w-full overflow-hidden text-[11px] text-ellipsis text-muted">None</span>
        </button>
      </div>

      <p className={MUTED_SMALL}>
        Vector icons drawn on canvas. No sprite sheets or icon fonts.
      </p>
    </section>
  );
}
