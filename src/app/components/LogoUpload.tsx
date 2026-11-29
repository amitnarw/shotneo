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
    <section className="panel" aria-label="Logo upload">
      <div className="row">
        <h2 style={{ margin: 0, fontSize: 17, letterSpacing: "-0.01em" }}>Logo</h2>
        <span style={{ marginLeft: "auto", fontSize: 12, color: "var(--muted)" }}>
          Shown top-left on every screenshot
        </span>
      </div>

      <label className="file" style={{ marginTop: 10 }}>
        {value ? "Change logo" : "Upload logo"}
        <input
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
        <div style={{ marginTop: 8, display: "flex", alignItems: "center", gap: 8 }}>
          <img
            src={value.dataUrl}
            alt={`Current logo: ${value.name}`}
            style={{
              maxHeight: 40,
              maxWidth: 140,
              objectFit: "contain",
              borderRadius: 4,
              background: "rgba(127,127,127,0.08)",
            }}
          />
          <span className="muted small" style={{ overflow: "hidden", textOverflow: "ellipsis" }}>
            {value.name}
          </span>
          <button
            type="button"
            onClick={handleRemove}
            style={{ marginLeft: "auto", padding: "4px 10px", fontSize: 12, cursor: "pointer" }}
          >
            Remove logo
          </button>
        </div>
      )}

      {busy && <p className="muted small">Processing…</p>}
      {error && (
        <p className="error small" role="alert" style={{ marginTop: 8 }}>
          {error}
        </p>
      )}
      <p id="logo-help" className="muted small" style={{ marginTop: 6 }}>
        PNG, JPEG or WebP up to 8 MB. Scaled to 512 px on the long edge and stored in your project
        file. Nothing is uploaded.
      </p>
    </section>
  );
}
