import type { TemplateMeta } from "../schema/template";
import { minimal01 } from "./minimal-01";
import { bold01 } from "./bold-01";
import { editorial01 } from "./editorial-01";
import { dark01 } from "./dark-01";
import { signal01 } from "./signal-01";
import { paper01 } from "./paper-01";
import { spread01 } from "./spread-01";
import { vault01 } from "./vault-01";
import { direct01 } from "./direct-01";
import { grid01 } from "./grid-01";
import { pop01 } from "./pop-01";
import { bubble01 } from "./bubble-01";
import { photo01 } from "./photo-01";
import { cutout01 } from "./cutout-01";
import { tint01 } from "./tint-01";
import { sticker01 } from "./sticker-01";
import { mono01 } from "./mono-01";
import { collage01 } from "./collage-01";
import { cards01 } from "./cards-01";
import { split01 } from "./split-01";
import { burst01 } from "./burst-01";
import { panorama01 } from "./panorama-01";

export const TEMPLATES: TemplateMeta[] = [
  minimal01,
  bold01,
  editorial01,
  dark01,
  signal01,
  vault01,
  paper01,
  spread01,
  pop01,
  bubble01,
  grid01,
  direct01,
  photo01,
  cutout01,
  tint01,
  sticker01,
  mono01,
  collage01,
  cards01,
  split01,
  burst01,
  panorama01,
];

/**
 * Templates whose composition depends on the P8/P9 media and decoration layers.
 * They are appended after the original twelve in the gallery so the familiar
 * order does not shift when a photo, cutout or sticker becomes available.
 */
export const MEDIA_TEMPLATE_IDS = new Set([
  "photo-01",
  "cutout-01",
  "tint-01",
  "sticker-01",
  "mono-01",
  "collage-01",
  "cards-01",
  "split-01",
  "burst-01",
  "panorama-01",
]);

export function getTemplate(id: string): TemplateMeta {
  const template = TEMPLATES.find((t) => t.id === id);
  if (!template) throw new Error(`Unknown template: ${id}`);
  return template;
}

export function templatesFor(profile: "ios" | "play"): TemplateMeta[] {
  return TEMPLATES.filter((t) => t.profiles.includes(profile));
}

/** Order templates for a palette, best match first. */
export function rankTemplates(palette: string[], profile: "ios" | "play"): TemplateMeta[] {
  return templatesFor(profile)
    .map((template) => ({ template, affinity: template.paletteAffinity(palette) }))
    .sort((a, b) => b.affinity - a.affinity)
    .map((entry) => entry.template);
}
