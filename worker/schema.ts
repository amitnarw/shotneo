/**
 * One source of truth for the wire format.
 *
 * The plan names `worker/schema.ts` and `src/core/ai/schema.ts`; rather than keep two
 * copies that drift, the worker re-exports the client schema. Both sides therefore
 * reject the same shapes, including the absence of any image field.
 */
export {
  AI_WIRE_VERSION,
  TONES,
  PROFILES,
  copyRequestSchema,
  copyRequestScreenSchema,
  copyResponseSchema,
  parseCopyRequest,
  parseCopyResponse,
} from "../src/core/ai/schema";
export type { CopyRequest, CopyRequestScreen, CopyResponse } from "../src/core/ai/schema";
