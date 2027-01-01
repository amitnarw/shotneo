/**
 * Landing-page scrollbar mascot.
 *
 * A custom overlay scrollbar for the long marketing page: a pill thumb on the
 * right edge with "Shutter" — the shotneo dot, come alive — tucked behind its
 * lower-left edge. The native scrollbar is hidden while this is mounted and
 * the landing root reserves the native gutter width as right padding, while
 * full-width bands paint their backgrounds through that padding, so the
 * overlay sits at the true window edge without shifting the page layout.
 *
 * Only active on wide desktop screens with a fine pointer. Touch, small
 * screens and forced-colours mode keep the normal browser scrollbar. The
 * widget is decorative (`aria-hidden`), adds no tab stop and never takes over
 * wheel or keyboard scrolling; only pointer drags on its 26px track are
 * handled here. Lenis stays the scroll engine and is paused while dragging.
 */
import { useEffect, useId, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import type Lenis from "lenis";
import {
  clamp,
  computeScrollMascotMetrics,
  resolveThumbGrab,
  scrollTopForThumbOffset,
  type ScrollMascotMetrics,
} from "./scrollMascotGeometry";

/** Class on <html> while the overlay owns the scrollbar visuals. */
export const SCROLL_MASCOT_CLASS = "scroll-mascot-on";
const DRAGGING_CLASS = "scroll-mascot-dragging";
/** Pause before the scroll-lean settles back to rest. */
const SCROLL_IDLE_MS = 130;
const MIN_THUMB_HEIGHT = 68;
/** How long the mascot stays tucked away before peeking back out. */
const HIDE_RETURN_MS = 3200;
/** Pointer travel under this (px) on the mascot counts as a click, not a drag. */
const CLICK_SLOP = 5;

interface ScrollMascotProps {
  lenisRef: RefObject<Lenis | null>;
}

interface DragState {
  pointerId: number;
  grabOffset: number;
  /** Pointer went down on the mascot itself (click-to-hide target). */
  startedOnBuddy: boolean;
  moved: boolean;
  startX: number;
  startY: number;
}

function MascotArt() {
  const clipId = `sm-body-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;

  return (
    <svg
      className="scroll-mascot__art"
      viewBox="0 0 64 64"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <clipPath id={clipId}>
          <path d="M34 12.8C46.4 12.2 55.2 20.4 56.1 32.8C57 45.4 49.2 55.8 36.2 58.1C23.4 60.4 13.4 51.5 12.1 39.2C10.8 26.8 20.6 13.6 34 12.8Z" />
        </clipPath>
      </defs>

      {/* Camera-aperture pinwheel tuft, behind the body. */}
      <g className="sm-rotor">
        {[0, 120, 240].map((angle) => (
          <path
            key={angle}
            transform={`translate(12.5 35.5) rotate(${angle})`}
            d="M0 0C-0.6 -5.2 -4.6 -10.8 -9 -10.2C-11.8 -9.6 -12.4 -6 -10.2 -3.2C-7.6 -0.1 -3.6 0.6 0 0Z"
            fill="var(--sm-tuft)"
            stroke="var(--sm-tuft-ink)"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
        ))}
      </g>

      {/* Body: wobbly magenta dot with sticker shading and hand-drawn hatching. */}
      <g>
        <path
          d="M34 12.8C46.4 12.2 55.2 20.4 56.1 32.8C57 45.4 49.2 55.8 36.2 58.1C23.4 60.4 13.4 51.5 12.1 39.2C10.8 26.8 20.6 13.6 34 12.8Z"
          fill="var(--sm-body)"
          stroke="var(--sm-contour)"
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        <g clipPath={`url(#${clipId})`}>
          <path
            d="M9 43C17.5 52 29.5 56 42.5 53.2C49.5 51.6 54.5 47.5 58 42.5L58 62L9 62Z"
            fill="var(--sm-body-shade)"
            opacity="0.5"
          />
          <path
            d="M20.2 48.8L25.4 51.7M24.8 52.3L30.8 54.2M30.2 54.6L35.8 55.4"
            fill="none"
            stroke="var(--sm-contour)"
            strokeWidth="1.6"
            strokeLinecap="round"
            opacity="0.32"
          />
          <path
            d="M18.2 26.6C20.5 20.5 25.6 16.6 31.8 15.6"
            fill="none"
            stroke="var(--sm-body-hi)"
            strokeWidth="2.8"
            strokeLinecap="round"
            opacity="0.92"
          />
        </g>
      </g>

      {/* Face. Both eyes sit left of the part the scrollbar thumb covers. */}
      <g className="sm-gaze">
        <path
          d="M23.2 27.6Q26.8 25.7 30.6 27.4M37.4 27.4Q41.2 25.7 44.8 27.6"
          fill="none"
          stroke="var(--sm-face)"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <g className="sm-eye">
          <g className="sm-eye-inner">
            <ellipse cx="27.2" cy="35" rx="2.8" ry="4.3" fill="var(--sm-face)" />
            <circle className="sm-glint" cx="26.1" cy="33.2" r="1.05" fill="var(--sm-glint)" />
          </g>
        </g>
        <g className="sm-eye sm-eye--right">
          <g className="sm-eye-inner">
            <ellipse cx="40.8" cy="35" rx="2.8" ry="4.3" fill="var(--sm-face)" />
            <circle className="sm-glint" cx="39.7" cy="33.2" r="1.05" fill="var(--sm-glint)" />
          </g>
        </g>
      </g>
      <path
        className="sm-mouth sm-mouth--smile"
        d="M30.3 44.2Q34 47.2 37.8 44"
        fill="none"
        stroke="var(--sm-face)"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <ellipse
        className="sm-mouth sm-mouth--o"
        cx="34"
        cy="45.4"
        rx="2.2"
        ry="2.6"
        fill="var(--sm-face)"
      />

      {/* Aperture hub, pinned over the body seam. */}
      <g transform="translate(12.5 35.5)">
        <circle r="3.4" fill="var(--sm-face)" stroke="var(--sm-contour)" strokeWidth="2" />
        <circle cx="-1" cy="-1.1" r="0.95" fill="var(--sm-glint)" />
      </g>
    </svg>
  );
}

export default function ScrollMascot({ lenisRef }: ScrollMascotProps) {
  const [mounted, setMounted] = useState(false);
  const [active, setActive] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Capability gate: the overlay only takes over on wide, fine-pointer
  // desktops where there is room for the mascot beside the landing column.
  useEffect(() => {
    if (!mounted) return;
    const wide = window.matchMedia("(min-width: 1200px)");
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const forcedColours = window.matchMedia("(forced-colors: active)");

    const root = document.documentElement;
    let on = false;

    const sync = () => {
      const next = wide.matches && fine.matches && !forcedColours.matches;
      if (next === on) return;

      if (next) {
        // Measure the native scrollbar before hiding it so the landing root
        // can keep its content width (and every section's layout) unchanged.
        const gutter = Math.max(0, window.innerWidth - document.documentElement.clientWidth);
        root.style.setProperty("--scroll-mascot-gutter", `${gutter}px`);
        root.classList.add(SCROLL_MASCOT_CLASS);
      } else {
        root.classList.remove(SCROLL_MASCOT_CLASS);
        root.style.removeProperty("--scroll-mascot-gutter");
      }
      on = next;
      setActive(next);
    };

    sync();
    wide.addEventListener("change", sync);
    fine.addEventListener("change", sync);
    forcedColours.addEventListener("change", sync);
    return () => {
      wide.removeEventListener("change", sync);
      fine.removeEventListener("change", sync);
      forcedColours.removeEventListener("change", sync);
      root.classList.remove(SCROLL_MASCOT_CLASS);
      root.style.removeProperty("--scroll-mascot-gutter");
    };
  }, [mounted]);

  useEffect(() => {
    if (!mounted || !active) return;
    const root = rootRef.current;
    const track = trackRef.current;
    const thumb = thumbRef.current;
    if (!root || !track || !thumb) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0;
    let idleTimer = 0;
    let spin = 0;
    let lastTop = window.scrollY;
    let drag: DragState | null = null;
    let lenisStopped = false;
    let returnTimer = 0;

    const readMetrics = (trackHeight: number): ScrollMascotMetrics =>
      computeScrollMascotMetrics({
        scrollTop: window.scrollY,
        scrollHeight: document.documentElement.scrollHeight,
        viewportHeight: window.innerHeight,
        trackHeight,
        minThumbHeight: MIN_THUMB_HEIGHT,
      });

    const drawThumb = (metrics: ScrollMascotMetrics) => {
      root.dataset.scrollable = String(metrics.scrollable);
      thumb.style.height = `${metrics.thumbHeight}px`;
      thumb.style.transform = `translate3d(0, ${metrics.thumbOffset}px, 0)`;
    };

    const settle = () => {
      idleTimer = 0;
      root.dataset.scrolling = "false";
      root.style.setProperty("--sm-lean", "0deg");
    };

    const tick = () => {
      raf = 0;
      const metrics = readMetrics(track.getBoundingClientRect().height);
      drawThumb(metrics);

      const top = window.scrollY;
      if (drag) {
        // Dragging owns the thumb; do not mistake the seek for a flick.
        lastTop = top;
        return;
      }

      const delta = top - lastTop;
      lastTop = top;
      if (reduced.matches || Math.abs(delta) < 0.2) return;

      root.dataset.scrolling = "true";
      root.dataset.dir = delta > 0 ? "down" : "up";
      root.style.setProperty("--sm-lean", `${clamp(delta * 0.28, -5.5, 5.5).toFixed(2)}deg`);
      spin += delta * 0.55;
      root.style.setProperty("--sm-spin", `${spin.toFixed(1)}deg`);
      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(settle, SCROLL_IDLE_MS);
    };

    const schedule = () => {
      if (!raf) raf = window.requestAnimationFrame(tick);
    };

    const seekImmediately = (top: number) => {
      const lenis = lenisRef.current;
      if (lenis) {
        // `force` lets the seek through while Lenis is stopped for the drag.
        lenis.scrollTo(top, { immediate: true, force: true });
      } else {
        window.scrollTo(window.scrollX, top);
      }
    };

    const stopLenis = () => {
      const lenis = lenisRef.current;
      if (!lenis) return;
      lenis.stop();
      lenisStopped = true;
    };

    const releaseLenis = () => {
      if (!lenisStopped) return;
      lenisStopped = false;
      lenisRef.current?.start();
    };

    const writeDraggedThumb = (thumbOffset: number) => {
      thumb.style.transform = `translate3d(0, ${thumbOffset}px, 0)`;
    };

    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      if (!event.isPrimary) return;

      const rect = track.getBoundingClientRect();
      const metrics = readMetrics(rect.height);
      if (!metrics.scrollable) return;

      event.preventDefault();
      const pointerY = clamp(event.clientY - rect.top, 0, rect.height);
      const grab = resolveThumbGrab(pointerY, metrics);
      const startedOnBuddy =
        event.target instanceof Element &&
        event.target.closest(".scroll-mascot__buddy") !== null;

      drag = {
        pointerId: event.pointerId,
        grabOffset: grab.grabOffset,
        startedOnBuddy,
        moved: false,
        startX: event.clientX,
        startY: event.clientY,
      };
      root.dataset.dragging = "true";
      root.dataset.scrolling = "false";
      root.style.setProperty("--sm-lean", "0deg");
      document.documentElement.classList.add(DRAGGING_CLASS);
      window.clearTimeout(idleTimer);
      idleTimer = 0;
      stopLenis();

      try {
        track.setPointerCapture(event.pointerId);
      } catch {
        /* pointer capture is best-effort; pointer events still bubble while over the track */
      }

      if (grab.movedThumb) {
        writeDraggedThumb(grab.thumbOffset);
        seekImmediately(scrollTopForThumbOffset(grab.thumbOffset, metrics));
      }
      schedule();
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!drag || event.pointerId !== drag.pointerId) return;
      if (event.pointerType === "mouse" && !(event.buttons & 1)) {
        finishDrag();
        return;
      }

      if (!drag.moved) {
        const dx = event.clientX - drag.startX;
        const dy = event.clientY - drag.startY;
        if (dx * dx + dy * dy > CLICK_SLOP * CLICK_SLOP) drag.moved = true;
      }

      const rect = track.getBoundingClientRect();
      const metrics = readMetrics(rect.height);
      if (!metrics.scrollable) return;

      const pointerY = clamp(event.clientY - rect.top, 0, rect.height);
      const thumbOffset = clamp(pointerY - drag.grabOffset, 0, metrics.thumbRange);
      writeDraggedThumb(thumbOffset);
      seekImmediately(scrollTopForThumbOffset(thumbOffset, metrics));
      schedule();
    };

    const finishDrag = () => {
      if (!drag) return;
      drag = null;
      root.dataset.dragging = "false";
      document.documentElement.classList.remove(DRAGGING_CLASS);
      releaseLenis();
      lastTop = window.scrollY;
      schedule();
    };

    const hideBuddy = () => {
      window.clearTimeout(returnTimer);
      root.dataset.buddy = "hidden";
      returnTimer = window.setTimeout(() => {
        returnTimer = 0;
        root.dataset.buddy = "visible";
      }, HIDE_RETURN_MS);
    };

    const onPointerUp = (event: PointerEvent) => {
      if (!drag || event.pointerId !== drag.pointerId) return;
      const clickedBuddy =
        drag.startedOnBuddy && !drag.moved && event.type === "pointerup";
      finishDrag();
      if (clickedBuddy) hideBuddy();
    };

    const onLostPointerCapture = (event: PointerEvent) => {
      if (!drag || event.pointerId !== drag.pointerId) return;
      finishDrag();
    };

    const onBlur = () => finishDrag();

    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    window.addEventListener("blur", onBlur);
    track.addEventListener("pointerdown", onPointerDown);
    track.addEventListener("pointermove", onPointerMove);
    track.addEventListener("pointerup", onPointerUp);
    track.addEventListener("pointercancel", onPointerUp);
    track.addEventListener("lostpointercapture", onLostPointerCapture);

    // Accordion swaps, lazy images, font swaps and viewport chrome all change
    // the scroll range; watch the document boxes rather than polling.
    const resizeObserver =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(schedule);
    resizeObserver?.observe(document.documentElement);
    resizeObserver?.observe(document.body);

    if (document.fonts?.ready) {
      void document.fonts.ready.then(schedule);
    }

    schedule();

    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(idleTimer);
      window.clearTimeout(returnTimer);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("blur", onBlur);
      track.removeEventListener("pointerdown", onPointerDown);
      track.removeEventListener("pointermove", onPointerMove);
      track.removeEventListener("pointerup", onPointerUp);
      track.removeEventListener("pointercancel", onPointerUp);
      track.removeEventListener("lostpointercapture", onLostPointerCapture);
      resizeObserver?.disconnect();
      document.documentElement.classList.remove(DRAGGING_CLASS);
      releaseLenis();
      drag = null;
    };
  }, [active, mounted, lenisRef]);

  if (!mounted || !active) return null;

  return createPortal(
    <div
      ref={rootRef}
      className="scroll-mascot"
      data-scrollable="false"
      data-scrolling="false"
      data-dragging="false"
      data-buddy="visible"
      data-dir="down"
      aria-hidden="true"
    >
      <div ref={trackRef} className="scroll-mascot__track">
        <div ref={thumbRef} className="scroll-mascot__thumb">
          <div className="scroll-mascot__buddy">
            <div className="scroll-mascot__bob">
              <MascotArt />
            </div>
          </div>
          <span className="scroll-mascot__pill" />
        </div>
      </div>
    </div>,
    document.body,
  );
}
