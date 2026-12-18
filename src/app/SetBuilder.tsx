import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { analyzeScreens } from "../core/analyze";
import { usableScreens } from "../core/analyze/rank";
import { buildPanels } from "../core/copy/select";
import { buildCopyRequest } from "../core/ai/descriptor";
import { probeCopilot } from "../core/ai/probe";
import type { ContentSlot, ContentSpec, PanelType } from "../core/schema/content";
import { copilotEndpoint } from "./copilotConfig";
import { lintCopy, lintSet } from "../core/copy/lint";
import type { ScreenAnalysis } from "../core/schema/analysis";
import type { SetValidation, Store } from "../core/specs";
import { ensureFonts } from "../core/render/fonts";
import type { TypeStyle, ColourStyle } from "../core/schema/style";
import { DEFAULT_TYPE_STYLE, DEFAULT_COLOUR_STYLE } from "../core/schema/style";
import { samplePalette } from "../core/render/palette";
import { blobHasAlpha, previewTarget, renderOne, renderSet, resolvePanelMedia, resolvePanorama } from "../core/render/set";
import type { RenderTarget } from "../core/render/set";
import { TEMPLATES, MEDIA_TEMPLATE_IDS, getTemplate } from "../core/templates/registry";
import { bestTemplate, sortForTaste } from "../core/taste";
import type { Tone } from "../core/schema/content";
import type { TasteVector } from "../core/schema/taste";
import { loadTaste, saveTaste } from "../store/taste";
import { buildZip } from "../core/export/zip";
import type { FeatureGraphic } from "../core/export/zip";
import { renderFeatureGraphic } from "../core/render/feature";
import { PROJECT_KIND, PROJECT_VERSION } from "../core/schema/project";
import type { ProjectDocument, ProjectFile, ProjectScreenshot } from "../core/schema/project";
import type { BackgroundSelection } from "../core/render/backgrounds/index";
import { decodeLogo } from "../core/render/logo";
import type { Drawable } from "../core/render/canvas";
import { MEDIA_MAX_ASSETS } from "../core/schema/media";
import type { MediaAsset, PanelMedia, SetFx } from "../core/schema/media";
import { EMPTY_PANEL_MEDIA, EMPTY_SET_FX, defaultBackdrop, defaultCutout, hasDecoration } from "../core/schema/media";
import { decodeMediaAssets } from "../core/media/assets";
import { saveBlob } from "./download";
import ValidationPanel from "./components/ValidationPanel";
import { StickerGlyph, StickerTile } from "./components/Sticker";
import { errorCount, needsAcknowledgement, validateExport } from "./exportGate";
import type { FeatureGraphicMeta } from "./exportGate";
import { injectedFault } from "./faults";
import { sampleScreens } from "./sample";
import TasteFlow from "./TasteFlow";
import TypePanel from "./components/TypePanel";
import ColourPanel from "./components/ColourPanel";
import LogoUpload from "./components/LogoUpload";
import MediaPanel from "./components/MediaPanel";
import IconPicker from "./components/IconPicker";
import AdSlot from "./components/AdSlot";
import {
  FIELD,
  FIELD_FIELDSET,
  FIELD_LABEL_ROW,
  FILE_CONTROL,
  MUTED_SMALL,
  ROW,
} from "./components/ui";
import { adsEnabled } from "./ads";
import {
  Check,
  ChevronDown,
  ChevronUp,
  CircleCheck,
  Download,
  FolderOpen,
  Save,
  Upload,
  X,
} from "lucide-react";

interface Screen {
  id: string;
  name: string;
  canvas: HTMLCanvasElement;
}

/** Shared Tailwind recipes for the builder's stage and disclosure chrome.
 *  Semantic hook classes stay in each recipe for the headless QA scripts. */
const PILL_FIELDSET =
  "pill-fieldset m-0 border-0 p-0 [&_legend]:px-0 [&_legend]:pt-0 [&_legend]:pb-2 [&_legend]:text-sm [&_legend]:font-[650] [&_legend]:text-fg";
const SEG_PILLS = "seg-pills flex flex-wrap gap-2";
const SEG_PILL_BODY =
  "seg-pill-body sticker-choice inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-4 py-2.25 text-sm font-[650] text-fg peer-focus-visible:[outline:3px_solid_var(--focus)] peer-focus-visible:outline-offset-2";
const PILL_CHECK = "pill-check font-black text-current";
const PILL_PX = "pill-px font-mono text-[13px] font-semibold";
const PILL_SLOT = "pill-slot text-xs font-bold text-muted";
const SAMPLE_LINK = "sticker-btn sticker-btn-sm";
const TPL_BTN =
  "tpl group flex w-31 flex-[0_0_auto] cursor-pointer flex-col border-0 bg-transparent p-0 text-left text-fg transition-transform duration-140 active:scale-[0.97] motion-reduce:transition-none";
const TPL_IMG =
  "block h-auto w-full rounded-xl border-2 bg-black outline-2 outline-offset-[3px] transition-[transform,border-color,box-shadow] duration-150 group-hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0";
const SECTION_CLASS = "section group rounded-[14px] border border-line bg-panel";
const SECTION_SUMMARY =
  "flex cursor-pointer list-none items-center justify-between gap-2.5 px-3 py-2.5 font-[650] [&::-webkit-details-marker]:hidden";
const SECTION_HINT =
  "muted small ml-auto overflow-hidden text-[13px] font-normal text-ellipsis whitespace-nowrap text-muted";
const SECTION_BODY =
  "section-body hidden flex-col gap-3 px-3 pb-3 group-open:flex group-open:animate-[section-reveal_120ms_ease-out_both] [&>.panel]:m-0 [&>.panel]:p-3";
const CHEVRON = "disclosure-chevron shrink-0 transition-transform duration-150 group-open:rotate-180";
const PRIMARY_FILE = "file primary-file sticker-btn sticker-btn-lg relative";
const HEADER_ACTION =
  "header-action sticker-choice relative inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full px-3 py-1.25 text-xs whitespace-nowrap";

interface Preview {
  slot: number;
  url: string;
  width: number;
  height: number;
}

/**
 * A rendered archive waiting for the user to acknowledge validation errors. The ZIP
 * is already built, so "Export anyway" saves it without rendering again.
 */
interface PendingExport {
  zip: Blob;
  filename: string;
  validation: SetValidation;
  assetCount: number;
  hasFeature: boolean;
  folders: string[];
}

/**
 * Export targets. `section` is the console section name, copied verbatim into the
 * ZIP's README so the folder-to-slot mapping cannot be misread. Apple dropped
 * inch labels: the required slot is the Dynamic Island medium class (1179×2556
 * or 1206×2622, spec apple.iphone.di-medium.1206 / .1179) and the large class
 * (1320×2868) is optional-but-accepted — so the default Apple ZIP carries the
 * 1206 required folder and the 1320 large folder, with 1179 as an opt-in pill.
 * 1320 is never described as required anywhere in copy or README.
 */
type Target = RenderTarget & { section: string; short: string; slot: string };

const TARGETS: Record<Store, Target[]> = {
  apple: [
    {
      id: "iphone-medium-1206",
      label: "iPhone medium · required — 1206×2622",
      short: "iPhone medium",
      slot: "Required",
      width: 1206,
      height: 2622,
      profile: "ios",
      section: "iPhone medium (required class)",
    },
    {
      id: "iphone-6.9",
      label: "iPhone large · optional — 1320×2868",
      short: "iPhone large",
      slot: "Large",
      width: 1320,
      height: 2868,
      profile: "ios",
      section: "iPhone large",
    },
    {
      id: "iphone-6.1",
      label: "iPhone medium (alt) — 1179×2556",
      short: "iPhone medium",
      slot: "Optional",
      width: 1179,
      height: 2556,
      profile: "ios",
      section: "iPhone medium (required class)",
    },
  ],
  play: [
    {
      id: "play-phone",
      label: "Play phone — 1080×1920",
      short: "Play phone",
      slot: "Phone",
      width: 1080,
      height: 1920,
      profile: "play",
      section: "Phone screenshots",
    },
  ],
};

/** Pre-checked sizes per store. Apple defaults to 1206 (required) + 1320 (large). */
const DEFAULT_SIZE_IDS: Record<Store, string[]> = {
  apple: ["iphone-medium-1206", "iphone-6.9"],
  play: ["play-phone"],
};

function defaultSizeIds(store: Store): string[] {
  return [...DEFAULT_SIZE_IDS[store]];
}

const DEFAULT_APP_NAME = "Your app";

/** Panel type names as shown in the editor. */
const PANEL_BADGES: Record<PanelType, string> = {
  app: "App",
  statement: "Statement",
  feature: "Feature",
  stat: "Stat",
  proof: "Proof",
  compare: "Compare",
  cta: "CTA",
};

const TONES: Tone[] = ["bold", "warm", "technical", "playful"];
const PREVIEW_WIDTH = 420;
const TILE_MODE_KEY = "shotneo.ui.tileMode";
/** Code-split: the 79-preset catalogue is only fetched when Style is opened. */
const BackgroundPicker = lazy(() => import("./components/BackgroundPicker"));
const SECTION_KEY = "shotneo.ui.sections";
type TileMode = "grid" | "strip";
type SectionName = "set" | "style" | "panels" | "export";
type SectionState = Record<SectionName, boolean>;

function savedTileMode(): TileMode {
  try {
    return window.localStorage.getItem(TILE_MODE_KEY) === "strip" ? "strip" : "grid";
  } catch {
    return "grid";
  }
}

function savedSections(): SectionState {
  const sections: SectionState = {
    set: true,
    style: false,
    panels: false,
    export: false,
  };
  try {
    const raw = window.localStorage.getItem(SECTION_KEY);
    if (!raw) return sections;
    const parsed = JSON.parse(raw) as Partial<Record<SectionName, unknown>>;
    for (const name of Object.keys(sections) as SectionName[]) {
      if (typeof parsed[name] === "boolean") sections[name] = parsed[name] as boolean;
    }
  } catch {
    /* blocked or corrupt storage: use the defaults for this session */
  }
  return sections;
}
const MAX_SCREENS = 8;
/** Used before any screenshot exists, so the gallery still has an order. */
const FALLBACK_PALETTE = ["#7c6cf0", "#101016", "#f3f3f0"];

/** Full state snapshot behind the 10-second Undo toast (remove / panel /
 *  shuffle / store-switch). Screens are canvas references, so restoring the
 *  arrays restores the exact set without re-decoding anything. */
interface BuilderSnapshot {
  screens: Screen[];
  overrides: Record<number, string>;
  panelEdits: Record<number, Record<string, string>>;
  panelTypes: PanelType[];
  store: Store;
  sizeIds: string[];
  seed: number;
}

interface UndoOffer {
  label: string;
  snap: BuilderSnapshot;
}

interface LastExport {
  filename: string;
  folders: string[];
  count: number;
  hasFeature: boolean;
}

/** Decode an embedded screenshot into a canvas the renderer can draw. */
function decodeScreenshot(shot: ProjectScreenshot): Promise<HTMLCanvasElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Canvas 2D is unavailable in this browser."));
        return;
      }
      ctx.drawImage(image, 0, 0);
      resolve(canvas);
    };
    image.onerror = () => reject(new Error("A screenshot in this project could not be decoded."));
    image.src = shot.dataUrl;
  });
}

function blankCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  return canvas;
}

export default function SetBuilder() {
  /** Read once at startup: the gallery should be sorted on first paint. */
  const savedTaste = useMemo(() => loadTaste(), []);

  const [store, setStore] = useState<Store>("apple");
  const [tone, setTone] = useState<Tone>(savedTaste?.tone ?? "bold");
  /** Step 2 completes when a template is picked, not when screenshots land.
   *  Peeked here because the templateId initializer below consumes the key. */
  const [lookPicked, setLookPicked] = useState(() => {
    try {
      return Boolean(window.localStorage.getItem("shotneo.template.preselect"));
    } catch {
      return false;
    }
  });
  const [templateId, setTemplateId] = useState(() => {
    // A template tile on the landing page preselects itself here exactly once.
    try {
      const picked = window.localStorage.getItem("shotneo.template.preselect");
      if (picked) {
        window.localStorage.removeItem("shotneo.template.preselect");
        if (TEMPLATES.some((t) => t.id === picked)) return picked;
      }
    } catch {
      /* storage blocked: fall through to the taste default */
    }
    return bestTemplate(savedTaste, TEMPLATES)?.id ?? "minimal-01";
  });
  const [taste, setTaste] = useState<TasteVector | null>(savedTaste);
  const [tuning, setTuning] = useState(false);
  const [appName, setAppName] = useState(DEFAULT_APP_NAME);
  /** Only a name the user typed is sent to the Copilot; filename guesses stay local. */
  const [appNameSource, setAppNameSource] = useState<"default" | "file" | "user">("default");
  const [screens, setScreens] = useState<Screen[]>([]);
  const [analysis, setAnalysis] = useState<ScreenAnalysis[]>([]);
  /** Ordered list of panel types; drives `buildPanels`. Edited by the panel list UI. */
  const [panelTypes, setPanelTypes] = useState<PanelType[]>([]);
  const [analyzing, setAnalyzing] = useState(false);
  const [overrides, setOverrides] = useState<Record<number, string>>({});
  /** Type-specific field edits keyed by panel slot (stat value/label, proof quote/source, etc.). */
  const [panelEdits, setPanelEdits] = useState<Record<number, Record<string, string>>>({});
  const [copilot, setCopilot] = useState<"checking" | "ready" | "unavailable">("checking");
  const [aiBusy, setAiBusy] = useState(false);
  const [aiContent, setAiContent] = useState<{ key: string; spec: ContentSpec } | null>(null);
  const [aiNote, setAiNote] = useState<string | null>(null);
  const [pendingExport, setPendingExport] = useState<PendingExport | null>(null);
  const [projectBusy, setProjectBusy] = useState(false);
  /** A project restored from disk keeps its saved order instead of being re-ranked. */
  const [lockedOrder, setLockedOrder] = useState<Screen[] | null>(null);
  const [restored, setRestored] = useState<{ key: string; spec: ContentSpec } | null>(null);
  /** Palette captured in a project; the same screens can yield a different one after reordering. */
  const [restoredPalette, setRestoredPalette] = useState<string[] | null>(null);
  const [seed, setSeed] = useState(7);
  const [sizeIds, setSizeIds] = useState<string[]>(() => defaultSizeIds("apple"));
  /** Drag feedback on the dropzone/stage, plus the inline upload error. */
  const [dragOver, setDragOver] = useState(false);
  const [dropError, setDropError] = useState<string | null>(null);
  /** 10-second undo for destructive actions; the timer lives in a ref. */
  const [undo, setUndo] = useState<UndoOffer | null>(null);
  const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** Set when a ZIP actually downloads: drives the success panel + stepper. */
  const [lastExport, setLastExport] = useState<LastExport | null>(null);
  /** First-preview reveal runs once per set (200ms), never on every re-render. */
  const [previewSeen, setPreviewSeen] = useState(false);
  /** Template strip shows the taste-sorted top 5 until expanded in place. */
  const [allTemplates, setAllTemplates] = useState(false);
  /** The "More design options" disclosure starts closed on every load. */
  const [optionsOpen, setOptionsOpen] = useState(false);
  /** Undo restores panelTypes explicitly; this stops the length effect
   *  from immediately resetting them to the default structure. */
  const skipPanelReset = useRef(false);
  /** The taste-default template: the only thumb badged "Recommended". */
  const defaultTemplateId = useMemo(
    () => bestTemplate(savedTaste, TEMPLATES)?.id ?? "minimal-01",
    [savedTaste],
  );
  const [previews, setPreviews] = useState<Preview[]>([]);
  /** Selected panel in the preview stage; grid mode is the default. */
  const [selectedSlot, setSelectedSlot] = useState(1);
  const [tileMode, setTileMode] = useState<TileMode>(savedTileMode);
  const [sections, setSections] = useState<SectionState>(savedSections);
  const [headerTarget, setHeaderTarget] = useState<HTMLElement | null>(null);
  const [rendering, setRendering] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  /** Project-level typography default. Null means use DEFAULT_TYPE_STYLE. */
  const [style, setStyle] = useState<TypeStyle | null>(null);
  /** Project-level colour default. Null means use DEFAULT_COLOUR_STYLE. */
  const [colour, setColour] = useState<ColourStyle | null>(null);
  /** Project background preset. Null means keep the template's own backdrop. */
  const [background, setBackground] = useState<BackgroundSelection | null>(null);
  /** Embedded logo as a data URL; null means no logo. */
  const [logo, setLogo] = useState<{ dataUrl: string; name: string } | null>(null);
  /** Project-level media library (P8). */
  const [mediaAssets, setMediaAssets] = useState<MediaAsset[]>([]);
  /** Backdrop/cutout settings keyed by panel slot. */
  const [panelMedia, setPanelMedia] = useState<Record<string, PanelMedia>>({});
  /** Set-level seamless panorama (P10). Off leaves every panel untouched. */
  const [setFx, setSetFx] = useState<SetFx>(EMPTY_SET_FX);
  /** Decoded media images, shared by every preview/export render. */
  const [mediaDrawables, setMediaDrawables] = useState<Map<string, Drawable>>(new Map());

  const urlsRef = useRef<string[]>([]);
  const profile = store === "apple" ? "ios" : "play";

  /** One probe per page load. A failure disables the button, never the builder.
   *  Prod builds skip the probe (and hide the button): the no-storage launch
   *  ships without a Copilot endpoint, so there is nothing to probe. */
  useEffect(() => {
    if (!import.meta.env.DEV) {
      setCopilot("unavailable");
      return;
    }
    let cancelled = false;
    void probeCopilot({ endpoint: copilotEndpoint() }).then((ready) => {
      if (!cancelled) setCopilot(ready ? "ready" : "unavailable");
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const palette = useMemo(() => {
    if (restoredPalette) return restoredPalette;
    const first = screens[0];
    if (!first) return FALLBACK_PALETTE;
    try {
      return samplePalette(first.canvas);
    } catch {
      return FALLBACK_PALETTE;
    }
  }, [screens, restoredPalette]);

  /** Calibrated look first, then whatever suits the app's palette. */
  const gallery = useMemo(() => {
    // The media templates are appended after the original twelve: P8 must not
    // reshuffle a gallery the user has already learned.
    const base = sortForTaste(
      TEMPLATES.filter((template) => !MEDIA_TEMPLATE_IDS.has(template.id)),
      palette,
      taste,
    );
    return [...base, ...TEMPLATES.filter((template) => MEDIA_TEMPLATE_IDS.has(template.id))];
  }, [palette, taste]);

  /** Top 5 for the strip, with the selected template always kept in it. */
  const stripTemplates = useMemo(() => {
    const top = gallery.slice(0, 5);
    if (top.some((t) => t.id === templateId)) return top;
    const selected = gallery.find((t) => t.id === templateId);
    return selected ? [...top.slice(0, 4), selected] : top;
  }, [gallery, templateId]);

  /** Decode each media asset once per project, not once per render. */
  useEffect(() => {
    let cancelled = false;
    void decodeMediaAssets(mediaAssets).then((map) => {
      if (!cancelled) setMediaDrawables(map);
    });
    return () => {
      cancelled = true;
    };
  }, [mediaAssets]);

  /**
   * Analyze every screen once per upload. This is what decides the order, so it
   * runs before the first preview render; until it lands the builder uses upload
   * order, which is also the fallback if analysis finds nothing usable.
   */
  useEffect(() => {
    if (screens.length === 0) {
      setAnalysis([]);
      setAnalyzing(false);
      return;
    }

    let cancelled = false;
    setAnalyzing(true);
    const timer = setTimeout(() => {
      void (async () => {
        try {
          const result = await analyzeScreens(
            screens.map((screen) => ({
              id: screen.id,
              source: screen.canvas,
              width: screen.canvas.width,
              height: screen.canvas.height,
            })),
          );
          if (!cancelled) setAnalysis(result);
        } catch {
          if (!cancelled) setAnalysis([]);
        } finally {
          if (!cancelled) setAnalyzing(false);
        }
      })();
    }, 120);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [screens]);

  const byId = useMemo(() => new Map(analysis.map((a) => [a.id, a])), [analysis]);

  /** Screens in listing order: analyzer slots first, upload order as fallback. */
  const orderedScreens = useMemo(() => {
    // An imported project must render exactly as it was saved: the analyzer still
    // runs for descriptors, but it does not get to reorder a restored set.
    if (lockedOrder) {
      const ids = new Set(screens.map((screen) => screen.id));
      const kept = lockedOrder.filter((screen) => ids.has(screen.id));
      if (kept.length > 0 && kept.length === screens.length) return kept;
    }

    const usable = usableScreens(analysis);
    if (usable.length === 0) return screens;
    const lookup = new Map(screens.map((s) => [s.id, s]));
    return usable
      .map((a) => lookup.get(a.id))
      .filter((s): s is Screen => s !== undefined);
  }, [analysis, screens, lockedOrder]);

  const skipped = useMemo(
    () => analysis.filter((a) => a.slot === null),
    [analysis],
  );

  // Default panel structure: one app panel per screenshot, minimum three
  // (Round 2 backlog 1). The old default opened and closed with statement/
  // proof/cta panels whose auto-copy is written for a habit-tracker sample —
  // "Tick habits off daily" over the finance samples, plus an invented proof
  // quote — so the default export no longer matched the screens shown. App
  // panels draw kind-matched library copy, which keeps every default headline
  // about the screenshot beside it. Statement/feature/proof/cta remain
  // one-click panel types in the editor, and "Add panel" still adds a CTA.
  useEffect(() => {
    const n = orderedScreens.length;
    if (skipPanelReset.current) {
      // Undo just restored an explicit panel structure; keep it.
      skipPanelReset.current = false;
      return;
    }
    if (n === 0) {
      setPanelTypes([]);
      return;
    }
    setPanelTypes(Array(Math.max(3, n)).fill("app") as PanelType[]);
  }, [orderedScreens.length]);

  const contentKey = `${tone}|${profile}|${seed}|${orderedScreens.map((s) => s.id).join(",")}`;

  const libraryContent = useMemo(
    () =>
      panelTypes.length === 0
        ? { slots: [], tone, source: "library" as const }
        : buildPanels({
            kinds: panelTypes,
            screenIds: orderedScreens.map((s) => s.id),
            screenKinds: orderedScreens.map(
              (s) => byId.get(s.id)?.descriptors.kind ?? "unknown",
            ),
            tone,
            profile,
            seed,
          }),
    [panelTypes, orderedScreens, byId, tone, profile, seed],
  );

  // Generated or restored copy is pinned to the input it was made for. Stale copy is
  // ignored by the key check, and handlers clear it so returning to an old tone cannot
  // resurrect something the user has moved on from.
  const content =
    restored?.key === contentKey
      ? restored.spec
      : aiContent?.key === contentKey
        ? aiContent.spec
        : libraryContent;

  // A pending archive (and its success panel) is only valid for the inputs
  // that produced it.
  useEffect(() => {
    setPendingExport(null);
    setLastExport(null);
  }, [contentKey, store, templateId, sizeIds]);

  /** Content with any user edits applied. Everything downstream renders this. */
  const renderContent = useMemo(
    () => ({
      ...content,
      slots: content.slots.map((slot) => {
        const edited = overrides[slot.slot]?.trim();
        const extra = panelEdits[slot.slot] ?? {};
        const withCopy: ContentSlot = (() => {
          switch (slot.type) {
            case "stat":
              return {
                ...(edited ? { ...slot, headline: edited } : slot),
                value: extra.value ?? slot.value,
                label: extra.label ?? slot.label,
              };
            case "proof":
              return {
                ...(edited ? { ...slot, headline: edited } : slot),
                quote: extra.quote ?? slot.quote,
                source: extra.source ?? slot.source,
              };
            case "cta":
              return {
                ...(edited ? { ...slot, headline: edited } : slot),
                line: extra.line ?? slot.line,
                sub: extra.sub ?? slot.sub,
              };
            case "compare":
              return {
                ...(edited ? { ...slot, headline: edited } : slot),
                beforeLabel: extra.beforeLabel ?? slot.beforeLabel,
                afterLabel: extra.afterLabel ?? slot.afterLabel,
              };
            default:
              return edited ? { ...slot, headline: edited } : slot;
          }
        })();
        // IconPicker edits one panel at a time; an empty string means "no icon".
        const icon = extra.icon;
        return icon === undefined ? withCopy : { ...withCopy, icon: icon === "" ? null : icon };
      }),
    }),
    [content, overrides, panelEdits],
  );

  const setLint = useMemo(
    () => lintSet(renderContent.slots.map((s) => s.headline)),
    [renderContent],
  );

  useEffect(() => {
    if (screens.length === 0) {
      setPreviews([]);
      return;
    }

    let cancelled = false;
    let committed = false;
    const created: string[] = [];

    const timer = setTimeout(() => {
      void (async () => {
        try {
          setRendering(true);
          const effectiveStyle = style ?? DEFAULT_TYPE_STYLE;
          await ensureFonts(effectiveStyle.pairingId);
          if (cancelled) return;

          const target = TARGETS[store][0] as RenderTarget;
          const small = previewTarget(target, PREVIEW_WIDTH);
          const next: Preview[] = [];
          const logoDrawable = logo ? await decodeLogo(logo.dataUrl) : null;
          if (cancelled) return;
          const panorama = resolvePanorama(setFx, mediaDrawables);

          for (const [slotIndex, slot] of renderContent.slots.entries()) {
            // Only `app` (and `compare`) panels reference a screenshot; every other
            // panel draws on the theme background, so there is nothing to look up.
            let screenshot: HTMLCanvasElement | undefined;
            if (slot.type === "app") {
              const screenId = slot.screenId;
              if (!screenId) continue;
              screenshot = orderedScreens.find((s) => s.id === screenId)?.canvas;
              if (!screenshot) continue;
            }

            const blob = await renderOne({
              template: getTemplate(templateId),
              headline: slot.headline,
              subhead: slot.subhead,
              wordmark: appNameSource === "user" ? appName.trim() || null : null,
              screenshot: screenshot ?? blankCanvas(),
              target: small,
              palette,
              seed,
              layout: slot.layout,
              panel: slot,
              style: effectiveStyle ? { type: effectiveStyle, colour: colour ?? undefined } : null,
              background,
              logo: logoDrawable,
              media: resolvePanelMedia(slot.slot, panelMedia, mediaDrawables),
              panelIndex: slotIndex,
              panelCount: renderContent.slots.length,
              panorama,
            });
            if (cancelled) return;
            const url = URL.createObjectURL(blob);
            created.push(url);
            next.push({
              slot: slot.slot,
              url,
              width: small.width,
              height: small.height,
            });
          }

          for (const url of urlsRef.current) URL.revokeObjectURL(url);
          urlsRef.current = next.map((p) => p.url);
          committed = true;
          setPreviews(next);
          setError(null);
        } catch (e) {
          if (!cancelled) setError(e instanceof Error ? e.message : String(e));
        } finally {
          if (!cancelled) setRendering(false);
        }
      })();
    }, 180);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      if (!committed) for (const url of created) URL.revokeObjectURL(url);
    };
  }, [orderedScreens, renderContent, templateId, store, seed, palette, background, logo, style, colour, panelMedia, mediaDrawables, setFx, appName, appNameSource]);

  useEffect(
    () => () => {
      for (const url of urlsRef.current) URL.revokeObjectURL(url);
    },
    [],
  );

  // "See it with sample screenshots" on the landing page sets this key once;
  // consume it here and load the samples, exactly like the template preselect.
  useEffect(() => {
    try {
      if (window.localStorage.getItem("shotneo.ui.samples") === "1") {
        window.localStorage.removeItem("shotneo.ui.samples");
        useSample();
      }
    } catch {
      /* storage blocked: builder opens empty */
    }
    // One-shot on mount only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // First-preview reveal: fire the 200ms animation the first time previews
  // exist for a set, and re-arm when the set is cleared.
  useEffect(() => {
    if (previews.length > 0 && !previewSeen) setPreviewSeen(true);
    if (screens.length === 0 && previewSeen) setPreviewSeen(false);
  }, [previews.length, screens.length, previewSeen]);

  // A blocked storage api must not break the builder; neither should a stale
  // selection pointing at a panel that no longer exists.
  useEffect(() => {
    try {
      window.localStorage.setItem(TILE_MODE_KEY, tileMode);
    } catch {
      /* storage disabled: view mode lasts for this session only */
    }
  }, [tileMode]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SECTION_KEY, JSON.stringify(sections));
    } catch {
      /* storage disabled: section state lasts for this session only */
    }
  }, [sections]);

  // Save/Open live in the studio header; the state that drives them stays here.
  useEffect(() => {
    setHeaderTarget(document.getElementById("studio-header-actions"));
  }, []);

  useEffect(() => {
    const count = renderContent.slots.length;
    setSelectedSlot((current) => (count === 0 ? 1 : Math.min(Math.max(current, 1), count)));
  }, [renderContent.slots.length]);

  /** Drop copy that no longer describes the current inputs. */
  function clearAuthored() {
    setAiContent(null);
    setAiNote(null);
    setRestored(null);
  }

  /** Capture everything an Undo might need to restore. */
  function snapshotNow(): BuilderSnapshot {
    return {
      screens,
      overrides,
      panelEdits,
      panelTypes,
      store,
      sizeIds,
      seed,
    };
  }

  /** Offer a 10-second Undo for the action that just happened. */
  function offerUndo(label: string, snap: BuilderSnapshot) {
    if (undoTimer.current) clearTimeout(undoTimer.current);
    setUndo({ label, snap });
    undoTimer.current = setTimeout(() => setUndo(null), 10_000);
  }

  function applyUndo() {
    const offer = undo;
    if (!offer) return;
    if (undoTimer.current) clearTimeout(undoTimer.current);
    if (offer.snap.screens.length !== screens.length) skipPanelReset.current = true;
    setScreens(offer.snap.screens);
    setOverrides(offer.snap.overrides);
    setPanelEdits(offer.snap.panelEdits);
    setPanelTypes(offer.snap.panelTypes);
    setStore(offer.snap.store);
    setSizeIds(offer.snap.sizeIds);
    setSeed(offer.snap.seed);
    setUndo(null);
    setNotice("Restored. Nothing was lost.");
  }

  /**
   * Switching store remaps sizes only. Screenshots, the chosen template and
   * every edited headline survive; the store-switch itself is undoable.
   */
  function changeStore(next: Store) {
    if (next === store) return;
    offerUndo("Store switched", snapshotNow());
    setStore(next);
    setSizeIds(defaultSizeIds(next));
    setNotice(
      `Switched to ${next === "apple" ? "App Store" : "Google Play"} sizes. ` +
        "Your screenshots, template, and headlines stayed the same.",
    );
  }

  /** Drag feedback must be visible, not just preventDefault: highlight +
   *  expand the dropzone while files are over it (empty state and stage). */
  function onStageDragEnter(e: { preventDefault(): void }) {
    e.preventDefault();
    setDragOver(true);
  }

  function onStageDragOver(e: { preventDefault(): void; dataTransfer: { dropEffect: string } }) {
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
    setDragOver(true);
  }

  function onStageDragLeave(e: { currentTarget: HTMLElement; relatedTarget: EventTarget | null }) {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragOver(false);
  }

  function onStageDrop(e: { preventDefault(): void; dataTransfer: { files: FileList } }) {
    e.preventDefault();
    setDragOver(false);
    void addFiles(e.dataTransfer.files);
  }

  /** "Make another set" after a successful download. */
  function resetSet() {
    setScreens([]);
    setOverrides({});
    setPanelEdits({});
    setPanelTypes([]);
    setSelectedSlot(1);
    setLastExport(null);
    setDropError(null);
    setError(null);
    setNotice(null);
    setLockedOrder(null);
    setRestoredPalette(null);
    clearAuthored();
  }

  async function addFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setError(null);
    setDropError(null);
    const remaining = MAX_SCREENS - screens.length;
    if (files.length > remaining) {
      setNotice(
        `Only the first ${remaining} screenshot${remaining === 1 ? "" : "s"} fit. ` +
          `shotneo takes up to ${MAX_SCREENS} screens in a set. Remove one and try again.`,
      );
    }
    try {
      const added: Screen[] = [];
      for (const file of Array.from(files).slice(0, Math.max(0, remaining))) {
        const bitmap = await createImageBitmap(file);
        const canvas = document.createElement("canvas");
        canvas.width = bitmap.width;
        canvas.height = bitmap.height;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Canvas 2D is unavailable in this browser.");
        ctx.drawImage(bitmap, 0, 0);
        bitmap.close();
        added.push({
          id: `${file.name}-${Date.now()}-${added.length}`,
          name: file.name,
          canvas,
        });
      }
      // A reasonable app name beats "Your app" in the README, and the filename is
      // the only hint we have without asking another question.
      if (appName === DEFAULT_APP_NAME && screens.length === 0) {
        const guess = (Array.from(files)[0]?.name ?? "")
          .replace(/\.[^.]+$/, "")
          .replace(/[-_]+/g, " ")
          .trim()
          .slice(0, 40);
        if (guess) {
          setAppName(guess);
          setAppNameSource("file");
        }
      }
      setScreens((prev) => [...prev, ...added].slice(0, MAX_SCREENS));
      setLockedOrder(null);
      setRestoredPalette(null);
      clearAuthored();
    } catch (e) {
      // Shown right at the dropzone, with what to try instead.
      const message = e instanceof Error ? e.message : String(e);
      setDropError("That file can't be read. Try a PNG, JPG or WebP.");
      setError(message);
    }
  }

  function useSample() {
    setDropError(null);
    setLastExport(null);
    if (appName === DEFAULT_APP_NAME) setAppName("Sample app");
    const canvases = sampleScreens();
    setScreens(
      canvases.map((canvas, i) => ({
        id: `sample-${i}-${Date.now()}`,
        name: ["Today", "Insights", "Profile"][i] ?? `Sample ${i + 1}`,
        canvas,
      })),
    );
    setOverrides({});
    setError(null);
    setLockedOrder(null);
    setRestoredPalette(null);
    clearAuthored();
  }

  function removeScreen(id: string) {
    offerUndo("Screenshot removed", snapshotNow());
    setScreens((prev) => prev.filter((s) => s.id !== id));
    setOverrides({});
    setRestoredPalette(null);
    clearAuthored();
  }

  function toggleSize(id: string) {
    setSizeIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  function shuffleCopy() {
    offerUndo("Headlines shuffled", snapshotNow());
    setSeed((s) => s + 1);
    setOverrides({});
    setPanelEdits({});
    clearAuthored();
  }

  function changePanelType(slot: number, next: PanelType) {
    setPanelTypes((prev) => prev.map((t, i) => (i + 1 === slot ? next : t)));
    setOverrides({});
    setPanelEdits({});
    clearAuthored();
  }

  function setHeadlineEdit(slot: number, value: string) {
    setOverrides((prev) => ({ ...prev, [slot]: value }));
  }

  function setFieldEdit(slot: number, field: string, value: string) {
    setPanelEdits((prev) => ({
      ...prev,
      [slot]: { ...(prev[slot] ?? {}), [field]: value },
    }));
  }

  function toggleSection(name: SectionName, open: boolean) {
    setSections((prev) => ({ ...prev, [name]: open }));
  }

  /** Persist the media layer settings for one panel; empty settings are removed. */
  function setSlotMedia(slot: number, next: PanelMedia) {
    setPanelMedia((prev) => {
      const key = String(slot);
      if (!next.backdrop && !next.cutout && !hasDecoration(next)) {
        const copy = { ...prev };
        delete copy[key];
        return copy;
      }
      return { ...prev, [key]: next };
    });
  }

  /** Point the selected panel at an asset, keeping the other layer intact. */
  function applyAssetToSlot(asset: MediaAsset) {
    setPanelMedia((prev) => {
      const key = String(selectedSlot);
      const current = prev[key] ?? EMPTY_PANEL_MEDIA;
      const next: PanelMedia =
        asset.kind === "photo"
          ? { ...current, backdrop: defaultBackdrop(asset.id) }
          : { ...current, cutout: defaultCutout(asset.id) };
      return { ...prev, [key]: next };
    });
  }

  function addMediaAsset(asset: MediaAsset) {
    if (mediaAssets.length >= MEDIA_MAX_ASSETS) return;
    setMediaAssets((prev) =>
      prev.length >= MEDIA_MAX_ASSETS ? prev : [...prev, asset],
    );
    applyAssetToSlot(asset);
  }

  /** Deleting an asset must also clear every panel that pointed at it. */
  function removeMediaAsset(id: string) {
    setMediaAssets((prev) => prev.filter((asset) => asset.id !== id));
    setPanelMedia((prev) => {
      const next: Record<string, PanelMedia> = {};
      for (const [key, media] of Object.entries(prev)) {
        const backdrop = media.backdrop?.assetId === id ? null : media.backdrop;
        const cutout = media.cutout?.assetId === id ? null : media.cutout;
        const keep = backdrop || cutout || hasDecoration(media);
        if (keep) next[key] = { ...media, backdrop, cutout };
      }
      return next;
    });
  }

  function addPanel() {
    setPanelTypes((prev) => {
      if (prev.length >= 10) return prev;
      return [...prev, "cta"];
    });
    setOverrides({});
    setPanelEdits({});
    clearAuthored();
  }

  function removePanel(slot: number) {
    if (panelTypes.length > 3) offerUndo("Panel removed", snapshotNow());
    setPanelTypes((prev) => {
      if (prev.length <= 3) return prev;
      return prev.filter((_, i) => i + 1 !== slot);
    });
    setOverrides({});
    setPanelEdits({});
    clearAuthored();
  }

  function movePanel(slot: number, dir: -1 | 1) {
    setPanelTypes((prev) => {
      const i = slot - 1;
      const j = i + dir;
      if (j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      const a = next[i];
      const b = next[j];
      if (a === undefined || b === undefined) return prev;
      next[i] = b;
      next[j] = a;
      return next;
    });
    clearAuthored();
  }

  async function writeWithAi() {
    if (copilot !== "ready" || orderedScreens.length === 0) return;

    const descriptorScreens = orderedScreens
      .map((screen, index) => {
        const read = byId.get(screen.id);
        return read ? { slot: index + 1, descriptor: read.descriptors } : null;
      })
      .filter((entry): entry is { slot: number; descriptor: ScreenAnalysis["descriptors"] } =>
        entry !== null,
      );

    if (descriptorScreens.length === 0) {
      setAiNote("Screenshots are still being read. Try again in a moment.");
      return;
    }

    const request = buildCopyRequest({
      app: {
        ...(appNameSource === "user" && appName.trim() ? { name: appName.trim() } : {}),
      },
      tone,
      profile,
      screens: descriptorScreens,
    });

    setAiBusy(true);
    setAiNote(null);
    setNotice(null);
    try {
      // Zod and the response validator are only needed when someone asks for AI
      // copy, so they live in a lazily loaded chunk.
      const { generateCopy } = await import("../core/ai/client");
      const outcome = await generateCopy(request, libraryContent, {
        endpoint: copilotEndpoint(),
      });

      if (outcome.status === "ok") {
        const total = libraryContent.slots.length;
        const wrote = outcome.merged.accepted.length;
        const kept = total - wrote;
        setAiContent({ key: contentKey, spec: outcome.merged.content });
        setNotice(
          `AI wrote ${wrote} of ${total} headline${total === 1 ? "" : "s"}.${kept > 0 ? ` ${kept} kept the template copy.` : ""}`,
        );
      } else if (outcome.status === "rejected") {
        setAiNote("AI answered, but nothing passed the store rules. Template copy is unchanged.");
      } else if (outcome.status === "invalid") {
        setAiNote("AI sent something unusable. Template copy is unchanged.");
      } else {
        setAiNote("AI did not answer just now. Template copy is unchanged.");
      }
    } finally {
      setAiBusy(false);
    }
  }

  async function saveProject() {
    if (orderedScreens.length === 0) return;
    setProjectBusy(true);
    setError(null);
    setNotice(null);
    try {
      const screenshots: ProjectScreenshot[] = await Promise.all(
        orderedScreens.map(async (screen) => ({
          id: screen.id,
          name: screen.name,
          width: screen.canvas.width,
          height: screen.canvas.height,
          dataUrl: screen.canvas.toDataURL("image/png"),
        })),
      );

      const chosen = TARGETS[store].filter((target) => sizeIds.includes(target.id));
      const sizes = (chosen.length > 0 ? chosen : TARGETS[store]).map((target) => ({
        id: target.id,
        label: target.label,
        width: target.width,
        height: target.height,
        section: target.section,
      }));

      const project: ProjectDocument = {
        kind: PROJECT_KIND,
        version: PROJECT_VERSION,
        appName: appName.trim() || DEFAULT_APP_NAME,
        store,
        template: { id: templateId, name: getTemplate(templateId).name },
        tone,
        seed,
        generatedAt: new Date().toISOString(),
        sizes,
        content: renderContent,
        screenshots,
        palette,
        taste,
        style: style ?? DEFAULT_TYPE_STYLE,
        colour: colour ?? DEFAULT_COLOUR_STYLE,
        background,
        logo,
        mediaAssets,
        panelMedia,
        setFx,
      };

      const { serializeProject } = await import("../core/project/io");
      saveBlob(
        new Blob([serializeProject(project)], { type: "application/json" }),
        "shotneo-project.json",
      );
      setNotice(
        `Saved a project with ${screenshots.length} screenshot${screenshots.length === 1 ? "" : "s"}, the ${project.template.name} look and your headlines. Open it later to continue.`,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setProjectBusy(false);
    }
  }

  async function openProject(file: File | null | undefined) {
    if (!file) return;
    setProjectBusy(true);
    setError(null);
    setNotice(null);
    try {
      const text = await file.text();
      const { parseProject } = await import("../core/project/io");
      const result = parseProject(text);
      if (!result.ok) {
        setError(result.error);
        return;
      }

      const doc = result.doc;
      if (!TEMPLATES.some((template) => template.id === doc.template.id)) {
        setError(
          `This project uses the "${doc.template.name}" template, which this build does not have.`,
        );
        return;
      }

      const restoredScreens: Screen[] = [];
      for (const shot of doc.screenshots) {
        restoredScreens.push({
          id: shot.id,
          name: shot.name,
          canvas: await decodeScreenshot(shot),
        });
      }

      setAppName(doc.appName);
      setAppNameSource("user");
      setStore(doc.store);
      setTone(doc.tone);
      setTemplateId(doc.template.id);
      setSeed(doc.seed);
      setScreens(restoredScreens);
      setLockedOrder(restoredScreens);
      setRestoredPalette(doc.palette);
      setStyle(doc.style ?? null);
      setColour(doc.colour ?? null);
      setBackground(doc.background ?? null);
      setLogo(doc.logo ?? null);
      setMediaAssets(doc.mediaAssets ?? []);
      setPanelMedia(doc.panelMedia ?? {});
      setSetFx(doc.setFx ?? EMPTY_SET_FX);

      const keptSizes = doc.sizes
        .map((size) => size.id)
        .filter((id) => TARGETS[doc.store].some((target) => target.id === id));
      setSizeIds(keptSizes.length > 0 ? keptSizes : defaultSizeIds(doc.store));
      setOverrides({});
      setTaste(doc.taste);
      if (doc.taste) saveTaste(doc.taste);
      setAiContent(null);
      setAiNote(null);
      setPendingExport(null);

      const key = `${doc.tone}|${doc.store === "apple" ? "ios" : "play"}|${doc.seed}|${restoredScreens
        .map((screen) => screen.id)
        .join(",")}`;
      setRestored({ key, spec: doc.content });

      setNotice(
        `Project restored: ${restoredScreens.length} screenshot${restoredScreens.length === 1 ? "" : "s"}, ${doc.template.name}, ${doc.tone}.`,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setProjectBusy(false);
    }
  }

  async function download() {
    if (screens.length === 0 || pendingExport) return;
    const chosen = TARGETS[store].filter((t) => sizeIds.includes(t.id));
    if (chosen.length === 0) {
      setError("Pick at least one export size.");
      return;
    }

    setLookPicked(true);
    setExporting(true);
    setNotice(null);
    setError(null);
    try {
      const effectiveStyle = style ?? DEFAULT_TYPE_STYLE;
      await ensureFonts(effectiveStyle.pairingId);
      const logoDrawable = logo ? await decodeLogo(logo.dataUrl) : null;
      // Decode from the assets themselves: an export started immediately after an
      // upload must not race the preview's decode state.
      const exportMedia = await decodeMediaAssets(mediaAssets);
      const assets = await renderSet({
        template: getTemplate(templateId),
        content: renderContent,
        wordmark: appNameSource === "user" ? appName.trim() || null : null,
        screens: new Map(screens.map((s) => [s.id, s.canvas])),
        targets: chosen,
        palette,
        seed,
        onProgress: (done, total) => setProgress({ done, total }),
        style: effectiveStyle,
        colour: colour ?? DEFAULT_COLOUR_STYLE,
        background,
        logo: logoDrawable,
        panelMedia,
        mediaAssets: exportMedia,
        setFx,
      });

      const project: ProjectFile = {
        version: PROJECT_VERSION,
        appName: appName.trim() || DEFAULT_APP_NAME,
        store,
        template: { id: templateId, name: getTemplate(templateId).name },
        tone,
        seed,
        generatedAt: new Date().toISOString(),
        sizes: chosen.map((t) => ({
          id: t.id,
          label: t.label,
          width: t.width,
          height: t.height,
          section: t.section,
        })),
        content: renderContent,
      };

      // Play needs a 1024x500 banner that no screenshot slot can produce.
      let featureGraphic: FeatureGraphic | undefined;
      if (store === "play") {
        const heroSlot = renderContent.slots.find((s) => s.type === "app");
        const heroId = heroSlot?.screenId;
        const hero = orderedScreens.find((s) => s.id === heroId) ?? orderedScreens[0];
        if (hero) {
          setProgress({ done: assets.length, total: assets.length + 1 });
          featureGraphic = await renderFeatureGraphic({
            appName: project.appName,
            headline: renderContent.slots[0]?.headline ?? project.appName,
            screenshot: hero.canvas,
            palette,
            seed,
          });
        }
      }

      const zip = await buildZip(assets, project, featureGraphic ? { featureGraphic } : {});
      const filename = `shotneo-${store}-${templateId}.zip`;

      // The check runs on metadata that matches the archive, not on assumptions.
      // A dev-only fault can mark one asset transparent so the gate is testable;
      // production builds drop that branch.
      const forced = injectedFault() === "alpha" ? assets[0]?.filename : undefined;
      const checked = forced
        ? assets.map((asset) => (asset.filename === forced ? { ...asset, hasAlpha: true } : asset))
        : assets;

      const featureMeta: FeatureGraphicMeta | undefined = featureGraphic
        ? {
            id: "play/feature-graphic.png",
            width: featureGraphic.width,
            height: featureGraphic.height,
            bytes: featureGraphic.blob.size,
            hasAlpha: await blobHasAlpha(featureGraphic.blob),
          }
        : undefined;

      const validation = validateExport({
        assets: checked,
        store,
        ...(featureMeta ? { featureGraphic: featureMeta } : {}),
      });

      const folders = [
        ...chosen.map((t) => `${store}/${t.width}x${t.height}`),
        ...(featureGraphic ? ["play/feature-graphic.png"] : []),
      ];

      if (needsAcknowledgement(validation)) {
        setPendingExport({
          zip,
          filename,
          validation,
          assetCount: assets.length,
          hasFeature: Boolean(featureGraphic),
          folders,
        });
        return;
      }

      saveBlob(zip, filename);
      setLastExport({
        filename,
        folders,
        count: assets.length,
        hasFeature: Boolean(featureGraphic),
      });
      setNotice(
        `Exported ${assets.length} screenshots${featureGraphic ? " plus the 1024×500 feature graphic" : ""}. Every file is the exact size the ${store === "apple" ? "App Store" : "Play"} Console accepts, and README.txt says where each one goes.`,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setExporting(false);
      setProgress({ done: 0, total: 0 });
    }
  }

  /** Save the archive the user has explicitly acknowledged. */
  function confirmExport() {
    const pending = pendingExport;
    if (!pending) return;
    saveBlob(pending.zip, pending.filename);
    const problems = errorCount(pending.validation);
    setPendingExport(null);
    setLastExport({
      filename: pending.filename,
      folders: pending.folders,
      count: pending.assetCount,
      hasFeature: pending.hasFeature,
    });
    setNotice(
      `Exported anyway: ${pending.assetCount} screenshot${pending.assetCount === 1 ? "" : "s"}${pending.hasFeature ? " plus the feature graphic" : ""}, with ${problems} known problem${problems === 1 ? "" : "s"}. Check them before uploading.`,
    );
  }

  function cancelExport() {
    setPendingExport(null);
    setNotice("Download cancelled. Nothing was saved.");
  }

  // Every panel renders at every requested size; panels can outnumber screenshots.
  const totalAssets =
    renderContent.slots.length * sizeIds.length + (store === "play" && sizeIds.length > 0 ? 1 : 0);

  const copilotTitle =
    screens.length === 0
      ? "Add a screenshot first."
      : copilot === "checking"
        ? "Checking whether AI is available..."
        : copilot === "unavailable"
          ? "AI is unavailable - using templates."
          : analyzing
            ? "Reading your screenshots first..."
            : "Write the headlines from your screen summaries. Text only; images never leave this device.";

  function applyTaste(vector: TasteVector) {
    setTaste(vector);
    const saved = saveTaste(vector);
    const best = bestTemplate(vector, TEMPLATES);
    if (best) setTemplateId(best.id);
    setLookPicked(true);
    setTone(vector.tone);
    setOverrides({});
    clearAuthored();
    setTuning(false);
    setNotice(
      saved
        ? `Saved your look${best ? ` — ${best.name} is now first in the gallery` : ""}.`
        : "Look applied. This browser is blocking storage, so it will not be remembered.",
    );
  }

  const selectedPanel = renderContent.slots.find((s) => s.slot === selectedSlot);
  const selectedMedia = panelMedia[String(selectedSlot)] ?? EMPTY_PANEL_MEDIA;
  const selectedPreview = previews.find((p) => p.slot === selectedSlot);
  const selectedRead =
    selectedPanel?.type === "app" ? byId.get(selectedPanel.screenId ?? "") : undefined;
  const selectedLint = selectedPanel ? lintCopy(selectedPanel.headline, profile) : null;
  const selectedTypeLabel = selectedPanel
    ? `${selectedPanel.type.charAt(0).toUpperCase()}${selectedPanel.type.slice(1)}`
    : "Panel";

  const statusText =
    screens.length === 0
      ? "No screenshots yet. Add a few to start."
      : `${screens.length} screenshot${screens.length === 1 ? "" : "s"} · ` +
        `${renderContent.slots.length} panels × ${sizeIds.length} size${sizeIds.length === 1 ? "" : "s"} = ` +
        `${totalAssets} PNG${totalAssets === 1 ? "" : "s"} · Ready`;

  const downloadLabel = exporting
    ? `Rendering ${progress.done}/${progress.total}…`
    : pendingExport
      ? "Waiting for your OK"
      : screens.length === 0
        ? "Download ZIP"
        : `Download ${totalAssets} PNG${totalAssets === 1 ? "" : "s"}`;

  const downloadNote =
    screens.length === 0
      ? "Add a screenshot first. Nothing leaves this tab."
      : `Right sizes. No transparent pixels. README lists folders.${store === "play" ? " Feature graphic included." : ""}`;

  /** One template thumb for the strip and the expanded gallery. Selection is
   *  never colour alone: check chip + ink outline + bold name together. */
  function renderTemplateThumb(t: (typeof gallery)[number]) {
    const selected = t.id === templateId;
    return (
      <button
        key={t.id}
        type="button"
        className={`${TPL_BTN}${selected ? " selected [&_.tpl-name]:font-[850]" : ""}`}
        aria-pressed={selected}
        aria-label={`${t.name} template${selected ? ", selected" : ""}`}
        title={`${t.name} — ${t.family}`}
        onClick={() => {
          setTemplateId(t.id);
          setLookPicked(true);
        }}
      >
        <img
          className={`${TPL_IMG} ${
            selected
              ? "border-(--sticker-yellow) outline-transparent shadow-[0_5px_0_var(--sticker-yellow-lip)] rotate-[-1.2deg]"
              : "border-line outline-transparent group-hover:border-fg"
          }`}
          src={`/landing/${t.id}.png`}
          width={330}
          height={717}
          alt=""
          loading="lazy"
          decoding="async"
        />
        <span className="tpl-name mt-2 flex flex-wrap items-center gap-1.5 text-[13px] font-semibold">
          {selected && (
            <span
              className="tpl-check inline-grid size-5 shrink-0 place-items-center rounded-md bg-(--sticker-yellow) text-ink shadow-[0_2px_0_var(--sticker-yellow-lip)] rotate-[-5deg]"
              aria-hidden="true"
            >
              <Check size={12} strokeWidth={3.5} />
            </span>
          )}
          {t.name}
          {t.id === defaultTemplateId && (
            <span className="tpl-rec rounded-full bg-(--sticker-yellow) px-1.75 py-px text-[10.5px] font-extrabold text-ink shadow-[0_2px_0_var(--sticker-yellow-lip)]">
              Recommended
            </span>
          )}
        </span>
      </button>
    );
  }

  return (
    <>
    <div className="studio-body render-grid m-0 grid min-h-0 grid-cols-[minmax(0,1120px)] grid-rows-[auto_minmax(0,1fr)] content-stretch justify-center gap-3.5 px-5 pt-4 pb-2 max-[900px]:flex max-[900px]:flex-col max-[900px]:items-stretch max-[900px]:gap-3 max-[900px]:overflow-y-auto max-[900px]:px-3 max-[900px]:pt-3 max-[900px]:pb-1">
      <section
        className="studio-stage col-start-1 row-start-2 min-h-0 min-w-0 overflow-y-auto pr-1 pb-6 focus-visible:[outline:3px_solid_var(--focus)] focus-visible:outline-offset-2 max-[900px]:-order-1 max-[900px]:overflow-visible"
        data-mode={tileMode}
        id="studio-stage"
        tabIndex={-1}
      >
        <ol className="stepper m-0 flex list-none flex-wrap items-center gap-x-5.5 gap-y-2.5 p-0 max-sm:gap-x-2.5 max-sm:gap-y-2" aria-label="Progress">
          <li
            className={`m-0 flex items-center gap-2 text-sm max-sm:gap-1.5 max-sm:whitespace-nowrap ${
              screens.length > 0 ? "done font-[650] text-fg" : "current font-[750] text-fg"
            }`}
            {...(screens.length === 0 ? { "aria-current": "step" as const } : {})}
          >
            <span
              className="step-n sticker-step size-7 shrink-0 text-xs"
              aria-hidden="true"
            >
              {screens.length > 0 ? <Check size={13} strokeWidth={3} /> : "1"}
            </span>
            Add screenshots
            {screens.length > 0 && <span className="sr-only"> (completed)</span>}
          </li>
          <li
            className={`m-0 flex items-center gap-2 text-sm max-sm:gap-1.5 max-sm:whitespace-nowrap ${
              lookPicked || exporting || lastExport
                ? "done font-[650] text-fg"
                : screens.length > 0
                  ? "current font-[750] text-fg"
                  : "text-muted"
            }`}
            {...(screens.length > 0 && !lookPicked && !exporting && !lastExport
              ? { "aria-current": "step" as const }
              : {})}
          >
            <span
              className="step-n sticker-step size-7 shrink-0 text-xs"
              aria-hidden="true"
            >
              {lookPicked || exporting || lastExport ? <Check size={13} strokeWidth={3} /> : "2"}
            </span>
            Pick a look
            {(lookPicked || exporting || lastExport) && <span className="sr-only"> (completed)</span>}
          </li>
          <li
            className={`m-0 flex items-center gap-2 text-sm max-sm:gap-1.5 max-sm:whitespace-nowrap ${
              lastExport
                ? "done font-[650] text-fg"
                : lookPicked || exporting
                  ? "current font-[750] text-fg"
                  : "text-muted"
            }`}
            {...(lookPicked && !lastExport ? { "aria-current": "step" as const } : {})}
          >
            <span
              className="step-n sticker-step size-7 shrink-0 text-xs"
              aria-hidden="true"
            >
              {lastExport ? <Check size={13} strokeWidth={3} /> : "3"}
            </span>
            Download
            {lastExport && <span className="sr-only"> (completed)</span>}
          </li>
        </ol>
        <p className="status-line m-0 mt-2.5 text-[13.5px] text-muted" role="status" aria-live="polite">
          {statusText}
        </p>

        {error && (
          <p className="error text-bad" role="alert">
            {error}
          </p>
        )}
        {notice && (
          <p className="notice my-1 rounded-lg border border-[color-mix(in_srgb,var(--ok)_35%,transparent)] bg-[color-mix(in_srgb,var(--ok)_12%,transparent)] px-3 py-2.5 text-[13px] text-fg">
            {notice}
          </p>
        )}
        {aiNote && <p className={MUTED_SMALL}>{aiNote}</p>}
        {/* Always-mounted polite region: notices, success and undo offers are
            announced here. The Undo button itself lives outside it. */}
        <p className="sr-only" role="status" aria-live="polite">
          {notice ?? ""}
          {lastExport ? ` ZIP downloaded. ${lastExport.filename}` : ""}
          {undo ? ` ${undo.label}. Undo is available.` : ""}
        </p>
        {pendingExport && (
          <ValidationPanel
            validation={pendingExport.validation}
            fileName={pendingExport.filename}
            onExportAnyway={confirmExport}
            onBack={cancelExport}
          />
        )}

        <div className="builder-groups mb-4 flex min-w-0 flex-col gap-4.5">
          <fieldset className={PILL_FIELDSET}>
            <legend>Store</legend>
            <div className={SEG_PILLS}>
              <label className="seg-pill group relative inline-flex">
                <input
                  className="peer sr-only"
                  type="radio"
                  name="builder-store"
                  checked={store === "apple"}
                  onChange={() => changeStore("apple")}
                />
                <span
                  className={`${SEG_PILL_BODY} ${store === "apple" ? "selected" : ""}`}
                >
                  <span
                    className={`${PILL_CHECK} ${store === "apple" ? "opacity-100" : "opacity-0"}`}
                    aria-hidden="true"
                  >
                    <Check size={14} strokeWidth={3} />
                  </span>
                  App Store
                </span>
              </label>
              <label className="seg-pill group relative inline-flex">
                <input
                  className="peer sr-only"
                  type="radio"
                  name="builder-store"
                  checked={store === "play"}
                  onChange={() => changeStore("play")}
                />
                <span
                  className={`${SEG_PILL_BODY} ${store === "play" ? "selected" : ""}`}
                >
                  <span
                    className={`${PILL_CHECK} ${store === "play" ? "opacity-100" : "opacity-0"}`}
                    aria-hidden="true"
                  >
                    <Check size={14} strokeWidth={3} />
                  </span>
                  Google Play
                </span>
              </label>
            </div>
          </fieldset>

          {screens.length === 0 ? (
            <div
              className={`dropzone-stage relative flex min-h-85 flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-[40px_28px] text-center transition-[border-color,background-color] duration-150 [--tick:var(--muted)] [&>*]:max-w-[480px] max-[900px]:px-4.5 max-[900px]:pt-9 max-[900px]:pb-7.5 ${
                dragOver
                  ? "over border-accent-text bg-[color-mix(in_srgb,var(--accent-text)_9%,var(--bench))] [--tick:var(--accent-text)]"
                  : "border-muted bg-bench"
              }`}
              onDragEnter={onStageDragEnter}
              onDragOver={onStageDragOver}
              onDragLeave={onStageDragLeave}
              onDrop={onStageDrop}
            >
              <span className="crop-corner tl absolute -top-2.5 -left-2.5 z-3 size-3.5 border-t-2 border-l-2 border-(--tick)" aria-hidden="true" />
              <span className="crop-corner tr absolute -top-2.5 -right-2.5 z-3 size-3.5 border-t-2 border-r-2 border-(--tick)" aria-hidden="true" />
              <span className="crop-corner bl absolute -bottom-2.5 -left-2.5 z-3 size-3.5 border-b-2 border-l-2 border-(--tick)" aria-hidden="true" />
              <span className="crop-corner br absolute -right-2.5 -bottom-2.5 z-3 size-3.5 border-r-2 border-b-2 border-(--tick)" aria-hidden="true" />
              <StickerTile tone="teal" size={46} tilt={-6} className="mb-1" aria-hidden="true">
                <StickerGlyph name="poster" />
              </StickerTile>
              <h2 className="m-0 mb-2.5 text-[26px] font-extrabold tracking-[-0.015em] text-balance">Drop your screenshots here</h2>
              <p className="muted m-0 mx-auto max-w-[46ch] text-muted">
                We'll put each one in a template at the size Apple or Google asks for, and
                give you one ZIP file.
              </p>
              <div className="drop-actions mt-5.5 flex flex-col items-center gap-1">
                <label className={PRIMARY_FILE}>
                  <Upload size={18} aria-hidden="true" />
                  Add screenshots
                  <input
                    className="sr-only"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    multiple
                    onChange={(e) => void addFiles(e.target.files)}
                  />
                </label>
                <button
                  type="button"
                  className={`sample-link ${SAMPLE_LINK}`}
                  data-tone="yellow"
                  onClick={useSample}
                >
                  See it with sample screenshots
                </button>
              </div>
              <p className="drop-privacy mx-auto mt-4.5 mb-0 max-w-[44ch] text-sm text-fg">
                Nothing is uploaded and you don't need an account.
              </p>
              <p className="drop-hint m-0 mt-1.5 font-mono text-[12.5px] text-muted">PNG, JPG or WebP · up to 8 screens · phone screenshots only</p>
              {dropError && (
                <p className="error drop-error mx-auto mt-4 max-w-[52ch] text-left text-bad" role="alert">
                  {dropError}
                </p>
              )}
            </div>
          ) : (
            <>
            <div className="stage-toolbar mb-3 flex items-start justify-between gap-4 max-sm:flex-wrap">
              <div className="stage-heading min-w-0 max-sm:flex-[1_1_100%]">
                <p className="stage-kicker m-0">
                  <span className="mono-chip">Slot {selectedSlot}</span>
                  <span className="muted small text-[13px] text-muted">{selectedTypeLabel}</span>
                </p>
                <h2 className="stage-title m-0 mt-0.5 text-[21px] leading-[1.2] tracking-[-0.02em] animate-[builder-switch-in_180ms_ease-out_both]" key={`${profile}|${selectedSlot}`}>
                  {selectedPanel?.headline ?? "Your screenshots, made store-ready"}
                </h2>
              </div>
              <div className={ROW}>
                <label className={FILE_CONTROL}>
                  <Upload size={16} aria-hidden="true" />
                  Add screenshots
                  <input
                    className="sr-only"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    multiple
                    onChange={(e) => void addFiles(e.target.files)}
                  />
                </label>
                <button
                  type="button"
                  className="stage-mode sticker-choice shrink-0 px-3.5 py-2 text-[13px] font-semibold"
                  data-tone="yellow"
                  aria-pressed={tileMode === "strip"}
                  title={
                    tileMode === "grid"
                      ? "Show a compact filmstrip of every panel"
                      : "Show every preview as a card"
                  }
                  onClick={() => setTileMode((mode) => (mode === "grid" ? "strip" : "grid"))}
                >
                  {tileMode === "grid" ? "Strip view" : "Grid view"}
                </button>
              </div>
            </div>

            <div className="stage-inspector-row mb-3.5 flex w-full min-w-0 flex-wrap items-end gap-x-6 gap-y-2 [&_p]:m-0">
              <div className="stage-descriptor min-w-0 flex-[1_1_240px]">
                <p className="text-sm">
                  {selectedRead?.descriptors.summary ??
                    (selectedPanel
                      ? selectedPanel.type === "app"
                        ? "App panel. Preview from your screenshot."
                        : "Text-only panel, no screenshot."
                      : "Add screenshots to build a set.")}
                </p>
                {selectedRead?.reasons[0] && (
                  <p className="muted small text-[13px] text-muted">{selectedRead.reasons[0]}</p>
                )}
              </div>
              {selectedPanel && (
                <label className={`${FIELD} min-w-0 flex-[1_1_280px] max-w-130`}>
                  <span className={FIELD_LABEL_ROW}>Headline for slot {selectedSlot}</span>
                  <input
                    className={selectedLint?.ok ? "" : "invalid"}
                    value={selectedPanel.headline}
                    maxLength={60}
                    aria-label={`Headline for slot ${selectedSlot}`}
                    onChange={(e) => setHeadlineEdit(selectedSlot, e.target.value)}
                  />
                </label>
              )}
              {selectedLint?.violations[0] && (
                <p
                  className={
                    selectedLint.violations[0].severity === "error"
                      ? "error small text-[13px] text-bad"
                      : "muted small text-[13px] text-muted"
                  }
                >
                  {selectedLint.violations[0].message}
                </p>
              )}
            </div>

            <div
              className={`stage-main relative flex w-full min-w-0 flex-col items-center rounded-xl border p-5 max-sm:gap-3 max-sm:p-3 ${
                dragOver
                  ? "over border-edge bg-bench outline-3 -outline-offset-8 outline-dashed outline-accent-text"
                  : "border-edge bg-bench"
              }${previewSeen ? " reveal animate-[first-preview_200ms_ease-out_both]" : ""}`}
              onDragEnter={onStageDragEnter}
              onDragOver={onStageDragOver}
              onDragLeave={onStageDragLeave}
              onDrop={onStageDrop}
            >
              {selectedPreview ? (
                <img
                  key={`${templateId}|${profile}|${selectedSlot}`}
                  className="stage-preview stage-switch block h-auto aspect-420/910 w-[min(320px,100%)] max-w-full rounded-[10px] border border-line bg-black object-contain shadow-[0_20px_56px_rgba(0,0,0,0.34)] animate-[builder-switch-in_180ms_ease-out_both] max-sm:w-[min(100%,180px)]"
                  src={selectedPreview.url}
                  width={selectedPreview.width}
                  height={selectedPreview.height}
                  alt={`Selected preview, slot ${selectedSlot}: ${selectedPanel?.headline ?? ""}`}
                />
              ) : (
                <div className="stage-preview stage-placeholder muted small grid h-auto aspect-420/910 w-[min(320px,100%)] max-w-full place-items-center rounded-[10px] border border-dashed border-line bg-transparent text-[13px] text-muted max-sm:w-[min(100%,180px)]">
                  Preparing preview…
                </div>
              )}
            </div>
            </>
          )}

          <fieldset className={PILL_FIELDSET}>
            <legend>Pick a look</legend>
            {allTemplates ? (
              <div className="tpl-grid grid grid-cols-[repeat(auto-fill,minmax(124px,1fr))] gap-x-3.5 gap-y-4 px-0.5 pt-1 pb-2.5 [&_.tpl]:w-auto">
                {gallery.map(renderTemplateThumb)}
              </div>
            ) : (
              <div className="tpl-strip flex gap-3.5 overflow-x-auto px-0.5 pt-1.5 pb-2.5 scroll-px-1.5">
                {stripTemplates.map(renderTemplateThumb)}
              </div>
            )}
            <button
              type="button"
              className={`sample-link tpl-toggle mt-2 ${SAMPLE_LINK} [&_svg]:transition-transform [&_svg]:duration-150 ${
                allTemplates ? "open [&_svg]:rotate-180" : ""
              }`}
              data-tone="paper"
              aria-expanded={allTemplates}
              onClick={() => setAllTemplates((v) => !v)}
            >
              {allTemplates ? "Show recommended only" : "See all templates"}
              <ChevronDown size={16} aria-hidden="true" />
            </button>
          </fieldset>

          <fieldset className={PILL_FIELDSET}>
            <legend>Sizes</legend>
            <div className={SEG_PILLS}>
              {TARGETS[store].map((target) => {
                const chosen = sizeIds.includes(target.id);
                return (
                  <label key={target.id} className="seg-pill group relative inline-flex">
                    <input
                      className="peer sr-only"
                      type="checkbox"
                      checked={chosen}
                      onChange={() => toggleSize(target.id)}
                    />
                    <span
                      className={`${SEG_PILL_BODY} ${chosen ? "selected" : ""}`}
                    >
                      <span
                        className={`${PILL_CHECK} ${chosen ? "opacity-100" : "opacity-0"}`}
                        aria-hidden="true"
                      >
                        <Check size={14} strokeWidth={3} />
                      </span>
                      {target.short}
                      <span className={PILL_PX}>
                        {target.width}×{target.height}
                      </span>
                      <span className={PILL_SLOT}>{target.slot}</span>
                    </span>
                  </label>
                );
              })}
            </div>
            {store === "play" && (
              <p className={`${MUTED_SMALL} mt-2`}>
                Includes the 1024×500 feature graphic.
              </p>
            )}
            {screens.length > 0 && sizeIds.length === 0 && (
              <p className="error small mt-2 text-[13px] text-bad">
                Pick at least one size to download.
              </p>
            )}
          </fieldset>
        </div>

        <div className="download-bar flex items-center justify-between gap-4 px-0 pt-4 pb-1.5 max-[900px]:sticky max-[900px]:bottom-0 max-[900px]:z-5 max-[900px]:-mx-3 max-[900px]:grid max-[900px]:grid-cols-[1fr_auto] max-[900px]:border-t max-[900px]:border-line max-[900px]:bg-page max-[900px]:px-3 max-[900px]:pt-3 max-[900px]:pb-[calc(12px+env(safe-area-inset-bottom,0px))]">
          <p className="download-note m-0 line-clamp-2 max-w-[52ch] text-[13px] leading-[1.35] text-muted">{downloadNote}</p>
          <button
            type="button"
            className={`sticker-btn sticker-btn-lg shrink-0 disabled:cursor-not-allowed [&.busy_svg]:[animation:builder-busy-bob_900ms_ease-in-out_infinite_alternate] max-[900px]:min-h-11 max-[900px]:px-4 max-[900px]:py-2.5 ${
              exporting ? "busy" : ""
            }`}
            data-tone="orange"
            onClick={() => void download()}
            disabled={screens.length === 0 || exporting || pendingExport !== null}
          >
            <Download size={18} aria-hidden="true" />
            {downloadLabel}
          </button>
        </div>

        {lastExport && (
          <div className="success-panel mt-3.5 rounded-xl border-2 border-fg bg-panel px-5.5 py-5 animate-[success-in_240ms_ease-out_both]">
            <h3 className="m-0 mb-1 flex items-center gap-2.5 text-xl font-extrabold">
              <StickerTile
                tone="green"
                size={32}
                tilt={-5}
                className="animate-[builder-success-pop_260ms_ease-out_both]"
                aria-hidden="true"
              >
                <CircleCheck size={18} strokeWidth={2.7} aria-hidden="true" />
              </StickerTile>
              ZIP downloaded
            </h3>
            <p className="zip-name font-mono text-sm font-semibold wrap-anywhere">{lastExport.filename}</p>
            <ul className="my-3 list-none pl-1">
              <li className="check-line m-[5px_0] flex items-center gap-2 text-sm [&_svg]:flex-none [&_svg]:text-accent-text">
                <Check size={14} strokeWidth={3} aria-hidden="true" />
                No alpha channel
              </li>
              <li className="check-line m-[5px_0] flex items-center gap-2 text-sm [&_svg]:flex-none [&_svg]:text-accent-text">
                <Check size={14} strokeWidth={3} aria-hidden="true" />
                Exact pixels
              </li>
              <li className="check-line m-[5px_0] flex items-center gap-2 text-sm [&_svg]:flex-none [&_svg]:text-accent-text">
                <Check size={14} strokeWidth={3} aria-hidden="true" />
                README maps every folder
              </li>
            </ul>
            <p className="folder-list font-mono text-[12.5px] text-muted">{lastExport.folders.join(" · ")}</p>
            <p className={MUTED_SMALL}>
              Upload each folder to the matching slot in{" "}
              {store === "apple" ? "App Store Connect" : "Play Console"}.
            </p>
            <div className={`${ROW} mt-3.5`}>
              <button
                type="button"
                className="sticker-btn sticker-btn-sm disabled:cursor-not-allowed"
                data-tone="orange"
                onClick={() => void download()}
                disabled={exporting || pendingExport !== null}
              >
                <Download size={16} aria-hidden="true" />
                Download again
              </button>
              <button
                type="button"
                className="sticker-btn sticker-btn-sm"
                data-tone="paper"
                onClick={resetSet}
              >
                New set
              </button>
            </div>
          </div>
        )}

        {screens.length > 0 && (
          <>
            {setLint.violations.length > 0 && (
              <div className="panel bad rounded-[10px] border border-[color-mix(in_srgb,var(--bad)_50%,var(--line))] p-4">
                <strong>Copy needs attention</strong>
                <ul>
                  {setLint.violations.map((v, i) => (
                    <li
                      key={i}
                      className={v.severity === "error" ? "error text-bad" : "warning text-warn"}
                    >
                      {v.message}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="tiles" data-mode={tileMode} role="group" aria-label="Panel previews">
              {previews.map((preview) => {
                const slot = renderContent.slots.find((s) => s.slot === preview.slot);
                const headline = slot?.headline ?? "";
                const lint = lintCopy(headline, profile);
                const selected = selectedSlot === preview.slot;
                return (
                  <div key={preview.slot} className={`tile${selected ? " selected" : ""}`}>
                    <div className="tile-head flex min-h-[1.5em] items-center gap-1.5">
                      <span className="mono-chip">{String(preview.slot).padStart(2, "0")}</span>
                      {slot?.type === "app" && slot.screenId && (
                        <button
                          type="button"
                          className="tile-remove"
                          aria-label={`Remove screenshot for panel ${preview.slot}`}
                          onClick={() => {
                            if (slot.type === "app" && slot.screenId) {
                              removeScreen(slot.screenId);
                            }
                          }}
                          title="Remove this screenshot"
                        >
                          <X size={16} aria-hidden="true" />
                          Remove
                        </button>
                      )}
                    </div>
                    <button
                      type="button"
                      className="tile-main"
                      aria-pressed={selected}
                      aria-label={`Panel ${preview.slot}: ${headline}`}
                      onClick={() => setSelectedSlot(preview.slot)}
                    >
                      <img
                        src={preview.url}
                        key={`${templateId}|${profile}|${preview.slot}`}
                        className="tile-img block h-auto aspect-420/910 w-full rounded-[10px] border border-line bg-black object-cover shadow-[0_12px_30px_rgba(0,0,0,0.25)] animate-[builder-switch-in_180ms_ease-out_both]"
                        width={preview.width}
                        height={preview.height}
                        alt={`Slot ${preview.slot}: ${headline}`}
                      />
                      <span className="tile-caption flex min-h-[3em] flex-col gap-0.5 [&_p]:m-0 [&_p]:min-h-[1.5em] [&_p]:[overflow-wrap:break-word]">
                        <span className="tile-headline-text">{headline}</span>
                        {slot?.subhead && <span className="muted small text-[13px] text-muted">{slot.subhead}</span>}
                        {lint.violations[0] && (
                          <span
                            className={
                              lint.violations[0].severity === "error"
                                ? "error small text-[13px] text-bad"
                                : "muted small text-[13px] text-muted"
                            }
                          >
                            {lint.violations[0].message}
                          </span>
                        )}
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>

            {rendering && <p className={MUTED_SMALL}>Rendering previews…</p>}
            {analyzing && <p className={MUTED_SMALL}>Reading your screenshots…</p>}

            {analysis.length > 0 && skipped.length > 0 && (
              <div className="panel rounded-[10px] border border-edge p-4">
                <strong>{skipped.length === 1 ? "One screenshot was left out" : `${skipped.length} screenshots were left out`}</strong>
                <ul className="skipped mt-2 mb-0 list-disc pl-4.5">
                  {skipped.map((a) => (
                    <li key={a.id} className={MUTED_SMALL}>
                      <span>{screens.find((s) => s.id === a.id)?.name ?? "Screenshot"}:</span>{" "}
                      {a.reasons[0] ?? "not used"}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <AdSlot enabled={adsEnabled()} />
          </>
        )}
      </section>

      <section
        className="panel controls col-start-1 row-start-1 m-0 flex min-h-0 flex-col gap-3.5 overflow-y-auto rounded-[10px] border border-edge px-0.5 pt-0.5 pr-1.5 pb-0.5 scrollbar-gutter-stable max-[900px]:max-h-none max-[900px]:overflow-y-auto max-[900px]:p-0"
        aria-label="More settings"
      >
        <details
          className="more-options group rounded-xl border border-edge bg-panel"
          open={optionsOpen}
          onToggle={(event) => setOptionsOpen(event.currentTarget.open)}
        >
          <summary className="relative flex min-h-13 cursor-pointer list-none flex-row items-center gap-3 px-4 py-3.5 pr-10 text-base font-[750] [&::-webkit-details-marker]:hidden">
            <h2 className="sr-only">More settings</h2>
            <StickerTile tone="yellow" size={26} tilt={-5} aria-hidden="true">
              <StickerGlyph name="spark" />
            </StickerTile>
            <span className="whitespace-nowrap" aria-hidden="true">More settings</span>
            <span className="muted small ml-auto min-w-0 overflow-hidden text-[12.5px] font-normal text-ellipsis whitespace-nowrap text-muted max-[1200px]:hidden">Brand, style, panels and export details</span>
            <ChevronDown className="disclosure-chevron shrink-0 transition-transform duration-150 group-open:rotate-180" size={16} aria-hidden="true" />
          </summary>
          <div className="rail-disclosure-body more-options-body flex flex-col gap-3.5 px-3 pb-3">
        <details
          className={SECTION_CLASS}
          open={sections.set}
          onToggle={(event) => toggleSection("set", event.currentTarget.open)}
        >
          <summary className={SECTION_SUMMARY}>
            <h3 className="sr-only">Set</h3>
            <StickerTile tone="violet" size={22} tilt={-5} aria-hidden="true">
              <StickerGlyph name="dots" />
            </StickerTile>
            <span aria-hidden="true">Set</span>
            <span className={SECTION_HINT}>Copy and brand</span>
            <ChevronDown className={CHEVRON} size={16} aria-hidden="true" />
          </summary>
          <div className={SECTION_BODY}>
            <label className={FIELD}>
              <span className={FIELD_LABEL_ROW}>App name</span>
              <input
                value={appName}
                maxLength={40}
                placeholder={DEFAULT_APP_NAME}
                onChange={(e) => {
                  setAppName(e.target.value);
                  setAppNameSource("user");
                }}
                title="Used in manifest.json and README.txt. Sent to AI only if you type it."
              />
              <span className="muted small text-[13px] text-muted">
                Local only. The AI sees this only when you type it here, and never an image.
              </span>
            </label>

            <LogoUpload value={logo} onChange={setLogo} />

            <label className={FIELD}>
              <span className={FIELD_LABEL_ROW}>Copy tone</span>
              <select
                value={tone}
                onChange={(e) => {
                  setTone(e.target.value as Tone);
                  setOverrides({});
                  clearAuthored();
                }}
              >
                {TONES.map((t) => (
                  <option key={t} value={t}>
                    {t.charAt(0).toUpperCase() + t.slice(1)}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              className="sticker-btn sticker-btn-sm self-start"
              data-tone="teal"
              onClick={() => setTuning(true)}
              disabled={screens.length === 0}
              title={
                screens.length === 0
                  ? "Add a screenshot first: the cards use your own screen."
                  : "Four rounds of three looks, rendered with your screenshot"
              }
            >
              <StickerGlyph name="spark" className="h-3.5 w-3.5" />
              Tune the look
            </button>

            <button
              type="button"
              className="sticker-btn sticker-btn-sm self-start"
              data-tone="paper"
              onClick={shuffleCopy}
              disabled={screens.length === 0}
            >
              Shuffle headlines
            </button>

            {import.meta.env.DEV && (
              <button
                type="button"
                className="sticker-btn sticker-btn-sm self-start"
                data-tone="violet"
                onClick={() => void writeWithAi()}
                disabled={screens.length === 0 || copilot !== "ready" || aiBusy || analyzing}
                title={copilotTitle}
              >
                {aiBusy ? "Writing headlines..." : aiContent ? "Rewrite with AI" : "Write with AI"}
              </button>
            )}
          </div>
        </details>

        <details
          className={SECTION_CLASS}
          open={sections.style}
          onToggle={(event) => toggleSection("style", event.currentTarget.open)}
        >
          <summary className={SECTION_SUMMARY}>
            <h3 className="sr-only">Style</h3>
            <StickerTile tone="teal" size={22} tilt={-5} aria-hidden="true">
              <StickerGlyph name="poster" />
            </StickerTile>
            <span aria-hidden="true">Style</span>
            <span className={SECTION_HINT}>Media, type and colour</span>
            <ChevronDown className={CHEVRON} size={16} aria-hidden="true" />
          </summary>
          <div className={SECTION_BODY}>
            {selectedPanel && (
              <MediaPanel
                slot={selectedSlot}
                assets={mediaAssets}
                value={selectedMedia}
                setFx={setFx}
                onChangeSetFx={setSetFx}
                onChange={(next) => setSlotMedia(selectedSlot, next)}
                onAddAsset={addMediaAsset}
                onRemoveAsset={removeMediaAsset}
                onApplyAsset={applyAssetToSlot}
              />
            )}
            <TypePanel style={style} onChange={setStyle} />
            <ColourPanel colour={colour} onChange={setColour} />
            <Suspense fallback={<p className={MUTED_SMALL}>Loading backgrounds…</p>}>
              <BackgroundPicker selection={background} onChange={setBackground} />
            </Suspense>
          </div>
        </details>

        <details
          className={SECTION_CLASS}
          open={sections.panels}
          onToggle={(event) => toggleSection("panels", event.currentTarget.open)}
        >
          <summary className={SECTION_SUMMARY}>
            <h3 className="sr-only">Panels</h3>
            <StickerTile tone="yellow" size={22} tilt={-5} aria-hidden="true">
              <StickerGlyph name="spark" />
            </StickerTile>
            <span aria-hidden="true">Panels</span>
            <span className={SECTION_HINT}>Order and copy</span>
            <ChevronDown className={CHEVRON} size={16} aria-hidden="true" />
          </summary>
          <div className={SECTION_BODY}>
            <fieldset className={FIELD_FIELDSET}>
              <legend>Panel editor</legend>
              <p className={MUTED_SMALL}>
                Panels can outnumber screenshots. Only app and compare panels use a
                screenshot; every other panel draws on the theme background.
              </p>
              {renderContent.slots.map((panel) => (
                <div
                  key={panel.slot}
                  className="panel-row mt-2 grid grid-cols-[auto_110px_1fr_auto_auto_auto] items-center gap-1 rounded-[10px] border border-line p-2 max-[560px]:grid-cols-[auto_minmax(0,92px)_minmax(0,1fr)_auto_auto_auto] max-[560px]:gap-0.75 max-[560px]:p-1.5"
                >
                  <span
                    className="badge row-start-1 inline-flex items-center whitespace-nowrap rounded-[5px] border border-line px-1 py-px text-[11px] font-bold uppercase tracking-[0.06em] text-muted"
                    aria-label={`Panel ${panel.slot}`}
                  >
                    P{panel.slot}
                  </span>
                  <select
                    className="row-start-1 min-w-0 max-[900px]:text-base"
                    aria-label={`Type of panel ${panel.slot}`}
                    value={panel.type}
                    onChange={(e) =>
                      changePanelType(panel.slot, e.target.value as PanelType)
                    }
                  >
                    {["app", "statement", "feature", "stat", "proof", "compare", "cta"].map(
                      (t) => (
                        <option key={t} value={t}>
                          {PANEL_BADGES[t as PanelType]}
                        </option>
                      ),
                    )}
                  </select>
                  <input
                    className="panel-headline col-span-full row-start-2 min-w-0 max-[900px]:text-base"
                    aria-label={`Headline for panel ${panel.slot}`}
                    value={panel.headline}
                    onChange={(e) => setHeadlineEdit(panel.slot, e.target.value)}
                    placeholder="Headline"
                  />
                  <button
                    type="button"
                    className="panel-move panel-up sticker-icon-btn col-start-4 row-start-1 min-h-11 min-w-11 p-2 max-[560px]:min-w-5 max-[560px]:px-1 max-[560px]:py-0.5"
                    aria-label={`Move panel ${panel.slot} up`}
                    title={`Move panel ${panel.slot} up`}
                    onClick={() => movePanel(panel.slot, -1)}
                    disabled={panel.slot === 1}
                  >
                    <ChevronUp size={16} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="panel-move panel-down sticker-icon-btn col-start-5 row-start-1 min-h-11 min-w-11 p-2 max-[560px]:min-w-5 max-[560px]:px-1 max-[560px]:py-0.5"
                    aria-label={`Move panel ${panel.slot} down`}
                    title={`Move panel ${panel.slot} down`}
                    onClick={() => movePanel(panel.slot, 1)}
                    disabled={panel.slot === renderContent.slots.length}
                  >
                    <ChevronDown size={16} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="panel-remove sticker-icon-btn col-start-6 row-start-1 min-h-11 min-w-11 p-2 max-[560px]:min-w-5 max-[560px]:px-1 max-[560px]:py-0.5"
                    aria-label={`Remove panel ${panel.slot}`}
                    title={`Remove panel ${panel.slot}`}
                    onClick={() => removePanel(panel.slot)}
                    disabled={renderContent.slots.length <= 3}
                  >
                    <X size={16} aria-hidden="true" />
                  </button>
                  {(panel.type === "stat" ||
                    panel.type === "proof" ||
                    panel.type === "cta" ||
                    panel.type === "compare") && (
                    <div className="panel-fields col-span-full row-start-3 flex flex-wrap gap-2 [&_input]:min-w-0 [&_input]:flex-[1_1_120px] [&_input]:max-[900px]:text-base">
                      {panel.type === "stat" && (
                        <>
                          <input
                            aria-label={`Stat value for panel ${panel.slot}`}
                            value={panelEdits[panel.slot]?.value ?? panel.value}
                            onChange={(e) => setFieldEdit(panel.slot, "value", e.target.value)}
                            placeholder="Value"
                          />
                          <input
                            aria-label={`Stat label for panel ${panel.slot}`}
                            value={panelEdits[panel.slot]?.label ?? panel.label}
                            onChange={(e) => setFieldEdit(panel.slot, "label", e.target.value)}
                            placeholder="Label"
                          />
                        </>
                      )}
                      {panel.type === "proof" && (
                        <>
                          <input
                            aria-label={`Quote for panel ${panel.slot}`}
                            value={panelEdits[panel.slot]?.quote ?? panel.quote ?? ""}
                            onChange={(e) => setFieldEdit(panel.slot, "quote", e.target.value)}
                            placeholder="Quote"
                          />
                          <input
                            aria-label={`Source for panel ${panel.slot}`}
                            value={panelEdits[panel.slot]?.source ?? panel.source ?? ""}
                            onChange={(e) => setFieldEdit(panel.slot, "source", e.target.value)}
                            placeholder="Source"
                          />
                        </>
                      )}
                      {panel.type === "cta" && (
                        <>
                          <input
                            aria-label={`CTA line for panel ${panel.slot}`}
                            value={panelEdits[panel.slot]?.line ?? panel.line}
                            onChange={(e) => setFieldEdit(panel.slot, "line", e.target.value)}
                            placeholder="Line"
                          />
                          <input
                            aria-label={`CTA subline for panel ${panel.slot}`}
                            value={panelEdits[panel.slot]?.sub ?? panel.sub ?? ""}
                            onChange={(e) => setFieldEdit(panel.slot, "sub", e.target.value)}
                            placeholder="Sub"
                          />
                        </>
                      )}
                      {panel.type === "compare" && (
                        <>
                          <input
                            aria-label={`Before label for panel ${panel.slot}`}
                            value={
                              panelEdits[panel.slot]?.beforeLabel ?? panel.beforeLabel
                            }
                            onChange={(e) =>
                              setFieldEdit(panel.slot, "beforeLabel", e.target.value)
                            }
                            placeholder="Before label"
                          />
                          <input
                            aria-label={`After label for panel ${panel.slot}`}
                            value={panelEdits[panel.slot]?.afterLabel ?? panel.afterLabel}
                            onChange={(e) =>
                              setFieldEdit(panel.slot, "afterLabel", e.target.value)
                            }
                            placeholder="After label"
                          />
                        </>
                      )}
                    </div>
                  )}
                </div>
              ))}
              <div className={ROW}>
                <button
                  type="button"
                  className="sticker-btn sticker-btn-sm"
                  data-tone="paper"
                  onClick={addPanel}
                  disabled={renderContent.slots.length >= 10}
                >
                  Add panel
                </button>
              </div>
            </fieldset>
            {selectedPanel?.type === "feature" && (
              <IconPicker
                value={selectedPanel.icon ?? null}
                onChange={(name) => setFieldEdit(selectedSlot, "icon", name ?? "")}
              />
            )}
          </div>
        </details>

        <details
          className={SECTION_CLASS}
          open={sections.export}
          onToggle={(event) => toggleSection("export", event.currentTarget.open)}
        >
          <summary className={SECTION_SUMMARY}>
            <h3 className="sr-only">Export</h3>
            <StickerTile tone="green" size={22} tilt={-5} aria-hidden="true">
              <StickerGlyph name="arrow" />
            </StickerTile>
            <span aria-hidden="true">Export</span>
            <span className={SECTION_HINT}>Sizes and totals</span>
            <ChevronDown className={CHEVRON} size={16} aria-hidden="true" />
          </summary>
          <div className={SECTION_BODY}>
            <p className={MUTED_SMALL}>
              {screens.length === 0
                ? "Add screenshots to see the asset count."
                : `${renderContent.slots.length} panels × ${sizeIds.length} size${sizeIds.length === 1 ? "" : "s"} = ${totalAssets} PNG${totalAssets === 1 ? "" : "s"}.`}
            </p>
          </div>
        </details>
          </div>
        </details>
      </section>

    </div>

      {undo && (
        <div className="undo-toast fixed bottom-5.5 left-1/2 z-50 flex max-w-[calc(100vw-32px)] -translate-x-1/2 items-center gap-3.5 rounded-full bg-fg py-2 pr-2.5 pl-4.5 text-sm text-page shadow-[0_16px_44px_rgba(0,0,0,0.35)] max-[900px]:bottom-23">
          <span>{undo.label}.</span>
          <button
            type="button"
            className="sticker-btn sticker-btn-sm shrink-0"
            data-tone="yellow"
            onClick={applyUndo}
          >
            Undo
          </button>
        </div>
      )}

      {headerTarget
        ? createPortal(
            <>
              <button
                type="button"
                className={HEADER_ACTION}
                onClick={() => void saveProject()}
                disabled={screens.length === 0 || projectBusy}
                title="Saves the screenshots, headlines, look and taste as one JSON file. Nothing is uploaded."
              >
                <Save size={16} aria-hidden="true" />
                Save project
              </button>
              <label
                className={HEADER_ACTION}
                title="Open a shotneo-project.json saved earlier"
              >
                <FolderOpen size={16} aria-hidden="true" />
                Open project
                <input
                  className="sr-only"
                  type="file"
                  accept=".json,application/json"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.currentTarget.value = "";
                    void openProject(file);
                  }}
                />
              </label>
            </>,
            headerTarget,
          )
        : null}

      {tuning && orderedScreens[0] ? (
        <TasteFlow
          screenshot={orderedScreens[0].canvas}
          headline={renderContent.slots[0]?.headline ?? "Your app, store-ready"}
          palette={palette}
          seed={seed}
          profile={profile}
          initial={taste}
          onApply={applyTaste}
          onClose={() => setTuning(false)}
        />
      ) : null}
    </>
  );
}
