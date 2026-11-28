import type { ProjectFile } from "../schema/project";
import type { Store } from "../specs/types";
import type { RenderedAsset } from "../render/set";

/**
 * The two files that make a ZIP self-explanatory: `manifest.json` for anything that
 * reads the export programmatically, and `README.txt` for the person dragging PNGs
 * into a console at midnight.
 *
 * The README is not boilerplate. It names the exact console screens, because
 * "upload the screenshots" is the step people get wrong, and a wrong folder means
 * a 6.9" image in a 6.1" slot.
 */

export const FEATURE_GRAPHIC_FILE = "play/feature-graphic.png";
export const MANIFEST_FILE = "manifest.json";
export const README_FILE = "README.txt";
export const MANIFEST_SCHEMA_VERSION = 1;

export interface ManifestSize {
  id: string;
  width: number;
  height: number;
  folder: string;
  /** Console section the folder belongs in, e.g. 'iPhone 6.9" Display'. */
  section: string;
  screenshots: number;
}

export interface ManifestAsset {
  file: string;
  slot: number;
  sizeId: string;
  width: number;
  height: number;
  headline: string;
}

export interface ManifestExtra {
  file: string;
  width: number;
  height: number;
  section: string;
}

export interface ExportManifest {
  schemaVersion: number;
  generatedAt: string;
  app: { name: string };
  store: Store;
  template: { id: string; name: string };
  tone: string;
  seed: number;
  sizes: ManifestSize[];
  assets: ManifestAsset[];
  extras: ManifestExtra[];
}

/** `01-hero.png` for the hero, then `02.png`, `03.png`, … */
export function slotFilename(slot: number): string {
  return slot === 1 ? "01-hero.png" : `${String(slot).padStart(2, "0")}.png`;
}

export function assetPath(asset: RenderedAsset, project: ProjectFile): string {
  return `${project.store}/${asset.width}x${asset.height}/${slotFilename(asset.slot)}`;
}

export function sizeFolder(store: Store, width: number, height: number): string {
  return `${store}/${width}x${height}`;
}

export function buildManifest(
  assets: RenderedAsset[],
  project: ProjectFile,
  featureGraphic?: { width: number; height: number },
): ExportManifest {
  const headlines = new Map(project.content.slots.map((slot) => [slot.slot, slot.headline]));

  const sizes: ManifestSize[] = [];
  const seen = new Map<string, ManifestSize>();

  for (const asset of assets) {
    const folder = sizeFolder(project.store, asset.width, asset.height);
    let entry = seen.get(folder);
    if (!entry) {
      const declared = project.sizes.find(
        (size) => size.width === asset.width && size.height === asset.height,
      );
      entry = {
        id: asset.sizeId,
        width: asset.width,
        height: asset.height,
        folder,
        section: declared?.section ?? `${asset.width}x${asset.height}`,
        screenshots: 0,
      };
      seen.set(folder, entry);
      sizes.push(entry);
    }
    entry.screenshots++;
  }

  const manifestAssets: ManifestAsset[] = assets
    .map((asset) => ({
      file: assetPath(asset, project),
      slot: asset.slot,
      sizeId: asset.sizeId,
      width: asset.width,
      height: asset.height,
      headline: headlines.get(asset.slot) ?? "",
    }))
    .sort((a, b) => a.file.localeCompare(b.file));

  const extras: ManifestExtra[] = featureGraphic
    ? [
        {
          file: FEATURE_GRAPHIC_FILE,
          width: featureGraphic.width,
          height: featureGraphic.height,
          section: "Feature graphic",
        },
      ]
    : [];

  return {
    schemaVersion: MANIFEST_SCHEMA_VERSION,
    generatedAt: project.generatedAt,
    app: { name: project.appName },
    store: project.store,
    template: { id: project.template.id, name: project.template.name },
    tone: project.tone,
    seed: project.seed,
    sizes,
    assets: manifestAssets,
    extras,
  };
}

export function buildReadme(project: ProjectFile, manifest: ExportManifest): string {
  const total = manifest.assets.length + manifest.extras.length;
  const lines: string[] = [];

  lines.push("SHOTWRIGHT EXPORT");
  lines.push(`App:  ${project.appName}`);
  lines.push(`Made: ${project.generatedAt}`);
  lines.push(`Look: ${project.template.name} (${project.template.id})`);
  lines.push("");
  lines.push(
    `${total} PNG file${total === 1 ? "" : "s"}, already the exact size each store accepts.`,
  );
  lines.push("Upload them in filename order. 01-hero.png is the image shoppers see first.");
  lines.push("");

  if (project.store === "apple") {
    lines.push("");
    lines.push("APP STORE CONNECT");
    lines.push("-----------------");
    lines.push("Path: App Store Connect > My Apps > <your app> > Distribution > App Store");
    lines.push("      > Media Manager");
    lines.push("");
    for (const size of manifest.sizes) {
      lines.push(`  ${size.folder}/   ${size.screenshots} file${size.screenshots === 1 ? "" : "s"}`);
      lines.push(`    Section: ${size.section}`);
      lines.push("");
    }
  } else {
    lines.push("");
    lines.push("GOOGLE PLAY");
    lines.push("-----------");
    lines.push("Path: Play Console > Grow users > Store presence > Main store listing > Graphics");
    lines.push("");
    for (const size of manifest.sizes) {
      lines.push(`  ${size.folder}/   ${size.screenshots} file${size.screenshots === 1 ? "" : "s"}`);
      lines.push(`    Section: Phone screenshots (2-8 images)`);
      lines.push("");
    }
    for (const extra of manifest.extras) {
      lines.push(`  ${extra.file}   ${extra.width}x${extra.height}`);
      lines.push(`    Section: ${extra.section}`);
      lines.push("");
    }
  }

  lines.push("");
  lines.push("FILES");
  lines.push("-----");
  lines.push("  manifest.json   Every file with its slot, size and headline.");
  lines.push("  README.txt      This file.");
  lines.push("");
  lines.push("NOTES");
  lines.push("-----");
  lines.push("  - Rendered on your device. No screenshot was uploaded anywhere.");
  lines.push("  - Device frames are generic vector shells drawn by shotwright, not Apple");
  lines.push("    marketing artwork.");
  lines.push("  - Filenames are stable, so re-exporting replaces the same files.");
  lines.push("");

  return lines.join("\n");
}
