import { useState } from "react";
import { formatBytes, findSize, validateSet } from "./core/specs";
import type { AssetMeta, SetValidation, Store } from "./core/specs";

interface Inspected {
  asset: AssetMeta;
  name: string;
}

async function inspect(file: File, store: Store): Promise<Inspected> {
  const bitmap = await createImageBitmap(file);
  const { width, height } = bitmap;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canvas 2D is unavailable in this browser.");

  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();

  let hasAlpha = false;
  if (file.type !== "image/jpeg") {
    const { data } = ctx.getImageData(0, 0, width, height);
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] !== 255) {
        hasAlpha = true;
        break;
      }
    }
  }

  canvas.width = 0;
  canvas.height = 0;

  return {
    name: file.name,
    asset: { id: file.name, store, width, height, bytes: file.size, hasAlpha },
  };
}

export default function App() {
  const [store, setStore] = useState<Store>("apple");
  const [items, setItems] = useState<Inspected[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const result: SetValidation | null =
    items.length > 0 ? validateSet(items.map((i) => i.asset), store) : null;

  async function onFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      const next: Inspected[] = [];
      for (const file of Array.from(files)) {
        next.push(await inspect(file, store));
      }
      setItems((prev) => [...prev, ...next]);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main>
      <header>
        <h1>shotwright</h1>
        <p className="muted">
          Check screenshots before you upload them. Nothing leaves your device.
        </p>
      </header>

      <section className="panel">
        <div className="row">
          <label>
            Store{" "}
            <select
              value={store}
              onChange={(e) => setStore(e.target.value as Store)}
            >
              <option value="apple">App Store (iOS)</option>
              <option value="play">Google Play</option>
            </select>
          </label>
          <label className="file">
            Add screenshots
            <input
              type="file"
              accept="image/png,image/jpeg"
              multiple
              onChange={(e) => void onFiles(e.target.files)}
            />
          </label>
          {items.length > 0 && (
            <button type="button" onClick={() => setItems([])}>
              Clear
            </button>
          )}
        </div>
        {busy && <p className="muted">Reading images…</p>}
        {error && <p className="error">{error}</p>}
      </section>

      {result && (
        <section className={`panel ${result.ok ? "ok" : "bad"}`}>
          <strong>
            {result.ok ? "No blocking problems found." : "This set would be rejected."}
          </strong>
          <span className="muted">
            {" "}
            {items.length} image{items.length === 1 ? "" : "s"} checked.
          </span>
          {result.issues.length > 0 && (
            <ul>
              {result.issues.map((issue, i) => (
                <li key={i} className={issue.severity}>
                  <span className="tag">{issue.severity}</span> {issue.message}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {items.length > 0 && (
        <section className="panel">
          <table>
            <thead>
              <tr>
                <th>File</th>
                <th>Size</th>
                <th>Class</th>
                <th>Alpha</th>
                <th>Bytes</th>
              </tr>
            </thead>
            <tbody>
              {items.map(({ asset, name }) => {
                const spec = findSize(store, asset.width, asset.height);
                return (
                  <tr key={name}>
                    <td className="name">{name}</td>
                    <td>
                      {asset.width}×{asset.height}
                    </td>
                    <td>{spec ? spec.deviceClass : <span className="warn">not accepted</span>}</td>
                    <td>{asset.hasAlpha ? <span className="warn">yes</span> : "no"}</td>
                    <td>{formatBytes(asset.bytes)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="muted small">
            Rendering targets for this store:{" "}
            {store === "apple"
              ? "1320×2868, 1179×2556, 2064×2752, Duo 1398×2034 / 2007×2853"
              : "1080×1920, 1024×500 feature graphic, 2560×1600 tablet"}
            .
          </p>
        </section>
      )}

      <footer className="muted small">
        Apple and Play sizes verified November 2026 — see{" "}
        <code>docs/03-store-specs.md</code>.
      </footer>
    </main>
  );
}
