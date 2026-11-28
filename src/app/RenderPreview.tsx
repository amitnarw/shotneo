import { useEffect, useMemo, useRef, useState } from "react";
import { createElementSurface, exportElementPng } from "../core/render/canvas";
import { ensureFonts } from "../core/render/fonts";
import { frameForAspect } from "../core/render/frames";
import { samplePalette } from "../core/render/palette";
import { themeFromPalette } from "../core/render/theme";
import { TEMPLATES, getTemplate } from "../core/templates/registry";
import type { Profile } from "../core/schema/template";

interface SizeChoice {
  id: string;
  label: string;
  width: number;
  height: number;
  profile: Profile;
}

const SIZES: SizeChoice[] = [
  { id: "ios-6.9", label: "iPhone 6.9\" — 1320×2868", width: 1320, height: 2868, profile: "ios" },
  { id: "ios-6.1", label: "iPhone 6.1\" — 1179×2556", width: 1179, height: 2556, profile: "ios" },
  { id: "play-phone", label: "Play phone — 1080×1920", width: 1080, height: 1920, profile: "play" },
];

const DEFAULT_PALETTE = ["#111116", "#7c6cf0", "#f3f3f0", "#1b1b22", "#8b8b96"];

/** A plausible app screen so the preview is meaningful before an upload. */
function makePlaceholder(): HTMLCanvasElement {
  const w = 952;
  const h = 2064;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  const round = (x: number, y: number, rw: number, rh: number, r: number) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + rw - r, y);
    ctx.arcTo(x + rw, y, x + rw, y + r, r);
    ctx.lineTo(x + rw, y + rh - r);
    ctx.arcTo(x + rw, y + rh, x + rw - r, y + rh, r);
    ctx.lineTo(x + r, y + rh);
    ctx.arcTo(x, y + rh, x, y + rh - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  };

  ctx.fillStyle = "#111116";
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = "#f3f3f0";
  ctx.font = "700 74px Inter, sans-serif";
  ctx.fillText("Today", 64, 200);
  ctx.fillStyle = "#8b8b96";
  ctx.font = "400 38px Inter, sans-serif";
  ctx.fillText("3 of 5 habits done", 64, 258);

  ctx.fillStyle = "#1b1b22";
  round(48, 320, w - 96, 460, 40);
  ctx.fill();

  ctx.strokeStyle = "#26262f";
  ctx.lineWidth = 26;
  ctx.beginPath();
  ctx.arc(w / 2, 520, 128, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = "#7c6cf0";
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(w / 2, 520, 128, -Math.PI / 2, -Math.PI / 2 + Math.PI * 1.24);
  ctx.stroke();

  ctx.fillStyle = "#f3f3f0";
  ctx.font = "800 82px Inter, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("62%", w / 2, 546);
  ctx.fillStyle = "#8b8b96";
  ctx.font = "400 34px Inter, sans-serif";
  ctx.fillText("this week", w / 2, 590);
  ctx.textAlign = "left";

  const rows: Array<[string, string, boolean]> = [
    ["Morning run", "5 day streak", true],
    ["Read 20 pages", "12 day streak", true],
    ["Meditate", "3 day streak", false],
    ["No sugar", "1 day streak", false],
  ];

  let y = 860;
  for (const [title, sub, done] of rows) {
    ctx.fillStyle = "#17171d";
    round(48, y, w - 96, 168, 32);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(120, y + 84, 32, 0, Math.PI * 2);
    ctx.fillStyle = done ? "#7c6cf0" : "#2a2a34";
    ctx.fill();

    ctx.fillStyle = "#f3f3f0";
    ctx.font = "600 40px Inter, sans-serif";
    ctx.fillText(title, 184, y + 72);
    ctx.fillStyle = "#8b8b96";
    ctx.font = "400 32px Inter, sans-serif";
    ctx.fillText(sub, 184, y + 122);

    y += 196;
  }

  ctx.fillStyle = "#0c0c10";
  ctx.fillRect(0, h - 140, w, 140);
  ctx.fillStyle = "#7c6cf0";
  round(w / 2 - 40, h - 86, 80, 10, 5);
  ctx.fill();

  return canvas;
}

export default function RenderPreview() {
  const [headline, setHeadline] = useState("Build the streak");
  const [subhead, setSubhead] = useState("Two taps a day, every day");
  const [templateId, setTemplateId] = useState("minimal-01");
  const [sizeId, setSizeId] = useState("ios-6.9");
  const [shot, setShot] = useState<HTMLCanvasElement | null>(null);
  const [pngUrl, setPngUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const blobRef = useRef<Blob | null>(null);
  const urlRef = useRef<string | null>(null);
  const placeholder = useMemo(() => makePlaceholder(), []);
  const source = shot ?? placeholder;

  const size = SIZES.find((s) => s.id === sizeId) ?? (SIZES[0] as SizeChoice);

  useEffect(() => {
    let cancelled = false;

    async function run() {
      try {
        await ensureFonts();
        if (cancelled) return;

        const palette = shot ? samplePalette(source) : DEFAULT_PALETTE;
        const theme = themeFromPalette(palette, "auto");

        const { canvas, ctx } = createElementSurface(size.width, size.height);
        getTemplate(templateId).render(ctx, {
          width: size.width,
          height: size.height,
          profile: size.profile,
          headline,
          ...(subhead.trim() ? { subhead: subhead.trim() } : {}),
          screenshot: source,
          palette,
          theme,
          seed: 12345,
          frame: frameForAspect(source.width, source.height),
        });

        const blob = await exportElementPng(canvas, { w: size.width, h: size.height });
        if (cancelled) return;

        blobRef.current = blob;
        if (urlRef.current) URL.revokeObjectURL(urlRef.current);
        const url = URL.createObjectURL(blob);
        urlRef.current = url;
        setPngUrl(url);
        setError(null);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : String(e));
      }
    }

    void run();
    return () => {
      cancelled = true;
    };
  }, [headline, subhead, templateId, size, source, shot]);

  async function onFile(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    try {
      const bitmap = await createImageBitmap(file);
      const canvas = document.createElement("canvas");
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas unavailable");
      ctx.drawImage(bitmap, 0, 0);
      bitmap.close();
      setShot(canvas);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  function download() {
    const blob = blobRef.current;
    if (!blob) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${templateId}-${size.width}x${size.height}.png`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <div className="render-grid">
      <section className="panel controls">
        <label className="field">
          <span>Headline</span>
          <input value={headline} maxLength={48} onChange={(e) => setHeadline(e.target.value)} />
        </label>

        <label className="field">
          <span>Subhead (optional)</span>
          <input value={subhead} maxLength={64} onChange={(e) => setSubhead(e.target.value)} />
        </label>

        <label className="field">
          <span>Template</span>
          <select value={templateId} onChange={(e) => setTemplateId(e.target.value)}>
            {TEMPLATES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} — {t.family}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Size</span>
          <select value={sizeId} onChange={(e) => setSizeId(e.target.value)}>
            {SIZES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </label>

        <label className="file">
          {shot ? "Replace screenshot" : "Use your screenshot"}
          <input type="file" accept="image/png,image/jpeg" onChange={(e) => void onFile(e.target.files)} />
        </label>

        <button type="button" onClick={download} disabled={!pngUrl}>
          Download PNG
        </button>

        {error && <p className="error">{error}</p>}

        <p className="muted small">
          Rendered in your browser at exactly {size.width}×{size.height}. Colours are sampled
          from your screenshot.
        </p>
      </section>

      <section className="preview">
        {pngUrl ? (
          <img src={pngUrl} alt="Rendered screenshot" />
        ) : (
          <p className="muted">Rendering…</p>
        )}
      </section>
    </div>
  );
}
