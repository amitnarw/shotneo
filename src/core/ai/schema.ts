import { z } from "zod";
import { AI_WIRE_VERSION, PROFILES, TONES } from "./constants";

/**
 * The Copilot wire format.
 *
 * This is the only thing that crosses the network, so the schema is the privacy
 * boundary: there is no field for an image, a data URL, a file name or a bundle id.
 * A caller cannot accidentally include one because the type has nowhere to put it.
 *
 * Shape caps here are absolute (a headline may be 80 chars on the wire); the real
 * per-profile budgets and the claim rules live in `copy/lint.ts` and are applied on
 * both sides.
 */

export { AI_WIRE_VERSION, PROFILES, TONES } from "./constants";

export const copyRequestScreenSchema = z.object({
  slot: z.number().int().min(1).max(8),
  /** `ScreenKind` from the analyzer. Kept loose so an added kind is not a breaking change. */
  kind: z.string().min(1).max(24),
  /** The analyzer's one-line summary, e.g. "chart, 3 KPI cards, dark". */
  summary: z.string().min(1).max(160),
});

export const copyRequestSchema = z.object({
  v: z.literal(AI_WIRE_VERSION),
  app: z.object({
    /**
     * Only sent when the user typed a name. A name guessed from a filename stays on
     * the device; the contract forbids sending file names.
     */
    name: z.string().min(1).max(60).optional(),
    category: z.string().min(1).max(60).optional(),
    locale: z.string().min(1).max(12).optional(),
  }),
  tone: z.enum(TONES),
  profile: z.enum(PROFILES),
  screens: z.array(copyRequestScreenSchema).min(1).max(8),
  /** Display forms of the banned terms, so the model sees the same list we enforce. */
  banned: z.array(z.string().min(1).max(24)).max(40),
});

export const copyResponseSchema = z.object({
  headlines: z
    .array(
      z.object({
        slot: z.number().int().min(1).max(8),
        h: z.string().min(1).max(80),
        s: z.union([z.string().max(120), z.null()]).optional(),
      }),
    )
    .max(8),
  source: z.string().max(80).optional(),
});

export type CopyRequestScreen = z.infer<typeof copyRequestScreenSchema>;
export type CopyRequest = z.infer<typeof copyRequestSchema>;
export type CopyResponse = z.infer<typeof copyResponseSchema>;

/** Wire-level parse used by both the client and the worker. */
export function parseCopyRequest(value: unknown): CopyRequest | null {
  const result = copyRequestSchema.safeParse(value);
  return result.success ? result.data : null;
}

export function parseCopyResponse(value: unknown): CopyResponse | null {
  const result = copyResponseSchema.safeParse(value);
  return result.success ? result.data : null;
}
