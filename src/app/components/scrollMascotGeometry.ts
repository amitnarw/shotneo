/**
 * Pure layout maths for the landing-page scrollbar mascot.
 *
 * All values are in CSS pixels. `trackHeight` is the usable height of the
 * custom track and the returned `thumbHeight` / `thumbOffset` are relative to
 * the top of that track. Kept free of DOM access so the component stays a thin
 * rendering/motion layer and the geometry is unit-testable in Node.
 */

export interface ScrollMascotMetricsInput {
  scrollTop: number;
  scrollHeight: number;
  viewportHeight: number;
  trackHeight: number;
  minThumbHeight?: number;
}

export interface ScrollMascotMetrics {
  /** True when the document has somewhere to scroll and the track has height. */
  scrollable: boolean;
  maxScroll: number;
  progress: number;
  thumbHeight: number;
  /** Distance from the top of the track to the top of the thumb. */
  thumbOffset: number;
  /** Total distance the thumb can travel (trackHeight - thumbHeight). */
  thumbRange: number;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function finite(value: number, fallback = 0): number {
  return Number.isFinite(value) ? value : fallback;
}

export function computeScrollMascotMetrics(input: ScrollMascotMetricsInput): ScrollMascotMetrics {
  const viewportHeight = Math.max(0, finite(input.viewportHeight));
  const scrollHeight = Math.max(0, finite(input.scrollHeight));
  const trackHeight = Math.max(0, finite(input.trackHeight));
  const scrollTop = Math.max(0, finite(input.scrollTop));
  const maxScroll = Math.max(0, scrollHeight - viewportHeight);
  const scrollable = maxScroll > 0.5 && trackHeight > 0 && viewportHeight > 0;

  if (!scrollable) {
    return {
      scrollable: false,
      maxScroll: 0,
      progress: 0,
      thumbHeight: 0,
      thumbOffset: 0,
      thumbRange: 0,
    };
  }

  const minThumbHeight = Math.min(
    trackHeight,
    Math.max(24, finite(input.minThumbHeight ?? 64, 64)),
  );
  const proportional = trackHeight * (viewportHeight / Math.max(scrollHeight, 1));
  const thumbHeight = clamp(proportional, minThumbHeight, trackHeight);
  const thumbRange = Math.max(0, trackHeight - thumbHeight);
  const progress = clamp(scrollTop / maxScroll, 0, 1);

  return {
    scrollable: true,
    maxScroll,
    progress,
    thumbHeight,
    thumbOffset: progress * thumbRange,
    thumbRange,
  };
}

/**
 * Scroll offset that puts the thumb at `thumbOffset`. Used while dragging and
 * for click-to-jump on the track.
 */
export function scrollTopForThumbOffset(
  thumbOffset: number,
  metrics: Pick<ScrollMascotMetrics, "thumbRange" | "maxScroll">,
): number {
  if (metrics.maxScroll <= 0 || metrics.thumbRange <= 0) return 0;
  const progress = clamp(finite(thumbOffset) / metrics.thumbRange, 0, 1);
  return progress * metrics.maxScroll;
}

/**
 * Where the thumb should go for a pointer at `pointerY` (relative to the top
 * of the track). Grabbing the thumb keeps the grab point under the cursor;
 * pressing the bare track centres the thumb on the pointer.
 */
export function resolveThumbGrab(
  pointerY: number,
  metrics: Pick<ScrollMascotMetrics, "thumbOffset" | "thumbHeight" | "thumbRange">,
  hitSlop = 2,
): { thumbOffset: number; grabOffset: number; movedThumb: boolean } {
  const y = clamp(finite(pointerY), 0, metrics.thumbRange + metrics.thumbHeight);
  const onThumb =
    y >= metrics.thumbOffset - hitSlop &&
    y <= metrics.thumbOffset + metrics.thumbHeight + hitSlop;

  if (onThumb) {
    return {
      thumbOffset: metrics.thumbOffset,
      grabOffset: y - metrics.thumbOffset,
      movedThumb: false,
    };
  }

  const thumbOffset = clamp(y - metrics.thumbHeight / 2, 0, metrics.thumbRange);
  return {
    thumbOffset,
    grabOffset: y - thumbOffset,
    movedThumb: true,
  };
}
