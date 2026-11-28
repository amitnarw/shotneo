import type { Sponsor } from "../ads";

/**
 * The display slot.
 *
 * A reserved rectangle in normal flow, below the tool. It is never absolutely
 * positioned and never rendered inside the preview grid, so an ad cannot cover a
 * screenshot the user is judging. The current build loads no ad network at all.
 */
export default function AdSlot({ enabled }: { enabled: boolean }) {
  if (!enabled) return null;

  return (
    <aside className="ad-slot" aria-label="Advertisement">
      <span className="ad-label">Advertisement</span>
      <p className="muted small">
        Space reserved for a sponsor. No ad network is loaded in this build.
      </p>
    </aside>
  );
}

/** Sponsor cards are editorial and labelled; both conditions are not optional. */
export function SponsorSlot({ sponsor }: { sponsor: Sponsor | null }) {
  if (!sponsor) return null;

  return (
    <aside className="sponsor-slot" aria-label="Sponsored">
      <span className="ad-label">Sponsored</span>
      <a href={sponsor.url} rel="sponsored noopener noreferrer" target="_blank">
        {sponsor.name}
      </a>
      <p className="muted small">{sponsor.blurb}</p>
    </aside>
  );
}
