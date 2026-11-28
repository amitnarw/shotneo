/**
 * Zod-free wire constants.
 *
 * Kept separate from `schema.ts` on purpose: the request builder and the payload
 * types must not drag Zod into the main bundle. Only `client.ts` needs the validator,
 * and that module is loaded on demand the first time someone asks the Copilot for copy.
 */

export const AI_WIRE_VERSION = 1;

export const TONES = ["bold", "warm", "technical", "playful"] as const;
export const PROFILES = ["ios", "play"] as const;
