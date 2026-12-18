/**
 * StickerPanel — P9 picker and per-sticker controls.
 *
 * The picker grid mirrors `STICKER_GLYPHS` exactly, so the UI cannot offer a
 * glyph the renderer does not have. Adding stops at the schema cap (8); the
 * renderer clamps again as a trust-boundary defence.
 */

import type { StickerSetting } from "../../core/schema/media";
import { MEDIA_MAX_STICKERS, defaultSticker } from "../../core/schema/media";
import { STICKER_GLYPHS, stickerLabel } from "../../core/render/media/stickers";
import { CHECK, FIELD, FIELD_FIELDSET, FIELD_LABEL_ROW, FIELD_VALUE, FIELDSET, MUTED_SMALL, ROW } from "./ui";

interface StickerPanelProps {
  slot: number;
  value: StickerSetting[];
  onChange(next: StickerSetting[]): void;
}

export default function StickerPanel({ slot, value, onChange }: StickerPanelProps) {
  const add = (glyph: string) => {
    if (value.length >= MEDIA_MAX_STICKERS) return;
    // Fan new stickers around the centre so a quick series does not stack.
    const index = value.length;
    const angle = (index / MEDIA_MAX_STICKERS) * Math.PI * 2;
    onChange([
      ...value,
      {
        ...defaultSticker(glyph),
        x: Math.min(0.9, Math.max(0.1, 0.5 + Math.cos(angle) * 0.28)),
        y: Math.min(0.9, Math.max(0.12, 0.5 + Math.sin(angle) * 0.28)),
        stickerStyle: true,
      },
    ]);
  };

  const patch = (index: number, next: Partial<StickerSetting>) => {
    onChange(value.map((sticker, i) => (i === index ? { ...sticker, ...next } : sticker)));
  };

  return (
    <fieldset className={`${FIELDSET} sticker-controls`}>
      <legend>
        Stickers <span className="muted small text-[13px] text-muted">({value.length}/{MEDIA_MAX_STICKERS})</span>
      </legend>
      <p className={`${MUTED_SMALL} m-0`}>
        Vector shapes only. They sit over the device and under the type.
      </p>

      <div className="sticker-grid my-1 mb-2 grid grid-cols-[repeat(auto-fill,minmax(88px,1fr))] gap-1.25" role="group" aria-label={`Sticker picker for panel ${slot}`}>
        {STICKER_GLYPHS.map((glyph) => (
          <button
            key={glyph}
            type="button"
            className="sticker-choice min-h-11 overflow-hidden rounded-xl px-2 py-1 text-left text-[11px] leading-[1.15] text-ellipsis whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-45"
            disabled={value.length >= MEDIA_MAX_STICKERS}
            aria-label={`Add ${stickerLabel(glyph)} sticker to panel ${slot}`}
            onClick={() => add(glyph)}
          >
            {stickerLabel(glyph)}
          </button>
        ))}
      </div>

      {value.length === 0 ? (
        <p className={`${MUTED_SMALL} m-0`}>
          No stickers. Add one above; the renderer allows up to {MEDIA_MAX_STICKERS}.
        </p>
      ) : (
        value.map((sticker, index) => (
          <fieldset
            key={`${sticker.glyph}-${index}`}
            className={`${FIELD_FIELDSET} mt-1`}
            aria-label={`Sticker ${index + 1} on panel ${slot}`}
          >
            <legend>
              {index + 1}. {stickerLabel(sticker.glyph)}
            </legend>
            <div className={ROW}>
              <label className={`${FIELD} mt-1 flex-[1_1_110px]`}>
                <span className={FIELD_LABEL_ROW}>
                  X <span className={FIELD_VALUE}>{sticker.x.toFixed(2)}</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={sticker.x}
                  aria-label={`Sticker ${index + 1} horizontal position on panel ${slot}`}
                  onChange={(e) => patch(index, { x: Number.parseFloat(e.target.value) })}
                />
              </label>
              <label className={`${FIELD} mt-1 flex-[1_1_110px]`}>
                <span className={FIELD_LABEL_ROW}>
                  Y <span className={FIELD_VALUE}>{sticker.y.toFixed(2)}</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={sticker.y}
                  aria-label={`Sticker ${index + 1} vertical position on panel ${slot}`}
                  onChange={(e) => patch(index, { y: Number.parseFloat(e.target.value) })}
                />
              </label>
            </div>
            <label className={`${FIELD} mt-1`}>
              <span className={FIELD_LABEL_ROW}>
                Size <span className={FIELD_VALUE}>{Math.round(sticker.size * 100)}%</span>
              </span>
              <input
                type="range"
                min={0.03}
                max={0.4}
                step={0.01}
                value={sticker.size}
                aria-label={`Sticker ${index + 1} size on panel ${slot}`}
                onChange={(e) => patch(index, { size: Number.parseFloat(e.target.value) })}
              />
            </label>
            <label className={`${FIELD} mt-1`}>
              <span className={FIELD_LABEL_ROW}>
                Rotation <span className={FIELD_VALUE}>{sticker.rotate.toFixed(0)}°</span>
              </span>
              <input
                type="range"
                min={-180}
                max={180}
                step={1}
                value={sticker.rotate}
                aria-label={`Sticker ${index + 1} rotation on panel ${slot}`}
                onChange={(e) => patch(index, { rotate: Number.parseFloat(e.target.value) })}
              />
            </label>
            <label className={`${FIELD} mt-1`}>
              <span className={FIELD_LABEL_ROW}>Colour</span>
              <input
                type="color"
                value={sticker.colour ?? "#7c6cf0"}
                aria-label={`Sticker ${index + 1} colour on panel ${slot}`}
                onChange={(e) => patch(index, { colour: e.target.value })}
              />
            </label>
            <div className={`${CHECK} mt-1`}>
              <input
                id={`sticker-style-${slot}-${index}`}
                type="checkbox"
                checked={sticker.stickerStyle}
                aria-label={`Sticker ${index + 1} paper outline and shadow on panel ${slot}`}
                onChange={(e) => patch(index, { stickerStyle: e.target.checked })}
              />
              <label htmlFor={`sticker-style-${slot}-${index}`}>Sticker style</label>
            </div>
            <button
              type="button"
              className="sticker-btn sticker-btn-sm self-start"
              data-tone="paper"
              onClick={() => onChange(value.filter((_, i) => i !== index))}
              aria-label={`Remove sticker ${index + 1} from panel ${slot}`}
            >
              Remove sticker
            </button>
          </fieldset>
        ))
      )}

      {value.length >= MEDIA_MAX_STICKERS && (
        <p className={`${MUTED_SMALL} m-0`}>
          {MEDIA_MAX_STICKERS} stickers is the limit for one panel.
        </p>
      )}
    </fieldset>
  );
}
