/**
 * LogoUpload — app logo for every screenshot.
 *
 * Accepts a raster image, downscales so the long edge is at most 512 px, and
 * re-encodes as PNG so transparency survives. Oversized or non-image files are
 * rejected with a visible message and never touch the current selection.
 * Presentational only; emits `onChange(value: LogoValue | null)`.
 */

import { useCallback, useRef, useState } from "react";
import { fitLogoSize, logoFileError } from "../../core/render/logo";
import { FILE_CONTROL, MUTED_SMALL, PANEL, PANEL_TITLE, ROW } from "./ui";

export interface LogoValue {
  dataUrl: string;
  name: string;
}

interface LogoUploadProps {
  value: LogoValue | null;
  onChange(value: LogoValue | null): void;
}

export default function LogoUpload({ value, onChange }: LogoUploadProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleFile = useCallback(
    async (file: File) => {
      setError(null);

      const rejection = logoFileError(file);
      if (rejection) {
        setError(rejection);
        return;
      }

      setBusy(true);
      try {
        const bitmap = await createImageBitmap(file);
        try {
          if (bitmap.width < 1 || bitmap.height < 1) {
            setError(`"${file.name}" has no readable pixels. Nothing changed.`);
            return;
          }

          const { width, height } = fitLogoSize(bitmap.width, bitmap.height);

          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (!ctx) throw new Error("Canvas 2D unavailable");
          ctx.clearRect(0, 0, width, height);
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = "high";
          ctx.drawImage(bitmap, 0, 0, width, height);

          onChange({ dataUrl: canvas.toDataURL("image/png"), name: file.name });
        } finally {
          bitmap.close();
        }
      } catch {
        setError(`That image could not be read. Choose a different PNG, JPEG or WebP.`);
      } finally {
        setBusy(false);
      }
    },
    [onChange],
  );

  const handleRemove = useCallback(() => {
    setError(null);
    onChange(null);
  }, [onChange]);

  return (
    <section className={PANEL} aria-label="Logo upload">
      <div className={ROW}>
        <p className={PANEL_TITLE}>Your logo</p>
        <span className="ml-auto text-xs text-muted">
          Shown top-left on every screenshot
        </span>
      </div>

      <label className={`${FILE_CONTROL} mt-2.5`}>
        {value ? "Change logo" : "Upload logo"}
        <input
          className="sr-only"
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          aria-describedby="logo-help"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleFile(file);
            e.currentTarget.value = "";
          }}
        />
      </label>

      {value && (
        <div className="mt-2 flex items-center gap-2">
          <img
            src={value.dataUrl}
            alt={`Current logo: ${value.name}`}
            className="max-h-10 max-w-[140px] rounded bg-[rgba(127,127,127,0.08)] object-contain"
          />
          <span className="muted small min-w-0 overflow-hidden text-[13px] text-ellipsis whitespace-nowrap text-muted">
            {value.name}
          </span>
          <button
            type="button"
            onClick={handleRemove}
            className="ml-auto cursor-pointer rounded-lg border border-line bg-transparent px-2.5 py-1 text-xs"
          >
            Remove logo
          </button>
        </div>
      )}

      {busy && <p className={MUTED_SMALL}>Processing…</p>}
      {error && (
        <p className="error small mt-2 text-[13px] text-bad" role="alert">
          {error}
        </p>
      )}
      <p id="logo-help" className="muted small mt-1.5 text-[13px] text-muted">
        PNG, JPEG or WebP up to 8 MB. Scaled to 512 px on the long edge and stored in your project
        file. Nothing is uploaded.
      </p>
    </section>
  );
}
