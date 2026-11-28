import { zipSync } from "fflate";
import type { RenderedAsset } from "../render/set";
import type { ProjectFile } from "../schema/project";
import {
  FEATURE_GRAPHIC_FILE,
  MANIFEST_FILE,
  README_FILE,
  assetPath,
  buildManifest,
  buildReadme,
} from "./manifest";

/**
 * The export package.
 *
 * Folder-per-size rather than one flat pile: the user's job in App Store Connect is
 * "drag the 1320x2868 folder into the 6.9-inch slot", and the folder structure makes
 * that the obvious thing to do. Every file in a size folder is byte-for-byte the
 * size the folder name claims.
 */

export interface FeatureGraphic {
  blob: Blob;
  width: number;
  height: number;
}

export interface ZipExtras {
  /** Rendered 1024×500 Play banner, when the Play store is being exported. */
  featureGraphic?: FeatureGraphic;
}

export async function buildZip(
  assets: RenderedAsset[],
  project: ProjectFile,
  extras: ZipExtras = {},
): Promise<Blob> {
  const files = new Map<string, Blob>();

  for (const asset of assets) {
    const path = assetPath(asset, project);
    if (files.has(path)) throw new Error(`Two screenshots map to ${path}`);
    files.set(path, asset.blob);
  }

  if (extras.featureGraphic) files.set(FEATURE_GRAPHIC_FILE, extras.featureGraphic.blob);

  const manifest = buildManifest(assets, project, extras.featureGraphic);
  files.set(
    MANIFEST_FILE,
    new Blob([`${JSON.stringify(manifest, null, 2)}\n`], { type: "application/json" }),
  );
  files.set(README_FILE, new Blob([buildReadme(project, manifest)], { type: "text/plain" }));

  // Sorted names make the archive reproducible: same input, same bytes. PNGs are
  // already deflated, so level 0 is not a compromise — re-compressing them only
  // spends battery.
  const entries: Record<string, Uint8Array> = {};
  for (const name of [...files.keys()].sort()) {
    const blob = files.get(name);
    if (!blob) continue;
    entries[name] = new Uint8Array(await blob.arrayBuffer());
  }

  const bytes = zipSync(entries, { level: 0 });
  return new Blob([bytes as unknown as BlobPart], { type: "application/zip" });
}
