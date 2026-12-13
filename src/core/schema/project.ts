import type { Store } from "../specs/types";
import type { ColourStyle, TypeStyle } from "./style";
import type { ContentSpec, Tone } from "./content";
import type { TasteVector } from "./taste";
import type { BackgroundSelection } from "../render/backgrounds/index";
import type { MediaAsset, PanelMedia, SetFx } from "./media";

/**
 * The project file.
 *
 * Part one (T10) is the metadata the ZIP manifest and README describe. Part two (T17)
 * adds everything needed to re-open a set later: the screenshots themselves as data
 * URLs, the taste vector, and the exact content spec including layouts.
 *
 * The screenshots are PNG data URLs on purpose. A project has to survive a browser
 * profile being wiped and move between devices, so a handle to a File or an IndexedDB
 * key is not enough.
 */

export const PROJECT_VERSION = 6;
export const PROJECT_KIND = "shotneo.project";
/** Pre-rename kind (shotwright era). Still accepted on import, normalized to PROJECT_KIND. */
export const LEGACY_PROJECT_KIND = "shotwright.project";

export interface ExportSize {
  id: string;
  label: string;
  width: number;
  height: number;
  /** The console section this size belongs in, used verbatim by README.txt. */
  section: string;
}

/** The ZIP manifest's view of a project. Kept narrow so T10 does not depend on T17. */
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

export interface ProjectScreenshot {
  /** Stable id referenced by `content.slots[].screenId`. */
  id: string;
  name: string;
  width: number;
  height: number;
  /** `data:image/png;base64,…` or `data:image/jpeg;base64,…` */
  dataUrl: string;
}

export interface ProjectDocument extends ProjectFile {
  kind: typeof PROJECT_KIND;
  screenshots: ProjectScreenshot[];
  /**
   * The palette actually used for rendering. Sampled on upload from the first file,
   * so it cannot be re-derived after a restore without changing the output.
   */
  palette: string[];
  /** Null when the user has never calibrated. */
  taste: TasteVector | null;
  /** Project-level typography default. */
  style?: TypeStyle | null;
  /** Project-level colour default. */
  colour?: ColourStyle | null;
  /** Chosen background preset; `null` means the template's own backdrop. */
  background: BackgroundSelection | null;
  /** Embedded app logo; `null` means no logo is drawn. */
  logo: { dataUrl: string; name: string } | null;
  /**
   * Project-level media library (P8). Reusable across panels; each panel points
   * at an asset id through `panelMedia`. Empty for every pre-P8 project.
   */
  mediaAssets: MediaAsset[];
  /** Backdrop/cutout settings for a panel, keyed by slot number as a string. */
  panelMedia: Record<string, PanelMedia>;
  /**
   * Set-level media (P10). Defaults to off so every pre-P10 project renders
   * exactly the same pixels until a panorama is chosen.
   */
  setFx: SetFx;
}
