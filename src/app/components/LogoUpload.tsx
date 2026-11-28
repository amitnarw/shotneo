/**
 * LogoUpload — P3 logo upload for CTA panels.
 *
 * Accepts PNG/SVG, draws to canvas, stores as data URL in the project.
 * Presentational only; emits `onChange(dataUrl: string | null)`.
 */

import { useCallback, useState } from "react";

interface LogoUploadProps {
  value: string | null;
  onChange(dataUrl: string | null): void;
}

export default function LogoUpload({
  value,
  onChange,
}: LogoUploadProps) {
  const [busy, setBusy] = useState(false);

  const handleFile = useCallback(
    async (file: File) => {
      setBusy(true);
      try {
        if (file.type === "image/svg+xml") {
          const text = await file.text();
          const dataUrl = `data:image/svg+xml;base64,${btoa(text)}`;
          onChange(dataUrl);
          return;
        }

        const bitmap = await createImageBitmap(file);
        const canvas = document.createElement("canvas");
        canvas.width = bitmap.width;
        canvas.height = bitmap.height;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Canvas 2D unavailable");
        ctx.drawImage(bitmap, 0, 0);
        bitmap.close();
        onChange(canvas.toDataURL("image/png"));
      } finally {
        setBusy(false);
      }
    },
    [onChange],
  );

  const handleRemove = useCallback(() => {
    onChange(null);
  }, [onChange]);

  return (
    <section className="panel" aria-label="Logo upload">
      <div className="row">
        <h2 style={{ margin: 0, fontSize: 17, letterSpacing: "-0.01em" }}>
          Logo (CTA panels)
        </h2>
        <span style={{ marginLeft: "auto", fontSize: 12, color: "var(--muted)" }}>
          Upload PNG or SVG
        </span>
      </div>

      <label className="file">
        {value ? "Change logo" : "Upload logo"}
        <input
          type="file"
          accept="image/png,image/svg+xml"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleFile(file);
            e.currentTarget.value = "";
          }}
        />
      </label>

      {value && (
        <div style={{ marginTop: 8, display: "flex", alignItems: "center", gap: 8 }}>
          <img src={value} alt="Logo" style={{ maxHeight: 40, borderRadius: 4 }} />
          <button
            type="button"
            onClick={handleRemove}
            style={{ padding: "4px 10px", fontSize: 12, cursor: "pointer" }}
          >
            Remove
          </button>
        </div>
      )}

      {busy && <p className="muted small">Processing…</p>}
      <p className="muted small" style={{ marginTop: 6 }}>
        Stored as a data URL in your project file. Nothing is uploaded.
      </p>
    </section>
  );
}
