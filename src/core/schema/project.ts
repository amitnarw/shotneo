import type { Store } from "../specs/types";
import type { ContentSpec, Tone } from "./content";

/**
 * The project file, part one.
 *
 * T10 only needs the metadata that the ZIP manifest and README describe. T17 grows
 * this into the full re-openable project (screenshots as data URLs, taste vector,
 * settings) and adds version-checked import; keeping the identity fields here now
 * avoids a second, differently-shaped export type later.
 */

export const PROJECT_VERSION = 1;

export interface ExportSize {
  id: string;
  label: string;
  width: number;
  height: number;
  /** The console section this size belongs in, used verbatim by README.txt. */
  section: string;
}

export interface ProjectFile {
  version: number;
  appName: string;
  /** The store this export targets. */
  store: Store;
  template: { id: string; name: string };
  tone: Tone;
  seed: number;
  /** ISO timestamp, captured when the download starts. */
  generatedAt: string;
  /** Only the sizes the user ticked for export. */
  sizes: ExportSize[];
  content: ContentSpec;
}
