import { zipSync } from "fflate";

/** Save a blob via an anchor, revoking the object URL once the download starts. */
export function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Zip already-compressed PNGs. Compression level 0: PNG data does not compress
 * further, and re-deflating ten megabytes just burns battery.
 */
export async function zipFiles(files: Array<{ name: string; blob: Blob }>): Promise<Blob> {
  const entries: Record<string, Uint8Array> = {};
  for (const file of files) {
    entries[file.name] = new Uint8Array(await file.blob.arrayBuffer());
  }
  const bytes = zipSync(entries, { level: 0 });
  return new Blob([bytes as unknown as BlobPart], { type: "application/zip" });
}
