import {
  DEFAULT_TASTE,
  TASTE_STORAGE_KEY,
  TASTE_STORAGE_VERSION,
} from "../core/schema/taste";
import type { TasteVector } from "../core/schema/taste";
import { clamp01 } from "../core/taste/rounds";

interface StoredTaste {
  version: number;
  vector: TasteVector;
  updatedAt: string;
}

/**
 * localStorage, not IndexedDB: the vector is a few hundred bytes and must be
 * readable synchronously at startup so the gallery is sorted on first paint.
 *
 * Every access is guarded. Safari private mode throws on setItem, and a blocked
 * storage should degrade to "no taste yet", never to a broken page.
 */
function safeStorage(): Storage | null {
  try {
    if (typeof localStorage === "undefined") return null;
    const probe = `${TASTE_STORAGE_KEY}.probe`;
    localStorage.setItem(probe, "1");
    localStorage.removeItem(probe);
    return localStorage;
  } catch {
    return null;
  }
}

const ONE_OF = {
  styleFamily: ["minimal", "bold", "editorial", "playful", "dark"],
  devicePresentation: ["straight", "tilt3d", "floating", "flat"],
  background: ["solid", "mesh", "blurApp", "grain"],
  density: ["hero", "caption", "collage"],
  typographyClass: ["geometric", "grotesk", "serif", "rounded"],
  colourTreatment: ["monochrome", "accent", "duotone", "full"],
  tone: ["bold", "warm", "technical", "playful"],
} as const;

/**
 * Validate field by field. A single unknown value (an older version, a hand-edited
 * entry) falls back to that field's default instead of discarding the whole vector.
 */
export function coerceTaste(input: unknown): TasteVector | null {
  if (!input || typeof input !== "object") return null;
  const raw = input as Record<string, unknown>;
  const out: TasteVector = { ...DEFAULT_TASTE };

  for (const [key, allowed] of Object.entries(ONE_OF) as Array<
    [keyof typeof ONE_OF, readonly string[]]
  >) {
    const value = raw[key];
    if (typeof value === "string" && allowed.includes(value)) {
      // Each key is a literal union, and `allowed` is exactly that union.
      (out as unknown as Record<string, unknown>)[key] = value;
    }
  }

  const confidence = raw.confidence;
  out.confidence = typeof confidence === "number" ? clamp01(confidence) : 0;
  return out;
}

export function loadTaste(storage: Storage | null = safeStorage()): TasteVector | null {
  if (!storage) return null;
  try {
    const text = storage.getItem(TASTE_STORAGE_KEY);
    if (!text) return null;
    const parsed = JSON.parse(text) as Partial<StoredTaste>;
    if (typeof parsed !== "object" || parsed === null) return null;
    if (parsed.version !== TASTE_STORAGE_VERSION) return null;
    return coerceTaste(parsed.vector);
  } catch {
    return null;
  }
}

export function saveTaste(
  vector: TasteVector,
  storage: Storage | null = safeStorage(),
): boolean {
  if (!storage) return false;
  try {
    const record: StoredTaste = {
      version: TASTE_STORAGE_VERSION,
      vector: coerceTaste(vector) ?? { ...DEFAULT_TASTE, confidence: 0 },
      updatedAt: new Date().toISOString(),
    };
    storage.setItem(TASTE_STORAGE_KEY, JSON.stringify(record));
    return true;
  } catch {
    // Quota exceeded or storage disabled: the session still works, it just forgets.
    return false;
  }
}

export function clearTaste(storage: Storage | null = safeStorage()): void {
  try {
    storage?.removeItem(TASTE_STORAGE_KEY);
  } catch {
    /* nothing to recover */
  }
}
