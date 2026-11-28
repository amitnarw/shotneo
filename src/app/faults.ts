/**
 * Development-only fault injection for the headless checks.
 *
 * The renderer refuses to emit an alpha PNG, so there is no honest way for a browser
 * script to make the validator fail. Setting `globalThis.__SHOTWRIGHT_FAULT__ = "alpha"`
 * before boot marks one rendered asset as transparent in its *metadata*, which is
 * enough to exercise the export gate end to end. `import.meta.env.DEV` is false in a
 * production build, and the bundler drops the branch.
 */
export type InjectedFault = "alpha";

export function injectedFault(): InjectedFault | null {
  if (!import.meta.env.DEV) return null;
  const value = (globalThis as { __SHOTWRIGHT_FAULT__?: unknown }).__SHOTWRIGHT_FAULT__;
  return value === "alpha" ? "alpha" : null;
}
