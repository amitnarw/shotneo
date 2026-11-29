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
    <section className="panel media-panel" aria-label="Media layers">
      <div className="row">
        <h2 style={{ margin: 0, fontSize: 17, letterSpacing: "-0.01em" }}>Media</h2>
        <span style={{ marginLeft: "auto", fontSize: 12, color: "var(--muted)" }}>
          Panel {slot} · photos and cutouts
        </span>
      </div>
      <p className="muted small" style={{ margin: "6px 0 0" }}>
        Each panel keeps its own backdrop and cutout. Images are stored in your project file and
        never uploaded.
      </p>

      <fieldset className="field media-controls" style={{ marginTop: 10 }}>
        <legend>Seamless set</legend>
        <div className="check">
          <input
            id="setfx-seamless"
            type="checkbox"
            checked={setFx.seamless}
            aria-label="Share one backdrop across the set"
            onChange={(event) => onChangeSetFx({ ...setFx, seamless: event.target.checked })}
          />
          <label htmlFor="setfx-seamless">Share one backdrop across the set</label>
        </div>
        <p className="muted small" style={{ margin: "4px 0 0" }}>
          Slices one wide photo across every panel, in order. Each panel keeps its own type,
          stickers and device. With no photo chosen, panels keep their normal backdrop.
        </p>
        <label className="field">
          <span>Panorama photo</span>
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
          <p className="muted small" style={{ margin: 0 }}>
            Choose a panorama photo to slice, or turn this off. Panels render normally until then.
          </p>
        )}
      </fieldset>

      <div className="row" style={{ marginTop: 10 }}>
        <label className="file">
          Backdrop photo
          <input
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
        <label className="file">
          Cutout PNG
          <input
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
      <p className="muted small" style={{ margin: "6px 0 0" }}>
        PNG, JPEG or WebP up to 12 MB. Scaled to 2048 px on the long edge; photos become JPEG,
        cutouts keep transparency.
      </p>

      {pending && (
        <div className="media-rights" role="group" aria-label="Image rights confirmation">
          <p className="small" style={{ margin: 0 }}>
            I have the rights to use this image.
          </p>
          <div className="row">
            <button type="button" className="primary" onClick={confirmRights}>
              Add image
            </button>
            <button type="button" onClick={() => setPending(null)}>
              Cancel
            </button>
          </div>
        </div>
      )}

      {busy && <p className="muted small">Processing image…</p>}
      {error && (
        <p className="error small" role="alert">
          {error}
        </p>
      )}

      {assets.length === 0 ? (
        <p className="muted small" style={{ marginTop: 8 }}>
          No images yet. Upload a photo for a full-bleed backdrop, or a transparent PNG for a
          cutout.
        </p>
      ) : (
        <div className="media-grid" role="list" aria-label="Media library">
          {assets.map((asset) => (
            <div className="media-asset" role="listitem" key={asset.id}>
              <img src={asset.dataUrl} alt={`Media asset ${asset.name}`} />
              <span className="media-name" title={asset.name}>
                {asset.name}
              </span>
              <span className="muted small">
                {asset.width}×{asset.height} · {asset.kind}
              </span>
              <div className="row">
                <button
                  type="button"
                  onClick={() => onApplyAsset(asset)}
                  aria-label={`Use ${asset.name} on panel ${slot}`}
                >
                  Use
                </button>
                <button
                  type="button"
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
        <fieldset className="field media-controls">
          <legend>
            Backdrop
            {backdropAsset ? `: ${backdropAsset.name}` : " (image missing)"}
          </legend>
          {!backdropAsset && (
            <p className="error small" style={{ margin: 0 }}>
              This backdrop points at an image that is no longer in the library. Nothing is drawn.
            </p>
          )}

          <label className="field">
            <span>Fit</span>
            <select
              value={backdrop.fit}
              aria-label="Backdrop fit"
              onChange={(e) => patchBackdrop({ fit: e.target.value as "cover" | "contain" })}
            >
              <option value="cover">Cover the canvas</option>
              <option value="contain">Contain the image</option>
            </select>
          </label>

          <label className="field">
            <span>
              Scale <span className="field-value">{backdrop.scale.toFixed(2)}×</span>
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

          <label className="field">
            <span>
              Horizontal offset <span className="field-value">{backdrop.offsetX.toFixed(2)}</span>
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

          <label className="field">
            <span>
              Vertical offset <span className="field-value">{backdrop.offsetY.toFixed(2)}</span>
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

          <label className="field">
            <span>
              Rotation <span className="field-value">{backdrop.rotate.toFixed(1)}°</span>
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

          <label className="field">
            <span>
              Blur <span className="field-value">{backdrop.blur.toFixed(0)} px</span>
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

          <label className="field">
            <span>
              Opacity <span className="field-value">{Math.round(backdrop.opacity * 100)}%</span>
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

          <label className="field">
            <span>
              Scrim <span className="field-value">{Math.round(backdrop.scrim * 100)}%</span>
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

          <div className="check">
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
            <div className="row">
              <label className="field" style={{ flex: "1 1 120px" }}>
                <span>Shadows</span>
                <input
                  type="color"
                  value={backdrop.duotone[0]}
                  aria-label="Duotone shadow colour"
                  onChange={(e) =>
                    patchBackdrop({ duotone: [e.target.value, backdrop.duotone?.[1] ?? "#ffffff"] })
                  }
                />
              </label>
              <label className="field" style={{ flex: "1 1 120px" }}>
                <span>Highlights</span>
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
            onClick={() => onChange({ ...value, backdrop: null })}
            aria-label={`Remove backdrop from panel ${slot}`}
          >
            Remove backdrop
          </button>
        </fieldset>
      )}

      {cutout && (
        <fieldset className="field media-controls">
          <legend>{cutoutAsset ? `Cutout: ${cutoutAsset.name}` : "Cutout (image missing)"}</legend>
          {!cutoutAsset && (
            <p className="error small" style={{ margin: 0 }}>
              This cutout points at an image that is no longer in the library. Nothing is drawn.
            </p>
          )}

          <label className="field">
            <span>Placement</span>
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

          <label className="field">
            <span>Anchor</span>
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

          <label className="field">
            <span>
              Width <span className="field-value">{Math.round(cutout.width * 100)}%</span>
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

          <label className="field">
            <span>
              Vertical offset <span className="field-value">{cutout.offsetY.toFixed(2)}</span>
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

          <label className="field">
            <span>
              Rotation <span className="field-value">{cutout.rotate.toFixed(1)}°</span>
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

          <div className="check">
            <input
              id={`media-flip-${slot}`}
              type="checkbox"
              checked={cutout.flip}
              aria-label="Flip cutout horizontally"
              onChange={(e) => patchCutout({ flip: e.target.checked })}
            />
            <label htmlFor={`media-flip-${slot}`}>Flip horizontally</label>
          </div>
          <div className="check">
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
            onClick={() => onChange({ ...value, cutout: null })}
            aria-label={`Remove cutout from panel ${slot}`}
          >
            Remove cutout
          </button>
        </fieldset>
      )}

      {assets.length >= MEDIA_MAX_ASSETS && (
        <p className="muted small" style={{ margin: 0 }}>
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
