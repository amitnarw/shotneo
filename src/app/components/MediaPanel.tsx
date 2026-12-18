/**
 * MediaPanel — P8 controls for the selected panel's photo and cutout layers.
 *
 * Assets live at project level (one library, reusable across panels); the layer
 * settings belong to the selected slot. Presentational: it emits a new
 * `PanelMedia` and lets the builder own persistence.
 *
 * The first upload asks for a one-line rights confirmation. Acceptance is stored
 * in localStorage, never in the project file: it is a user acknowledgement, not
 * project data.
 */

import { useCallback, useState } from "react";
import type { MediaAsset, MediaKind, PanelMedia, SetFx } from "../../core/schema/media";
import { MEDIA_MAX_ASSETS } from "../../core/schema/media";
import {
  MEDIA_RIGHTS_KEY,
  encodeMediaFile,
  mediaAssetId,
  mediaFileError,
} from "../../core/media/assets";
import TypeFxPanel from "./TypeFxPanel";
import StickerPanel from "./StickerPanel";
import BadgePanel from "./BadgePanel";
import { CHECK, FIELD, FIELD_LABEL_ROW, FIELD_VALUE, FIELDSET, FILE_CONTROL, MUTED_SMALL, PANEL, PANEL_TITLE, ROW } from "./ui";

const DUOTONE_DEFAULT: [string, string] = ["#14141c", "#f4d7b8"];

interface MediaPanelProps {
  slot: number;
  assets: MediaAsset[];
  value: PanelMedia;
  /** Set-level panorama settings (P10). */
  setFx: SetFx;
  onChangeSetFx(next: SetFx): void;
  onChange(next: PanelMedia): void;
  onAddAsset(asset: MediaAsset, kind: MediaKind): void;
  onRemoveAsset(id: string): void;
  onApplyAsset(asset: MediaAsset): void;
}

function readRights(): boolean {
  try {
    return window.localStorage.getItem(MEDIA_RIGHTS_KEY) === "accepted";
  } catch {
    return false;
  }
}

function markRights(): void {
  try {
    window.localStorage.setItem(MEDIA_RIGHTS_KEY, "accepted");
  } catch {
    /* storage disabled: ask again next session, never block the upload */
  }
}

export default function MediaPanel({
  slot,
  assets,
  value,
  setFx,
  onChangeSetFx,
  onChange,
  onAddAsset,
  onRemoveAsset,
  onApplyAsset,
}: MediaPanelProps) {
  const [rights, setRights] = useState(readRights);
  const [pending, setPending] = useState<{ file: File; kind: MediaKind } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ingest = useCallback(
    async (file: File, kind: MediaKind) => {
      setBusy(true);
      setError(null);
      try {
        const decoded = await encodeMediaFile(file, kind);
        onAddAsset(
          {
            id: mediaAssetId(kind, file.name),
            name: file.name,
            kind,
            width: decoded.width,
            height: decoded.height,
            dataUrl: decoded.dataUrl,
          },
          kind,
        );
        setRights(true);
        markRights();
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      } finally {
        setBusy(false);
      }
    },
    [onAddAsset],
  );

  const choose = useCallback(
    (file: File | undefined, kind: MediaKind) => {
      if (!file) return;
      setError(null);
      if (assets.length >= MEDIA_MAX_ASSETS) {
        setError(
          `${MEDIA_MAX_ASSETS} images is the limit. Delete one from the library before adding another.`,
        );
        return;
      }
      const rejection = mediaFileError(file);
      if (rejection) {
        setError(rejection);
        return;
      }
      if (!rights) {
        setPending({ file, kind });
        return;
      }
      void ingest(file, kind);
    },
    [ingest, rights, assets.length],
  );

  const confirmRights = useCallback(() => {
    const next = pending;
    setPending(null);
    if (!next) return;
    setRights(true);
    markRights();
    void ingest(next.file, next.kind);
  }, [ingest, pending]);

  const backdrop = value.backdrop;
  const cutout = value.cutout;
  const backdropAsset = backdrop ? assets.find((a) => a.id === backdrop.assetId) : undefined;
  const cutoutAsset = cutout ? assets.find((a) => a.id === cutout.assetId) : undefined;

  const patchBackdrop = (patch: Partial<NonNullable<PanelMedia["backdrop"]>>) => {
    if (!backdrop) return;
    onChange({ ...value, backdrop: { ...backdrop, ...patch } });
  };
  const patchCutout = (patch: Partial<NonNullable<PanelMedia["cutout"]>>) => {
    if (!cutout) return;
    onChange({ ...value, cutout: { ...cutout, ...patch } });
  };

  return (
    <section className={`${PANEL} media-panel`} aria-label="Media layers">
      <div className={ROW}>
        <p className={PANEL_TITLE}>Media</p>
        <span className="ml-auto text-xs text-muted">
          Panel {slot} · photos and cutouts
        </span>
      </div>
      <p className={`${MUTED_SMALL} mt-1.5 mb-0`}>
        Each panel keeps its own backdrop and cutout. Images are stored in your project file and
        never uploaded.
      </p>

      <fieldset className={FIELDSET}>
        <legend>Seamless set</legend>
        <div className={CHECK}>
          <input
            id="setfx-seamless"
            type="checkbox"
            checked={setFx.seamless}
            aria-label="Share one backdrop across the set"
            onChange={(event) => onChangeSetFx({ ...setFx, seamless: event.target.checked })}
          />
          <label htmlFor="setfx-seamless">Share one backdrop across the set</label>
        </div>
        <p className={`${MUTED_SMALL} mt-1 mb-0`}>
          Slices one wide photo across every panel, in order. Each panel keeps its own type,
          stickers and device. With no photo chosen, panels keep their normal backdrop.
        </p>
        <label className={FIELD}>
          <span className={FIELD_LABEL_ROW}>Panorama photo</span>
          <select
            value={setFx.panoramaAssetId ?? ""}
            aria-label="Panorama photo for the set"
            onChange={(event) =>
              onChangeSetFx({ ...setFx, panoramaAssetId: event.target.value || null })
            }
          >
            <option value="">No panorama</option>
            {assets
              .filter((asset) => asset.kind === "photo")
              .map((asset) => (
                <option key={asset.id} value={asset.id}>
                  {asset.name}
                </option>
              ))}
            {setFx.panoramaAssetId &&
              !assets.some((asset) => asset.id === setFx.panoramaAssetId) && (
                <option value={setFx.panoramaAssetId}>Missing image (falls back)</option>
              )}
          </select>
        </label>
        {setFx.seamless && !setFx.panoramaAssetId && (
          <p className={`${MUTED_SMALL} m-0`}>
            Choose a panorama photo to slice, or turn this off. Panels render normally until then.
          </p>
        )}
      </fieldset>

      <div className={`${ROW} mt-2.5`}>
        <label className={FILE_CONTROL}>
          Backdrop photo
          <input
            className="sr-only"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            aria-label={`Backdrop photo for panel ${slot}`}
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.currentTarget.value = "";
              choose(file, "photo");
            }}
          />
        </label>
        <label className={FILE_CONTROL}>
          Cutout PNG
          <input
            className="sr-only"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            aria-label={`Cutout PNG for panel ${slot}`}
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.currentTarget.value = "";
              choose(file, "cutout");
            }}
          />
        </label>
      </div>
      <p className={`${MUTED_SMALL} mt-1.5 mb-0`}>
        PNG, JPEG or WebP up to 12 MB. Scaled to 2048 px on the long edge; photos become JPEG,
        cutouts keep transparency.
      </p>

      {pending && (
        <div className="media-rights mt-2.5 flex flex-col gap-1.5 rounded-lg border border-line bg-[color-mix(in_srgb,var(--fg)_6%,transparent)] px-2.5 py-2" role="group" aria-label="Image rights confirmation">
          <p className="small m-0 text-[13px]">
            I have the rights to use this image.
          </p>
          <div className={ROW}>
            <button
              type="button"
              className="sticker-btn sticker-btn-sm"
              data-tone="orange"
              onClick={confirmRights}
            >
              Add image
            </button>
            <button
              type="button"
              className="sticker-btn sticker-btn-sm"
              data-tone="paper"
              onClick={() => setPending(null)}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {busy && <p className={MUTED_SMALL}>Processing image…</p>}
      {error && (
        <p className="error small text-[13px] text-bad" role="alert">
          {error}
        </p>
      )}

      {assets.length === 0 ? (
        <p className={`${MUTED_SMALL} mt-2`}>
          No images yet. Upload a photo for a full-bleed backdrop, or a transparent PNG for a
          cutout.
        </p>
      ) : (
        <div className="media-grid mt-2.5 grid grid-cols-[repeat(auto-fill,minmax(118px,1fr))] gap-2" role="list" aria-label="Media library">
          {assets.map((asset) => (
            <div className="media-asset flex min-w-0 flex-col gap-1 rounded-lg border border-line p-1.5" role="listitem" key={asset.id}>
              <img className="h-16 w-full rounded-[5px] bg-[color-mix(in_srgb,var(--fg)_8%,transparent)] object-cover" src={asset.dataUrl} alt={`Media asset ${asset.name}`} />
              <span className="media-name overflow-hidden text-[11px] text-ellipsis whitespace-nowrap" title={asset.name}>
                {asset.name}
              </span>
              <span className={MUTED_SMALL}>
                {asset.width}×{asset.height} · {asset.kind}
              </span>
              <div className={`${ROW} mt-auto pt-0.5`}>
                <button
                  type="button"
                  className="sticker-icon-btn min-h-11 min-w-11 gap-1 px-2 py-1 text-[11px]"
                  onClick={() => onApplyAsset(asset)}
                  aria-label={`Use ${asset.name} on panel ${slot}`}
                >
                  Use
                </button>
                <button
                  type="button"
                  className="sticker-icon-btn min-h-11 min-w-11 gap-1 px-2 py-1 text-[11px]"
                  onClick={() => onRemoveAsset(asset.id)}
                  aria-label={`Delete ${asset.name}`}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {backdrop && (
        <fieldset className={FIELDSET}>
          <legend>
            Backdrop
            {backdropAsset ? `: ${backdropAsset.name}` : " (image missing)"}
          </legend>
          {!backdropAsset && (
            <p className="error small m-0 text-[13px] text-bad">
              This backdrop points at an image that is no longer in the library. Nothing is drawn.
            </p>
          )}

          <label className={FIELD}>
            <span className={FIELD_LABEL_ROW}>Fit</span>
            <select
              value={backdrop.fit}
              aria-label="Backdrop fit"
              onChange={(e) => patchBackdrop({ fit: e.target.value as "cover" | "contain" })}
            >
              <option value="cover">Cover the canvas</option>
              <option value="contain">Contain the image</option>
            </select>
          </label>

          <label className={FIELD}>
            <span className={FIELD_LABEL_ROW}>
              Scale <span className={FIELD_VALUE}>{backdrop.scale.toFixed(2)}×</span>
            </span>
            <input
              type="range"
              min={0.5}
              max={3}
              step={0.01}
              value={backdrop.scale}
              aria-label="Backdrop scale"
              onChange={(e) => patchBackdrop({ scale: Number.parseFloat(e.target.value) })}
            />
          </label>

          <label className={FIELD}>
            <span className={FIELD_LABEL_ROW}>
              Horizontal offset <span className={FIELD_VALUE}>{backdrop.offsetX.toFixed(2)}</span>
            </span>
            <input
              type="range"
              min={-0.5}
              max={0.5}
              step={0.01}
              value={backdrop.offsetX}
              aria-label="Backdrop horizontal offset"
              onChange={(e) => patchBackdrop({ offsetX: Number.parseFloat(e.target.value) })}
            />
          </label>

          <label className={FIELD}>
            <span className={FIELD_LABEL_ROW}>
              Vertical offset <span className={FIELD_VALUE}>{backdrop.offsetY.toFixed(2)}</span>
            </span>
            <input
              type="range"
              min={-0.5}
              max={0.5}
              step={0.01}
              value={backdrop.offsetY}
              aria-label="Backdrop vertical offset"
              onChange={(e) => patchBackdrop({ offsetY: Number.parseFloat(e.target.value) })}
            />
          </label>

          <label className={FIELD}>
            <span className={FIELD_LABEL_ROW}>
              Rotation <span className={FIELD_VALUE}>{backdrop.rotate.toFixed(1)}°</span>
            </span>
            <input
              type="range"
              min={-15}
              max={15}
              step={0.5}
              value={backdrop.rotate}
              aria-label="Backdrop rotation"
              onChange={(e) => patchBackdrop({ rotate: Number.parseFloat(e.target.value) })}
            />
          </label>

          <label className={FIELD}>
            <span className={FIELD_LABEL_ROW}>
              Blur <span className={FIELD_VALUE}>{backdrop.blur.toFixed(0)} px</span>
            </span>
            <input
              type="range"
              min={0}
              max={40}
              step={1}
              value={backdrop.blur}
              aria-label="Backdrop blur"
              onChange={(e) => patchBackdrop({ blur: Number.parseFloat(e.target.value) })}
            />
          </label>

          <label className={FIELD}>
            <span className={FIELD_LABEL_ROW}>
              Opacity <span className={FIELD_VALUE}>{Math.round(backdrop.opacity * 100)}%</span>
            </span>
            <input
              type="range"
              min={0.1}
              max={1}
              step={0.01}
              value={backdrop.opacity}
              aria-label="Backdrop opacity"
              onChange={(e) => patchBackdrop({ opacity: Number.parseFloat(e.target.value) })}
            />
          </label>

          <label className={FIELD}>
            <span className={FIELD_LABEL_ROW}>
              Scrim <span className={FIELD_VALUE}>{Math.round(backdrop.scrim * 100)}%</span>
            </span>
            <input
              type="range"
              min={0}
              max={0.7}
              step={0.01}
              value={backdrop.scrim}
              aria-label="Backdrop scrim"
              onChange={(e) => patchBackdrop({ scrim: Number.parseFloat(e.target.value) })}
            />
          </label>

          <div className={CHECK}>
            <input
              id={`media-duotone-${slot}`}
              type="checkbox"
              checked={backdrop.duotone !== null}
              aria-label="Duotone backdrop"
              onChange={(e) =>
                patchBackdrop({ duotone: e.target.checked ? DUOTONE_DEFAULT : null })
              }
            />
            <label htmlFor={`media-duotone-${slot}`}>Duotone</label>
          </div>
          {backdrop.duotone && (
            <div className={ROW}>
              <label className={`${FIELD} flex-[1_1_120px]`}>
                <span className={FIELD_LABEL_ROW}>Shadows</span>
                <input
                  type="color"
                  value={backdrop.duotone[0]}
                  aria-label="Duotone shadow colour"
                  onChange={(e) =>
                    patchBackdrop({ duotone: [e.target.value, backdrop.duotone?.[1] ?? "#ffffff"] })
                  }
                />
              </label>
              <label className={`${FIELD} flex-[1_1_120px]`}>
                <span className={FIELD_LABEL_ROW}>Highlights</span>
                <input
                  type="color"
                  value={backdrop.duotone[1]}
                  aria-label="Duotone highlight colour"
                  onChange={(e) =>
                    patchBackdrop({ duotone: [backdrop.duotone?.[0] ?? "#000000", e.target.value] })
                  }
                />
              </label>
            </div>
          )}

          <button
            type="button"
            className="sticker-btn sticker-btn-sm self-start"
            data-tone="paper"
            onClick={() => onChange({ ...value, backdrop: null })}
            aria-label={`Remove backdrop from panel ${slot}`}
          >
            Remove backdrop
          </button>
        </fieldset>
      )}

      {cutout && (
        <fieldset className={FIELDSET}>
          <legend>{cutoutAsset ? `Cutout: ${cutoutAsset.name}` : "Cutout (image missing)"}</legend>
          {!cutoutAsset && (
            <p className="error small m-0 text-[13px] text-bad">
              This cutout points at an image that is no longer in the library. Nothing is drawn.
            </p>
          )}

          <label className={FIELD}>
            <span className={FIELD_LABEL_ROW}>Placement</span>
            <select
              value={cutout.placement}
              aria-label="Cutout placement"
              onChange={(e) =>
                patchCutout({ placement: e.target.value as "behind" | "front" })
              }
            >
              <option value="front">In front of the device</option>
              <option value="behind">Behind the device</option>
            </select>
          </label>

          <label className={FIELD}>
            <span className={FIELD_LABEL_ROW}>Anchor</span>
            <select
              value={cutout.anchor}
              aria-label="Cutout anchor"
              onChange={(e) =>
                patchCutout({ anchor: e.target.value as "left" | "right" | "center" })
              }
            >
              <option value="right">Right edge</option>
              <option value="center">Centre</option>
              <option value="left">Left edge</option>
            </select>
          </label>

          <label className={FIELD}>
            <span className={FIELD_LABEL_ROW}>
              Width <span className={FIELD_VALUE}>{Math.round(cutout.width * 100)}%</span>
            </span>
            <input
              type="range"
              min={0.2}
              max={1.2}
              step={0.01}
              value={cutout.width}
              aria-label="Cutout width"
              onChange={(e) => patchCutout({ width: Number.parseFloat(e.target.value) })}
            />
          </label>

          <label className={FIELD}>
            <span className={FIELD_LABEL_ROW}>
              Vertical offset <span className={FIELD_VALUE}>{cutout.offsetY.toFixed(2)}</span>
            </span>
            <input
              type="range"
              min={-0.5}
              max={0.5}
              step={0.01}
              value={cutout.offsetY}
              aria-label="Cutout vertical offset"
              onChange={(e) => patchCutout({ offsetY: Number.parseFloat(e.target.value) })}
            />
          </label>

          <label className={FIELD}>
            <span className={FIELD_LABEL_ROW}>
              Rotation <span className={FIELD_VALUE}>{cutout.rotate.toFixed(1)}°</span>
            </span>
            <input
              type="range"
              min={-20}
              max={20}
              step={0.5}
              value={cutout.rotate}
              aria-label="Cutout rotation"
              onChange={(e) => patchCutout({ rotate: Number.parseFloat(e.target.value) })}
            />
          </label>

          <div className={CHECK}>
            <input
              id={`media-flip-${slot}`}
              type="checkbox"
              checked={cutout.flip}
              aria-label="Flip cutout horizontally"
              onChange={(e) => patchCutout({ flip: e.target.checked })}
            />
            <label htmlFor={`media-flip-${slot}`}>Flip horizontally</label>
          </div>
          <div className={CHECK}>
            <input
              id={`media-shadow-${slot}`}
              type="checkbox"
              checked={cutout.shadow}
              aria-label="Cutout drop shadow"
              onChange={(e) => patchCutout({ shadow: e.target.checked })}
            />
            <label htmlFor={`media-shadow-${slot}`}>Soft shadow</label>
          </div>

          <button
            type="button"
            className="sticker-btn sticker-btn-sm self-start"
            data-tone="paper"
            onClick={() => onChange({ ...value, cutout: null })}
            aria-label={`Remove cutout from panel ${slot}`}
          >
            Remove cutout
          </button>
        </fieldset>
      )}

      {assets.length >= MEDIA_MAX_ASSETS && (
        <p className={`${MUTED_SMALL} m-0`}>
          {MEDIA_MAX_ASSETS} images is the limit. Delete one to add another.
        </p>
      )}

      <TypeFxPanel
        slot={slot}
        value={value.textFx}
        onChange={(textFx) => onChange({ ...value, textFx })}
      />
      <StickerPanel
        slot={slot}
        value={value.stickers}
        onChange={(stickers) => onChange({ ...value, stickers })}
      />
      <BadgePanel
        slot={slot}
        value={value.badge}
        onChange={(badge) => onChange({ ...value, badge })}
      />
    </section>
  );
}
