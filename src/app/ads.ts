/**
 * Ad configuration.
 *
 * Nothing loads by default. The components exist and sit in normal page flow so an ad
 * can never be positioned over a rendered screenshot, but no network script or iframe
 * is shipped until there is a real sponsor.
 *
 * `VITE_ADS=on` enables the reserved display slot. The dev-only global exists so the
 * layout can be checked headlessly without a production flag.
 */

export interface Sponsor {
  name: string;
  blurb: string;
  url: string;
}

/** Fill this in when there is a paying sponsor; the slot renders nothing until then. */
export const SPONSOR: Sponsor | null = null;

export function adsEnabled(): boolean {
  if (import.meta.env.DEV) {
    const injected = (globalThis as { __SHOTWRIGHT_ADS__?: unknown }).__SHOTWRIGHT_ADS__;
    if (injected === true) return true;
  }
  return import.meta.env.VITE_ADS === "on";
}
