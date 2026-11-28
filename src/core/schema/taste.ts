import type { Tone } from "./content";
import type {
  ColourTreatment,
  Density,
  DevicePresentation,
  StyleFamily,
  TypographyClass,
} from "./template";

/**
 * What the calibration flow is trying to learn.
 *
 * Only axes that are obvious at 320 px are in here. A vector that recorded corner
 * radius or letter-spacing would be precise about things nobody can see in a card,
 * and the picks would be noise.
 */
export interface TasteVector {
  styleFamily: StyleFamily;
  devicePresentation: DevicePresentation;
  background: "solid" | "mesh" | "blurApp" | "grain";
  density: Density;
  typographyClass: TypographyClass;
  colourTreatment: ColourTreatment;
  /** Fed to the copy engine, not to the renderer. */
  tone: Tone;
  /** 0..1 — rounds completed / total rounds. */
  confidence: number;
}

export const DEFAULT_TASTE: TasteVector = {
  styleFamily: "minimal",
  devicePresentation: "straight",
  background: "solid",
  density: "hero",
  typographyClass: "grotesk",
  colourTreatment: "accent",
  tone: "bold",
  confidence: 0,
};

/** The axes asked about directly, in order. */
export const TASTE_AXES = [
  "styleFamily",
  "devicePresentation",
  "background",
  "density",
] as const;

export type TasteAxis = (typeof TASTE_AXES)[number];

/** Everything a picked card implies about the vector. */
export type TasteAxes = Pick<
  TasteVector,
  | "styleFamily"
  | "devicePresentation"
  | "background"
  | "density"
  | "typographyClass"
  | "colourTreatment"
  | "tone"
>;

export interface TasteCard {
  /** Stable per round + template, so a click can be logged without ambiguity. */
  id: string;
  templateId: string;
  /** Template name, e.g. "Air". */
  label: string;
  /** The one-word reason this card is in this round, e.g. "Minimal". */
  caption: string;
  axes: TasteAxes;
}

export interface TasteRound {
  axis: TasteAxis;
  question: string;
  hint: string;
  cards: TasteCard[];
}

export const TASTE_STORAGE_KEY = "shotwright.taste";
export const TASTE_STORAGE_VERSION = 1;
