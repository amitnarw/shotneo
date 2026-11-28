import type { TemplateMeta } from "../schema/template";
import { minimal01 } from "./minimal-01";
import { bold01 } from "./bold-01";
import { editorial01 } from "./editorial-01";
import { dark01 } from "./dark-01";

export const TEMPLATES: TemplateMeta[] = [minimal01, bold01, editorial01, dark01];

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
