import type { LayoutKind } from "../schema/template";
import type { PanelType, ScreenKind } from "../schema/content";

/**
 * Layout rhythm.
 *
 * A set of six identical compositions reads as a template, which is the single
 * fastest way to look cheap. The rule here is deliberately small and explainable:
 *
 *   - slot 1 is always `hero`, because the hero is the decision.
 *   - analytical screens (chart, map, calendar) lead with the screenshot.
 *   - detail-ish screens get the side-by-side `split`.
 *   - everything else gets the full-bleed `media`.
 *   - no two neighbours share a layout; a repeat advances to the next kind.
 *
 * The last rule is what makes three list screens in a row still look like a set.
 */

const CYCLE: LayoutKind[] = ["hero", "device-top", "media", "split"];

const LED_BY_KIND: Partial<Record<ScreenKind, LayoutKind>> = {
  chart: "device-top",
  map: "device-top",
  calendar: "device-top",
  detail: "split",
  camera: "split",
  player: "split",
  chat: "media",
  list: "media",
  settings: "media",
  form: "device-top",
  paywall: "hero",
  onboarding: "hero",
  unknown: "media",
};

export function layoutRhythm(kinds: ScreenKind[]): LayoutKind[] {
  const out: LayoutKind[] = [];
  kinds.forEach((kind, index) => {
    if (index === 0) {
      out.push("hero");
      return;
    }

    const preferred = LED_BY_KIND[kind] ?? "media";
    const previous = out[out.length - 1] as LayoutKind;
    if (preferred !== previous) {
      out.push(preferred);
      return;
    }

    // Walk the cycle from the previous layout until something different appears.
    const start = CYCLE.indexOf(previous);
    for (let step = 1; step <= CYCLE.length; step++) {
      const candidate = CYCLE[(start + step) % CYCLE.length] as LayoutKind;
      if (candidate !== previous) {
        out.push(candidate);
        break;
      }
    }
  });
  return out;
}

/**
 * Panel layouts.
 *
 * App panels keep the screenshot-driven rhythm: each app panel draws its layout
 * from `layoutRhythm` using a provisional screen-kind sequence, so two app panels
 * next to each other still compose differently. Every other panel is a full-bleed
 * hero — the copy carries the panel, there is no device to place.
 *
 * `compare` panels are handled by the caller (`buildPanels`), which assigns a
 * split-style rhythm layout when a before/after pair is present.
 */

const PANEL_PROVISIONAL: ScreenKind[] = [
  "list",
  "chart",
  "detail",
  "settings",
  "form",
  "paywall",
  "onboarding",
  "unknown",
];

export function panelLayouts(types: PanelType[]): LayoutKind[] {
  const provisional = types.map((_, index) =>
    PANEL_PROVISIONAL[index % PANEL_PROVISIONAL.length] as ScreenKind,
  );
  const rhythm = layoutRhythm(provisional);
  return types.map((type, index) => {
    if (type === "app") return rhythm[index] ?? "hero";
    return "hero";
  });
}
