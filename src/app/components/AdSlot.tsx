import type { Sponsor } from "../ads";

/**
 * The display slot.
 *
 * A reserved rectangle in normal flow, below the preview grid (inside the build
 * stage on the build route). It is never absolutely positioned, so an ad cannot
 * cover a screenshot the user is judging. The current build loads no ad network.
 */
export default function AdSlot({ enabled }: { enabled: boolean }) {
  if (!enabled) return null;

  return (
    <aside
      className="ad-slot my-5 flex min-h-25 flex-col items-center justify-center gap-1 rounded-[10px] border border-line px-4 py-3.5 text-center"
      aria-label="Advertisement"
    >
      <span className="rounded border border-line px-1.5 py-0.5 text-[10px] tracking-[0.12em] text-muted uppercase">
        Advertisement
      </span>
      <p className="text-[13px] text-muted">
        Space reserved for a sponsor. No ad network is loaded in this build.
      </p>
    </aside>
  );
}

/** Sponsor cards are editorial and labelled; both conditions are not optional. */
export function SponsorSlot({ sponsor }: { sponsor: Sponsor | null }) {
  if (!sponsor) return null;

  return (
    <aside
      className="sponsor-slot my-5 flex flex-wrap items-baseline gap-2.5 rounded-[10px] border border-line px-4 py-3.5"
      aria-label="Sponsored"
    >
      <span className="rounded border border-line px-1.5 py-0.5 text-[10px] tracking-[0.12em] text-muted uppercase">
        Sponsored
      </span>
      <a href={sponsor.url} rel="sponsored noopener noreferrer" target="_blank" className="squiggle">
        {sponsor.name}
      </a>
      <p className="text-[13px] text-muted">{sponsor.blurb}</p>
    </aside>
  );
}
