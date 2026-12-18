import { useState } from "react";
import { ArrowUpRight, Check, X } from "lucide-react";
import { formatBytes, findSize, validateSet } from "../core/specs";
import type { AssetMeta, SetValidation, Store } from "../core/specs";
import { formatAspect, hasAlphaChannel } from "./inspect";
import { StickerGlyph, StickerTile } from "./components/Sticker";

/**
 * The standalone validator.
 *
 * Week-one marketing asset as much as a tool: the first thing a suspicious user can
 * do is check the screenshots they already have, with nothing installed and nothing
 * uploaded. It reports size, store class, alpha, aspect, bytes and the set-level
 * count, and can tell them what the *other* store would say before switching.
 */

interface Inspected {
  asset: AssetMeta;
  name: string;
}

function storeLabel(store: Store): string {
  return store === "apple" ? "App Store" : "Google Play";
}

async function inspect(file: File, store: Store): Promise<Inspected> {
  const bitmap = await createImageBitmap(file);
  const { width, height } = bitmap;
  bitmap.close();

  // 33 bytes is all the IHDR needs; do not decode a megabyte to read one byte.
  const header = new Uint8Array(await file.slice(0, 33).arrayBuffer());

  return {
    name: file.name,
    asset: {
      id: file.name,
      store,
      width,
      height,
      bytes: file.size,
      hasAlpha: hasAlphaChannel(header),
    },
  };
}

function countIssues(validation: SetValidation): { errors: number; warnings: number } {
  return {
    errors: validation.issues.filter((issue) => issue.severity === "error").length,
    warnings: validation.issues.filter((issue) => issue.severity === "warning").length,
  };
}

export default function ValidatorScreen() {
  const [store, setStore] = useState<Store>("apple");
  const [items, setItems] = useState<Inspected[]>([]);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const metas = items.map((item) => ({ ...item.asset, store }));
  const result: SetValidation | null = items.length > 0 ? validateSet(metas, store) : null;

  const other: Store = store === "apple" ? "play" : "apple";
  const otherResult =
    items.length > 0
      ? validateSet(
          items.map((item) => ({ ...item.asset, store: other })),
          other,
        )
      : null;

  async function onFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      const next: Inspected[] = [];
      for (const file of Array.from(files)) {
        if (!file.type.startsWith("image/")) continue;
        next.push(await inspect(file, store));
      }
      if (next.length === 0) {
        setError("No images found. Drop PNG or JPEG files.");
        return;
      }
      setItems((prev) => [...prev, ...next]);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <section
        className={`panel dropzone relative mt-5 mb-5 overflow-hidden rounded-2xl border border-dashed p-4 shadow-[0_3px_0_var(--edge)] transition-[border-color,background] duration-120 max-[480px]:pr-10 ${
          dragging
            ? "border-[color-mix(in_srgb,var(--accent-text)_55%,var(--line))] bg-[color-mix(in_srgb,var(--accent-text)_6%,var(--panel))]"
            : "border-edge"
        }`}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          void onFiles(event.dataTransfer.files);
        }}
      >
        <div className="pointer-events-none absolute top-4 right-4 hidden items-center gap-2 max-[480px]:flex" aria-hidden="true">
          <StickerTile tone="yellow" size={26} tilt={6}>
            <StickerGlyph name="spark" />
          </StickerTile>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label className="field flex items-center gap-2 text-[13px] text-muted">
            Store
            <select value={store} onChange={(e) => setStore(e.target.value as Store)}>
              <option value="apple">App Store (iOS)</option>
              <option value="play">Google Play</option>
            </select>
          </label>
          <label className="file sticker-btn sticker-btn-sm relative" data-tone="yellow">
            {items.length > 0 ? "Add images" : "Choose images"}
            <span className="sticker-btn-arrow" aria-hidden="true">
              <ArrowUpRight strokeWidth={2.6} />
            </span>
            <input
              className="sr-only"
              type="file"
              accept="image/png,image/jpeg"
              multiple
              onChange={(e) => void onFiles(e.target.files)}
            />
          </label>
          {items.length > 0 && (
            <button
              type="button"
              className="sticker-btn sticker-btn-sm"
              data-tone="paper"
              onClick={() => setItems([])}
            >
              Clear
            </button>
          )}
        </div>
        <p className="mt-2.5 text-[13px] text-muted">
          Drop PNGs here, or choose files. Nothing is uploaded and nothing is stored.
        </p>
        {busy && <p className="text-muted">Reading images…</p>}
        {error && <p className="text-bad">{error}</p>}
      </section>

      {result && (
        <section
          className={`panel my-5 rounded-2xl border p-4 shadow-[0_3px_0_var(--edge)] ${
            result.ok
              ? "border-[color-mix(in_srgb,var(--ok)_50%,var(--line))]"
              : "border-[color-mix(in_srgb,var(--bad)_50%,var(--line))]"
          }`}
        >
          <div className="flex items-start gap-3">
            <StickerTile
              tone={result.ok ? "green" : "pink"}
              size={36}
              tilt={result.ok ? -5 : 5}
              aria-hidden="true"
            >
              {result.ok ? <Check size={18} strokeWidth={3} /> : <X size={18} strokeWidth={3} />}
            </StickerTile>
            <p className="m-0 text-[15px] leading-[1.45]">
              <strong>
                {result.ok ? "No blocking problems found." : "This set would be rejected."}
              </strong>{" "}
              <span className="text-muted">
                {items.length} image{items.length === 1 ? "" : "s"} checked for {storeLabel(store)}.
              </span>
            </p>
          </div>
          {result.issues.length > 0 && (
            <ul className="mt-3 ml-0 flex list-disc flex-col gap-1 pl-4.5 text-[13px]">
              {result.issues.map((issue, i) => (
                <li
                  key={i}
                  className={issue.severity === "error" ? "text-bad" : "text-warn"}
                >
                  <span className="mr-1 inline-block rounded border border-current px-1.25 py-px text-[11px] tracking-[0.06em] uppercase">{issue.severity}</span> {issue.message}
                </li>
              ))}
            </ul>
          )}

          {otherResult && (
            <p className="text-[13px] text-muted">
              As {storeLabel(other)}: {countIssues(otherResult).errors} error
              {countIssues(otherResult).errors === 1 ? "" : "s"},{" "}
              {countIssues(otherResult).warnings} warning
              {countIssues(otherResult).warnings === 1 ? "" : "s"}.{" "}
              <button
                type="button"
                className="sticker-btn sticker-btn-sm ml-1 align-middle"
                data-tone="paper"
                onClick={() => setStore(other)}
              >
                Check as {storeLabel(other)}
              </button>
            </p>
          )}
        </section>
      )}

      {items.length > 0 && (
        <section className="panel my-5 rounded-2xl border border-edge p-4 shadow-[0_3px_0_var(--edge)]">
          <div className="max-w-full overflow-x-auto">
            <table className="w-full min-w-140 border-collapse text-sm [&_td]:border-b [&_td]:border-line [&_td]:px-2 [&_td]:py-1.5 [&_td]:text-left [&_th]:border-b [&_th]:border-line [&_th]:px-2 [&_th]:py-1.5 [&_th]:text-left [&_th]:font-medium [&_th]:text-muted">
              <thead>
                <tr>
                  <th>File</th>
                  <th>Size</th>
                  <th>Aspect</th>
                  <th>Class</th>
                  <th>Alpha</th>
                  <th>Bytes</th>
                </tr>
              </thead>
              <tbody>
                {items.map(({ asset, name }, index) => {
                  const spec = findSize(store, asset.width, asset.height);
                  return (
                    <tr key={`${name}-${index}`}>
                      <td className="max-w-65 truncate">{name}</td>
                      <td>
                        {asset.width}×{asset.height}
                      </td>
                      <td>{formatAspect(asset.width, asset.height)}</td>
                      <td>{spec ? spec.deviceClass : <span className="text-warn">not accepted</span>}</td>
                      <td>{asset.hasAlpha ? <span className="text-warn">yes</span> : "no"}</td>
                      <td>{formatBytes(asset.bytes)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="text-[13px] text-muted">
            Sizes for this store:{" "}
            {store === "apple"
              ? "1206×2622 or 1179×2556 (required), 1320×2868 (large), iPad 2064×2752, Duo 1398×2034 / 2007×2853"
              : "1080×1920, 1024×500 feature graphic, 2560×1600 tablet"}
            .
          </p>
        </section>
      )}
    </>
  );
}
