import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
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
import { adsEnabled } from "./ads";

interface Screen {
  id: string;
  name: string;
  canvas: HTMLCanvasElement;
}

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
}

/**
 * Export targets. `section` is the console section name, copied verbatim into the
 * ZIP's README so the folder-to-slot mapping cannot be misread.
 */
type Target = RenderTarget & { section: string };

const TARGETS: Record<Store, Target[]> = {
  apple: [
    {
      id: "iphone-6.9",
      label: 'iPhone 6.9" — 1320×2868',
      width: 1320,
      height: 2868,
      profile: "ios",
      section: 'iPhone 6.9" Display',
    },
    {
      id: "iphone-6.1",
      label: 'iPhone 6.1" — 1179×2556',
      width: 1179,
      height: 2556,
      profile: "ios",
      section: 'iPhone 6.1" Display',
    },
  ],
  play: [
    {
      id: "play-phone",
      label: "Play phone — 1080×1920",
      width: 1080,
      height: 1920,
      profile: "play",
      section: "Phone screenshots",
    },
  ],
};

const DEFAULT_APP_NAME = "Your app";

/** Panel identity shown on every artboard badge, in tile and stage. */
const PANEL_BADGES: Record<PanelType, string> = {
  app: "APP",
  statement: "STATEMENT",
  feature: "FEATURE",
  stat: "STAT",
  proof: "PROOF",
  compare: "COMPARE",
  cta: "CTA",
};

/** Plain-language help for each badge (shown as the badge tooltip). */
const PANEL_BADGE_HELP: Record<PanelType, string> = {
  app: "Your app screen with a headline",
  statement: "Big text slide, no screenshot",
  feature: "One feature, with an icon",
  stat: "A number you type (never invented for you)",
  proof: "A quote or review you type",
  compare: "Before / after screenshots",
  cta: "Closing slide with your call to action",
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

function targetIds(store: Store): string[] {
  return TARGETS[store].map((t) => t.id);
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
  const [sizeIds, setSizeIds] = useState<string[]>(targetIds("apple"));
  const [previews, setPreviews] = useState<Preview[]>([]);
  /** Selected panel in the preview stage; grid mode is the default. */
  const [selectedSlot, setSelectedSlot] = useState(1);
  const [tileMode, setTileMode] = useState<TileMode>(savedTileMode);
  const [sections, setSections] = useState<SectionState>(savedSections);
  /** Below 900px the rail collapses behind an Edit disclosure so the stage stays visible. */
  const [railOpen, setRailOpen] = useState(
    () => typeof window === "undefined" || !window.matchMedia("(max-width: 899px)").matches,
  );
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

  // Default panel structure: six panels when there are enough screens, otherwise
  // one app panel per screen plus a CTA, clamped to a minimum of three panels.
  useEffect(() => {
    const n = orderedScreens.length;
    if (n === 0) {
      setPanelTypes([]);
      return;
    }
    if (n >= 3) {
      setPanelTypes(["statement", "app", "app", "app", "proof", "cta"] as PanelType[]);
    } else {
      setPanelTypes([...Array(Math.max(2, n)).fill("app") as PanelType[], "cta"]);
    }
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

  // A pending archive is only valid for the inputs that produced it.
  useEffect(() => {
    setPendingExport(null);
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
  }, [orderedScreens, renderContent, templateId, store, seed, palette, background, logo, style, colour, panelMedia, mediaDrawables, setFx]);

  useEffect(
    () => () => {
      for (const url of urlsRef.current) URL.revokeObjectURL(url);
    },
    [],
  );

  // Crossing the 900px breakpoint must reveal the rail: on desktop its summary
  // is hidden, so a rail left closed by the mobile disclosure would be unusable.
  useEffect(() => {
    const narrow = window.matchMedia("(max-width: 899px)");
    const sync = () => setRailOpen(!narrow.matches);
    narrow.addEventListener("change", sync);
    return () => narrow.removeEventListener("change", sync);
  }, []);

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

  function resetEdits(nextStore: Store) {
    setOverrides({});
    setPanelEdits({});
    setSizeIds(targetIds(nextStore));
    clearAuthored();
    setLockedOrder(null);
  }

  async function addFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setError(null);
    const remaining = MAX_SCREENS - screens.length;
    if (files.length > remaining) {
      setNotice(
        `Only the first ${remaining} screenshot${remaining === 1 ? "" : "s"} were kept — ` +
          `Shotneo accepts up to ${MAX_SCREENS} screens per set. Remove some to add others.`,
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
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  function useSample() {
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
      setSizeIds(keptSizes.length > 0 ? keptSizes : targetIds(doc.store));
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

      if (needsAcknowledgement(validation)) {
        setPendingExport({
          zip,
          filename,
          validation,
          assetCount: assets.length,
          hasFeature: Boolean(featureGraphic),
        });
        return;
      }

      saveBlob(zip, filename);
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

  function onTilesKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    const target = event.target as HTMLElement;
    if (target.closest("input, textarea, select")) return;
    if (previews.length === 0) return;
    event.preventDefault();
    const current = previews.findIndex((p) => p.slot === selectedSlot);
    const step = event.key === "ArrowRight" ? 1 : -1;
    const next = previews[(Math.max(0, current) + step + previews.length) % previews.length];
    if (next) setSelectedSlot(next.slot);
  }

  return (
    <>
    <div className="studio-body render-grid">
      <section className="panel controls" aria-label="Build controls">
        <details
          className="rail-disclosure"
          open={railOpen}
          onToggle={(event) => setRailOpen(event.currentTarget.open)}
        >
          <summary>
            <span>Edit controls</span>
            <span className="muted small">Store, style, panels and export</span>
          </summary>
          <div className="rail-disclosure-body">
        <details
          className="section"
          open={sections.set}
          onToggle={(event) => toggleSection("set", event.currentTarget.open)}
        >
          <summary>
            <span>Set</span>
            <span className="muted small">Store, copy and screens</span>
          </summary>
          <div className="section-body">
            <label className="field">
              <span>Store</span>
              <select
                value={store}
                onChange={(e) => {
                  const next = e.target.value as Store;
                  setStore(next);
                  resetEdits(next);
                }}
              >
                <option value="apple">App Store (iOS)</option>
                <option value="play">Google Play</option>
              </select>
            </label>

            <label className="field">
              <span>App name</span>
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
              <span className="muted small">
                Local only. The AI sees this only when you type it here, and never an image.
              </span>
            </label>

            <LogoUpload value={logo} onChange={setLogo} />

            <div className="field">
              <span>Template — tap a look, or pick from the list</span>
              <div className="template-gallery" role="group" aria-label="Template gallery">
                {gallery.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className={`template-thumb${t.id === templateId ? " selected" : ""}`}
                    aria-pressed={t.id === templateId}
                    title={`${t.name} — ${t.family}`}
                    onClick={() => setTemplateId(t.id)}
                  >
                    <img src={`/landing/${t.id}.png`} alt="" loading="lazy" decoding="async" />
                    <span>{t.name}</span>
                  </button>
                ))}
              </div>
              <select value={templateId} onChange={(e) => setTemplateId(e.target.value)}>
                {gallery.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} - {t.family}
                  </option>
                ))}
              </select>
            </div>

            <label className="field">
              <span>Copy tone</span>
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
                    {t}
                  </option>
                ))}
              </select>
            </label>

            <div className="row">
              <label className="file">
                {screens.length > 0 ? "Add screenshots" : "Upload screenshots"}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  multiple
                  onChange={(e) => void addFiles(e.target.files)}
                />
              </label>
              <button type="button" onClick={useSample}>
                Try a sample
              </button>
            </div>

            <button
              type="button"
              onClick={() => setTuning(true)}
              disabled={screens.length === 0}
              title={
                screens.length === 0
                  ? "Add a screenshot first: the cards use your own screen."
                  : "Four rounds of three looks, rendered with your screenshot"
              }
            >
              Tune the look
            </button>

            <button type="button" onClick={shuffleCopy} disabled={screens.length === 0}>
              Shuffle headlines
            </button>

            {import.meta.env.DEV && (
              <button
                type="button"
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
          className="section"
          open={sections.style}
          onToggle={(event) => toggleSection("style", event.currentTarget.open)}
        >
          <summary>
            <span>Style</span>
            <span className="muted small">Media, type and colour</span>
          </summary>
          <div className="section-body">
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
            <Suspense fallback={<p className="muted small">Loading backgrounds…</p>}>
              <BackgroundPicker selection={background} onChange={setBackground} />
            </Suspense>
          </div>
        </details>

        <details
          className="section"
          open={sections.panels}
          onToggle={(event) => toggleSection("panels", event.currentTarget.open)}
        >
          <summary>
            <span>Panels</span>
            <span className="muted small">Order and copy</span>
          </summary>
          <div className="section-body">
            <fieldset className="field">
              <legend>Panel editor</legend>
              <p className="muted small">
                Panels can outnumber screenshots. Only app and compare panels use a
                screenshot; every other panel draws on the theme background.
              </p>
              {renderContent.slots.map((panel) => (
                <div key={panel.slot} className="panel-row">
                  <span className="badge" aria-label={`Panel ${panel.slot}`}>
                    P{panel.slot}
                  </span>
                  <select
                    aria-label={`Type of panel ${panel.slot}`}
                    value={panel.type}
                    onChange={(e) =>
                      changePanelType(panel.slot, e.target.value as PanelType)
                    }
                  >
                    {["app", "statement", "feature", "stat", "proof", "compare", "cta"].map(
                      (t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ),
                    )}
                  </select>
                  <input
                    className="panel-headline"
                    aria-label={`Headline for panel ${panel.slot}`}
                    value={panel.headline}
                    onChange={(e) => setHeadlineEdit(panel.slot, e.target.value)}
                    placeholder="Headline"
                  />
                  <button
                    type="button"
                    className="panel-move panel-up"
                    aria-label={`Move panel ${panel.slot} up`}
                    title={`Move panel ${panel.slot} up`}
                    onClick={() => movePanel(panel.slot, -1)}
                    disabled={panel.slot === 1}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="panel-move panel-down"
                    aria-label={`Move panel ${panel.slot} down`}
                    title={`Move panel ${panel.slot} down`}
                    onClick={() => movePanel(panel.slot, 1)}
                    disabled={panel.slot === renderContent.slots.length}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className="panel-remove"
                    aria-label={`Remove panel ${panel.slot}`}
                    title={`Remove panel ${panel.slot}`}
                    onClick={() => removePanel(panel.slot)}
                    disabled={renderContent.slots.length <= 3}
                  >
                    ×
                  </button>
                  {(panel.type === "stat" ||
                    panel.type === "proof" ||
                    panel.type === "cta" ||
                    panel.type === "compare") && (
                    <div className="panel-fields">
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
              <div className="row">
                <button
                  type="button"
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
          className="section"
          open={sections.export}
          onToggle={(event) => toggleSection("export", event.currentTarget.open)}
        >
          <summary>
            <span>Export</span>
            <span className="muted small">Sizes and totals</span>
          </summary>
          <div className="section-body">
            <fieldset className="field">
              <legend>Export sizes</legend>
              {TARGETS[store].map((target) => (
                <label key={target.id} className="check">
                  <input
                    type="checkbox"
                    checked={sizeIds.includes(target.id)}
                    onChange={() => toggleSize(target.id)}
                  />
                  {target.label}
                </label>
              ))}
            </fieldset>
            <p className="muted small">
              {screens.length === 0
                ? "Add screenshots to see the asset count."
                : `${renderContent.slots.length} panels × ${sizeIds.length} size${sizeIds.length === 1 ? "" : "s"} = ${totalAssets} PNG${totalAssets === 1 ? "" : "s"}.`}
            </p>
          </div>
        </details>
          </div>
        </details>
      </section>

      <section className="studio-stage" data-mode={tileMode}>
        {screens.length > 0 && (
          <>
            <div className="stage-toolbar">
              <div className="stage-heading">
                <p className="stage-kicker">
                  <span
                    className={`badge${
                      selectedPanel?.type === "app" || selectedPanel?.type === "cta"
                        ? " badge-accent"
                        : ""
                    }`}
                  >
                    {selectedPanel ? PANEL_BADGES[selectedPanel.type] : "Panel"}
                  </span>
                  <span className="muted small"> · Slot {selectedSlot} · {selectedTypeLabel}</span>
                </p>
                <h2 className="stage-title">
                  {selectedPanel?.headline ?? "Your screenshots, made store-ready"}
                </h2>
              </div>
              <button
                type="button"
                className="stage-mode"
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

            <div className="stage-main">
              {selectedPreview ? (
                <img
                  className="stage-preview"
                  src={selectedPreview.url}
                  width={selectedPreview.width}
                  height={selectedPreview.height}
                  alt={`Selected preview, slot ${selectedSlot}: ${selectedPanel?.headline ?? ""}`}
                />
              ) : (
                <div className="stage-preview stage-placeholder muted small">
                  Preparing preview…
                </div>
              )}
              <div className="stage-inspector">
                <p className="stage-descriptor">
                  {selectedRead?.descriptors.summary ??
                    (selectedPanel
                      ? selectedPanel.type === "app"
                        ? "App panel — preview from your screenshot."
                        : "Type panel — no screenshot"
                      : "Add screenshots to build a set.")}
                </p>
                {selectedRead?.reasons[0] && <p className="muted small">{selectedRead.reasons[0]}</p>}
                {selectedPanel && (
                  <label className="field stage-edit">
                    <span>Headline for slot {selectedSlot}</span>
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
                      selectedLint.violations[0].severity === "error" ? "error small" : "muted small"
                    }
                  >
                    {selectedLint.violations[0].message}
                  </p>
                )}
              </div>
            </div>
          </>
        )}

        {error && <p className="error">{error}</p>}
        {notice && <p className="notice">{notice}</p>}
        {aiNote && <p className="muted small">{aiNote}</p>}
        {pendingExport && (
          <ValidationPanel
            validation={pendingExport.validation}
            fileName={pendingExport.filename}
            onExportAnyway={confirmExport}
            onBack={cancelExport}
          />
        )}

        {screens.length === 0 ? (
          <div
            className="panel empty"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              void addFiles(e.dataTransfer.files);
            }}
          >
            <h2>Your screenshots, made store-ready</h2>
            <p className="muted">
              1 · Upload your raw screenshots (or drop them right here) — 2 · pick a look
              and check the headlines — 3 · download the ZIP at the exact store sizes.
              Colours come from your app. Everything runs on this device.
            </p>
            <div className="row">
              <label className="file primary-file">
                Upload screenshots
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  multiple
                  onChange={(e) => void addFiles(e.target.files)}
                />
              </label>
              <button type="button" onClick={useSample}>
                See it with sample screens
              </button>
            </div>
          </div>
        ) : (
          <>
            {setLint.violations.length > 0 && (
              <div className="panel bad">
                <strong>Copy needs attention</strong>
                <ul>
                  {setLint.violations.map((v, i) => (
                    <li key={i} className={v.severity}>
                      {v.message}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <p className="muted small studio-steps">
              1 Uploaded ✓ · 2 Review &amp; style · 3 Download ZIP
            </p>
            <div
              className="tiles"
              data-mode={tileMode}
              role="tablist"
              aria-label="Panel previews"
              onKeyDown={onTilesKeyDown}
            >
              {previews.map((preview) => {
                const slot = renderContent.slots.find((s) => s.slot === preview.slot);
                const headline = slot?.headline ?? "";
                const lint = lintCopy(headline, profile);
                const read =
                  slot && slot.type === "app" ? byId.get(slot.screenId ?? "") : undefined;
                const type = slot?.type ?? "app";
                const selected = selectedSlot === preview.slot;
                return (
                  <article
                    key={preview.slot}
                    className={`tile${selected ? " selected" : ""}`}
                    role="tab"
                    aria-selected={selected}
                    tabIndex={selected ? 0 : -1}
                    onClick={() => setSelectedSlot(preview.slot)}
                  >
                    <div className="tile-head">
                      <span
                        className={`badge${type === "app" || type === "cta" ? " badge-accent" : ""}`}
                        title={PANEL_BADGE_HELP[type]}
                      >
                        {PANEL_BADGES[type]}
                      </span>
                      <span className="muted small tile-summary">
                        Slot {preview.slot} ·{" "}
                        {read?.descriptors.summary ?? "Type panel — no screenshot"}
                      </span>
                      {slot?.type === "app" && slot.screenId && (
                        <button
                          type="button"
                          className="link"
                          onClick={(event) => {
                            event.stopPropagation();
                            if (slot.type === "app" && slot.screenId) {
                              removeScreen(slot.screenId);
                            }
                          }}
                          title="Remove this screenshot"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    <img
                      src={preview.url}
                      width={preview.width}
                      height={preview.height}
                      alt={`Slot ${preview.slot}: ${headline}`}
                    />
                    <input
                      className={`tile-headline${lint.ok ? "" : " invalid"}`}
                      value={headline}
                      maxLength={60}
                      aria-label={`Headline for slot ${preview.slot}`}
                      onChange={(e) =>
                        setOverrides((prev) => ({ ...prev, [preview.slot]: e.target.value }))
                      }
                    />
                    <div className="tile-caption">
                      {slot?.subhead && <p className="muted small">{slot.subhead}</p>}
                      {lint.violations[0] && (
                        <p
                          className={
                            lint.violations[0].severity === "error" ? "error small" : "muted small"
                          }
                        >
                          {lint.violations[0].message}
                        </p>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>

            {rendering && <p className="muted small">Rendering previews…</p>}
            {analyzing && <p className="muted small">Reading your screenshots…</p>}

            {analysis.length > 0 && skipped.length > 0 && (
              <div className="panel">
                <strong>{skipped.length === 1 ? "One screenshot was left out" : `${skipped.length} screenshots were left out`}</strong>
                <ul className="skipped">
                  {skipped.map((a) => (
                    <li key={a.id} className="muted small">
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
    </div>

      <div className="actionbar">
        <p className="muted small">
          {screens.length === 0
            ? "Add 3–8 screenshots. They are used only here, in your browser."
            : `${orderedScreens.length} screenshot${orderedScreens.length === 1 ? "" : "s"} × ${sizeIds.length} size${sizeIds.length === 1 ? "" : "s"} = ${totalAssets} PNG${totalAssets === 1 ? "" : "s"}${store === "play" ? " (includes the feature graphic)" : ""}.`}{" "}
          Nothing is uploaded.
        </p>
        <button
          type="button"
          className="primary"
          onClick={() => void download()}
          disabled={screens.length === 0 || exporting || pendingExport !== null}
        >
          {exporting
            ? `Rendering ${progress.done}/${progress.total}…`
            : pendingExport
              ? "Waiting for your OK"
              : `Download ${totalAssets || ""} PNG${totalAssets === 1 ? "" : "s"}`}
        </button>
      </div>

      {headerTarget
        ? createPortal(
            <>
              <button
                type="button"
                className="header-action"
                onClick={() => void saveProject()}
                disabled={screens.length === 0 || projectBusy}
                title="Saves the screenshots, headlines, look and taste as one JSON file. Nothing is uploaded."
              >
                Save project
              </button>
              <label
                className="file header-action"
                title="Open a shotneo-project.json saved earlier"
              >
                Open project
                <input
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
