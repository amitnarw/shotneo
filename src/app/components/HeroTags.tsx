/**
 * Hero tag stage — the two sticker tags riding the fan seam.
 *
 * One persistent stage with two "slots" (left / right) and a shared FX layer
 * (spark/trail flight, selection box, ghost, confetti, rings, seal). A small
 * GSAP director plays an upgraded set of scenes — changing each slot's form
 * (pill, bare cursor, mascot bubble, mini CTA), copy, tone, glyph and
 * decoration over time with multi-beat choreography — while the outer
 * pointer/scroll/proximity/idle layers stay continuous underneath.
 *
 * Everything here is decorative (aria-hidden, pointer-events: none). Scenes
 * are content-only config; motion lives in the effect below (GSAP is loaded
 * only after mount, returns early under reduced motion, and pauses when the
 * hero is offscreen or the tab is hidden). The dev-only scene picker reads
 * and dispatches window events so it can freeze / replay a scene without
 * re-rendering the stage.
 */

import { useEffect, useRef, useState } from "react";
import { StickerGlyph, type StickerGlyphName } from "./Sticker";

type HeroTagSide = "left" | "right";
type HeroTagTone = "raw" | "ready" | "lime";
type HeroTagForm = "pill" | "cursor" | "mascot" | "cta";
type HeroTagDecor = "cursor" | "leader" | "none";
type HeroTagGlyph = Extract<StickerGlyphName, "poster" | "check" | "bolt" | "spark">;
type HeroTagAvatar = "cloud" | "robot" | "blob";

export type HeroTagStyle = "ticket" | "marker" | "shipping" | "glass";

/** Four interchangeable tag skins, switchable from the dev-only lab. */
export const HERO_TAG_STYLES: readonly { id: HeroTagStyle; name: string }[] = [
  { id: "ticket", name: "Ticket" },
  { id: "marker", name: "Marker" },
  { id: "shipping", name: "Shipping" },
  { id: "glass", name: "Glass" },
];

export const DEFAULT_HERO_TAG_STYLE: HeroTagStyle = "marker";

function isHeroTagStyle(value: unknown): value is HeroTagStyle {
  return typeof value === "string" && HERO_TAG_STYLES.some((style) => style.id === value);
}

export type HeroTagSceneId =
  | "click"
  | "chips"
  | "story"
  | "drag-pop"
  | "underline"
  | "chase"
  | "lean-in"
  | "cursors"
  | "mascot"
  | "mini-cta";

interface SideDef {
  form: HeroTagForm;
  tone?: HeroTagTone;
  glyph?: HeroTagGlyph;
  label?: string;
  decor?: HeroTagDecor;
  underline?: boolean;
  avatar?: HeroTagAvatar;
}

interface SceneVariant {
  left?: Partial<SideDef>;
  right?: Partial<SideDef>;
  swap?: { leftAfter: string; rightAfter: string };
}

interface SceneDef {
  id: HeroTagSceneId;
  key: string;
  name: string;
  dwell: number;
  left: SideDef;
  right: SideDef;
  swap?: { leftAfter: string; rightAfter: string };
}

interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

interface SceneGeo {
  layerW: number;
  layerH: number;
  leftTag: Box;
  rightTag: Box;
  leftPill: Box;
  rightPill: Box;
  leftCta: Box;
  leftCtaIcon: Box;
}

export const HERO_TAG_SCENES: readonly SceneDef[] = [
  {
    id: "click",
    key: "1",
    name: "Peel + slap",
    dwell: 7.0,
    left: { form: "pill", tone: "raw", glyph: "poster", label: "Raw screenshot", decor: "cursor" },
    right: { form: "pill", tone: "ready", glyph: "check", label: "Store-ready", decor: "cursor" },
  },
  {
    id: "chips",
    key: "2",
    name: "Leaders",
    dwell: 6.8,
    left: { form: "pill", tone: "raw", glyph: "poster", label: "Raw screenshot", decor: "leader" },
    right: { form: "pill", tone: "ready", glyph: "check", label: "Store-ready", decor: "leader" },
  },
  {
    id: "story",
    key: "3",
    name: "Stamp slam",
    dwell: 7.6,
    left: { form: "pill", tone: "raw", glyph: "poster", label: "Raw screenshot", decor: "cursor" },
    right: { form: "pill", tone: "ready", glyph: "check", label: "Store-ready", decor: "cursor" },
  },
  {
    id: "drag-pop",
    key: "4",
    name: "Drag + flip",
    dwell: 7.2,
    left: { form: "pill", tone: "raw", glyph: "poster", label: 'iPhone 6.9"', decor: "cursor" },
    right: { form: "pill", tone: "ready", glyph: "check", label: "Every size", decor: "cursor" },
  },
  {
    id: "underline",
    key: "5",
    name: "Ink write-on",
    dwell: 7.4,
    left: { form: "pill", tone: "raw", glyph: "bolt", label: "Clean crop", decor: "none", underline: true },
    right: { form: "pill", tone: "lime", glyph: "check", label: "Every size", decor: "none", underline: true },
  },
  {
    id: "chase",
    key: "6",
    name: "Comet chase",
    dwell: 7.8,
    left: { form: "pill", tone: "raw", glyph: "poster", label: "Screenshots", decor: "none" },
    right: { form: "pill", tone: "lime", glyph: "check", label: "One ZIP", decor: "none" },
    swap: { leftAfter: "Every size", rightAfter: "Store-ready" },
  },
  {
    id: "lean-in",
    key: "7",
    name: "Orbit swap",
    dwell: 7.6,
    left: { form: "pill", tone: "raw", glyph: "poster", label: "Raw screenshot", decor: "none" },
    right: { form: "pill", tone: "ready", glyph: "check", label: "Store-ready", decor: "none" },
  },
  {
    id: "cursors",
    key: "8",
    name: "Selection",
    dwell: 7.4,
    left: { form: "cursor", decor: "cursor" },
    right: { form: "cursor", decor: "cursor" },
  },
  {
    id: "mascot",
    key: "9",
    name: "Mascot",
    dwell: 7.4,
    left: { form: "mascot", avatar: "robot", label: "Nice shot!" },
    right: { form: "pill", tone: "ready", glyph: "check", label: "Store-ready", decor: "cursor" },
  },
  {
    id: "mini-cta",
    key: "0",
    name: "Checkout CTA",
    dwell: 7.6,
    left: { form: "cta", tone: "lime", label: "Make screenshots", decor: "cursor" },
    right: { form: "pill", tone: "lime", glyph: "check", label: "One ZIP", decor: "none" },
  },
];

/** Copy / mascot variations cycled on repeat visits of the same scene. */
const SCENE_VARIANTS: Partial<Record<HeroTagSceneId, SceneVariant[]>> = {
  underline: [
    {
      left: { tone: "raw", glyph: "bolt", label: "Clean crop" },
      right: { tone: "lime", glyph: "check", label: "Every size" },
    },
    {
      left: { tone: "raw", glyph: "spark", label: "Retina shots" },
      right: { tone: "ready", glyph: "check", label: "Google Play" },
    },
    {
      left: { tone: "ready", glyph: "poster", label: 'iPhone 6.9"' },
      right: { tone: "lime", glyph: "bolt", label: "One ZIP" },
    },
  ],
  chase: [
    {
      left: { tone: "raw", glyph: "poster", label: "Screenshots" },
      right: { tone: "lime", glyph: "check", label: "One ZIP" },
      swap: { leftAfter: "Every size", rightAfter: "Store-ready" },
    },
    {
      left: { tone: "raw", glyph: "bolt", label: "Raw shots" },
      right: { tone: "ready", glyph: "check", label: "One ZIP" },
      swap: { leftAfter: "All sizes", rightAfter: "Ready to ship" },
    },
    {
      left: { tone: "raw", glyph: "poster", label: "Crop" },
      right: { tone: "lime", glyph: "spark", label: "Export" },
      swap: { leftAfter: "Clean shots", rightAfter: "One ZIP" },
    },
  ],
  mascot: [
    { left: { avatar: "robot", label: "Nice shot!" } },
    { left: { avatar: "cloud", label: "Ready to ship!" } },
    { left: { avatar: "blob", label: "Looking good!" } },
  ],
};

const AVATAR_SRC: Record<HeroTagAvatar, string> = {
  cloud: "/landing/fan/pop-01.webp",
  robot: "/landing/fan/bubble-01.webp",
  blob: "/landing/fan/bold-01.webp",
};

function resolveScene(base: SceneDef, visit: number): SceneDef {
  const variants = SCENE_VARIANTS[base.id];
  if (!variants || variants.length === 0) return base;
  const variant = variants[visit % variants.length]!;
  return {
    ...base,
    left: { ...base.left, ...variant.left },
    right: { ...base.right, ...variant.right },
    swap: variant.swap ?? base.swap,
  };
}

/** Classic pointer arrow: cream fill, ink outline, standard up-left tip. */
function CursorArrow({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        d="M4.6 2.6 4.6 19.1 8.9 15.1 11.8 21.7 14.6 20.4 11.7 13.9 17.9 13.9Z"
        fill="#fffdf8"
        stroke="#171410"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Hand-drawn marker swash: layered chisel-tip passes roughened by the SVG
 *  filter defined once in the stage. Stretched to each tag's measured width. */
function MarkerSwash() {
  return (
    <span className="hero-tag-marker" aria-hidden="true">
      <svg
        viewBox="0 0 120 32"
        preserveAspectRatio="none"
        aria-hidden="true"
        focusable="false"
      >
        <path
          className="hero-tag-marker-pass hero-tag-marker-pass--a"
          d="M2.5 7.5 C 15 3.5, 32 4.5, 49 5.6 C 67 6.6, 86 3.2, 108 4.8 C 114 5.2, 118 8.4, 118.5 13.8 C 119 19.2, 117.6 24.2, 114.8 27.2 C 101 29.4, 84 27.8, 65 28.8 C 45 29.8, 24 30.4, 7.2 27.6 C 2.8 23.2, 1.2 16.8, 1.8 11.4 C 2 9.4, 2.2 8.4, 2.5 7.5 Z"
        />
        <path
          className="hero-tag-marker-pass hero-tag-marker-pass--b"
          d="M1.2 10.2 C 17 6.4, 35 8.4, 56 7.4 C 78 6.4, 97 4.6, 114.4 6.8 C 118.2 9.4, 119.4 13.4, 118 17 C 116 20.6, 115.6 23.6, 112.6 25.8 C 95 23.4, 74 25.4, 52 25 C 34 24.8, 18 27.2, 4.6 24.4 C 1.2 20.2, 0.4 14.8, 1.2 10.2 Z"
        />
        <path
          className="hero-tag-marker-pass hero-tag-marker-pass--c"
          d="M7 9.6 C 22 7.2, 40 8.2, 58 7.4 C 80 6.4, 99 5.6, 113.6 7.8 C 112 9.6, 109.6 11.6, 106.8 12.4 C 90 10.6, 70 11.8, 51 11.2 C 35 10.8, 20 12.6, 8.4 13.2 Z"
        />
        <path
          className="hero-tag-marker-pass hero-tag-marker-pass--d"
          d="M111 6.8 C 115.4 5.2, 119.6 6.2, 121 9.4 C 121.6 13.6, 120.8 18.8, 118.4 22.6 C 116.4 22.4, 115.2 20.8, 115.6 18.4 C 116.6 14.6, 116.4 10.8, 111 9.2 Z"
        />
      </svg>
    </span>
  );
}

/** Static initial state mirrors scene 1 (click) for SSR / reduced motion. */
function TagSlot({ side }: { side: HeroTagSide }) {
  const initial =
    side === "left"
      ? { tone: "raw", glyph: "poster", label: "Raw screenshot" }
      : { tone: "ready", glyph: "check", label: "Store-ready" };
  return (
    <span
      className={`hero-tag hero-tag--${side}`}
      data-form="pill"
      data-tone={initial.tone}
      data-glyph={initial.glyph}
      data-decor="cursor"
      data-underline="false"
      data-cta="idle"
      data-avatar="robot"
      aria-hidden="true"
    >
      <span className="hero-tag-scroll">
        <span className="hero-tag-intro">
          <span className="hero-tag-prox">
            <span className="hero-tag-float">
              {/* Form: sticker pill (label + glyph chip + optional leader). */}
              <span className="hero-tag-actor hero-tag-actor--pill">
                <span className="hero-tag-pill">
                  <MarkerSwash />
                  <span className="hero-tag-chip">
                    <StickerGlyph name="poster" className="hero-tag-glyph hero-tag-glyph--poster" />
                    <StickerGlyph name="check" className="hero-tag-glyph hero-tag-glyph--check" />
                    <StickerGlyph name="bolt" className="hero-tag-glyph hero-tag-glyph--bolt" />
                    <StickerGlyph name="spark" className="hero-tag-glyph hero-tag-glyph--spark" />
                  </span>
                  <span className="hero-tag-label">{initial.label}</span>
                  <svg
                    className="hero-tag-leader"
                    viewBox="0 0 46 40"
                    aria-hidden="true"
                    focusable="false"
                  >
                    <path
                      className="hero-tag-leader-line"
                      d="M10 2 C 12 16, 22 27, 36 33"
                      pathLength={1}
                    />
                    <circle className="hero-tag-leader-dot" cx="37" cy="33.5" r="3.2" />
                  </svg>
                </span>
              </span>

              {/* Form: bare cursor (no pill). */}
              <span className="hero-tag-actor hero-tag-actor--cursor">
                <span className="hero-tag-bare" />
              </span>

              {/* Form: 3D mascot + speech bubble (character cropped from the posters). */}
              <span className="hero-tag-actor hero-tag-actor--mascot">
                <span className="hero-tag-mascot-pic">
                  <img
                    src={AVATAR_SRC.robot}
                    width={1000}
                    height={1500}
                    alt=""
                    loading="eager"
                    decoding="async"
                  />
                </span>
                <span className="hero-tag-bubble">
                  <span className="hero-tag-bubble-label" />
                </span>
              </span>

              {/* Form: mini CTA button. */}
              <span className="hero-tag-actor hero-tag-actor--cta">
                <span className="hero-tag-cta">
                  <MarkerSwash />
                  <span className="hero-tag-cta-label" />
                  <span className="hero-tag-cta-icon">
                    <span className="hero-tag-cta-icon-idle">
                      <StickerGlyph name="arrow-right" />
                    </span>
                    <span className="hero-tag-cta-icon-done">
                      <StickerGlyph name="check" />
                    </span>
                  </span>
                </span>
              </span>

              {/* Shared decorations. */}
              <span className="hero-tag-squiggle">
                <svg
                  viewBox="0 0 120 12"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                  focusable="false"
                >
                  <path
                    className="hero-tag-squiggle-line"
                    d="M2 7 C 14 1, 22 11, 34 6 S 54 2, 66 7 S 88 11, 102 5 S 114 3, 118 6"
                    pathLength={1}
                  />
                </svg>
              </span>
              <CursorArrow className="hero-tag-cursor" />
              <span className="hero-tag-ripple" />
              <span className="hero-tag-burst">
                <StickerGlyph name="spark" className="hero-tag-burst-a" />
                <StickerGlyph name="spark" className="hero-tag-burst-b" />
                <StickerGlyph name="spark" className="hero-tag-burst-c" />
              </span>
            </span>
          </span>
        </span>
      </span>
    </span>
  );
}

export default function HeroTags() {
  const layerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;
    const params = new URLSearchParams(window.location.search);
    const styleParam = params.get("heroTagStyle");
    if (isHeroTagStyle(styleParam)) layer.dataset.style = styleParam;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const hero = layer.closest<HTMLElement>(".hero-ref");
    if (!hero) return;

    let cancelled = false;
    let cleanup: (() => void) | undefined;

    void (async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger"),
      ]);
      if (cancelled || !layerRef.current) return;
      gsap.registerPlugin(ScrollTrigger);

      const must = <T extends Element>(rootEl: ParentNode, selector: string): T => {
        const el = rootEl.querySelector(selector);
        if (!el) throw new Error(`HeroTags: missing ${selector}`);
        return el as T;
      };

      type TagParts = {
        tag: HTMLElement;
        intro: HTMLElement;
        float: HTMLElement;
        pill: HTMLElement;
        markerSwash: HTMLElement;
        chip: HTMLElement;
        label: HTMLElement;
        leaderLine: SVGPathElement;
        leaderDot: SVGCircleElement;
        squiggle: HTMLElement;
        squiggleLine: SVGPathElement;
        cursor: HTMLElement;
        ripple: HTMLElement;
        burst: HTMLElement;
        bubble: HTMLElement;
        bubbleLabel: HTMLElement;
        mascotImg: HTMLImageElement;
        ctaBtn: HTMLElement;
        ctaMarkerSwash: HTMLElement;
        ctaLabel: HTMLElement;
        ctaIcon: HTMLElement;
      };

      const readTag = (side: HeroTagSide): TagParts => {
        const tag = must<HTMLElement>(layer, `.hero-tag--${side}`);
        return {
          tag,
          intro: must<HTMLElement>(tag, ".hero-tag-intro"),
          float: must<HTMLElement>(tag, ".hero-tag-float"),
          pill: must<HTMLElement>(tag, ".hero-tag-pill"),
          markerSwash: must<HTMLElement>(tag, ".hero-tag-pill > .hero-tag-marker"),
          chip: must<HTMLElement>(tag, ".hero-tag-chip"),
          label: must<HTMLElement>(tag, ".hero-tag-label"),
          leaderLine: must<SVGPathElement>(tag, ".hero-tag-leader-line"),
          leaderDot: must<SVGCircleElement>(tag, ".hero-tag-leader-dot"),
          squiggle: must<HTMLElement>(tag, ".hero-tag-squiggle"),
          squiggleLine: must<SVGPathElement>(tag, ".hero-tag-squiggle-line"),
          cursor: must<HTMLElement>(tag, ".hero-tag-cursor"),
          ripple: must<HTMLElement>(tag, ".hero-tag-ripple"),
          burst: must<HTMLElement>(tag, ".hero-tag-burst"),
          bubble: must<HTMLElement>(tag, ".hero-tag-bubble"),
          bubbleLabel: must<HTMLElement>(tag, ".hero-tag-bubble-label"),
          mascotImg: must<HTMLImageElement>(tag, ".hero-tag-mascot-pic img"),
          ctaBtn: must<HTMLElement>(tag, ".hero-tag-cta"),
          ctaMarkerSwash: must<HTMLElement>(tag, ".hero-tag-cta > .hero-tag-marker"),
          ctaLabel: must<HTMLElement>(tag, ".hero-tag-cta-label"),
          ctaIcon: must<HTMLElement>(tag, ".hero-tag-cta-icon"),
        };
      };

      const L = readTag("left");
      const R = readTag("right");
      const tags = [L, R] as const;

      const flight = must<HTMLElement>(layer, ".hero-tag-flight");
      const marquee = must<HTMLElement>(layer, ".hero-tag-selectbox");
      const seal = must<HTMLElement>(layer, ".hero-tag-seal");
      const trailLine = must<SVGPathElement>(layer, ".hero-tag-trail-line");
      const ghost = must<HTMLElement>(layer, ".hero-tag-ghost");
      const ghostLabel = must<HTMLElement>(layer, ".hero-tag-ghost-label");
      const ctaProgress = must<HTMLElement>(layer, ".hero-tag-cta-progress");
      const rings = Array.from(layer.querySelectorAll<HTMLElement>(".hero-tag-ring"));
      const confetti = Array.from(layer.querySelectorAll<HTMLElement>(".hero-tag-confetti i"));
      const handles = Array.from(layer.querySelectorAll<HTMLElement>(".hero-tag-handle"));

      const scenes = HERO_TAG_SCENES;
      const params = new URLSearchParams(window.location.search);
      const rawQuery = params.get("heroTagScene");
      let frozen: string | null = scenes.some((scene) => scene.id === rawQuery) ? rawQuery : null;
      let currentIndex = frozen ? scenes.findIndex((scene) => scene.id === frozen) : 0;
      const visits: Partial<Record<HeroTagSceneId, number>> = {};

      let currentTl: ReturnType<typeof gsap.timeline> | null = null;
      let pendingCall: ReturnType<typeof gsap.delayedCall> | null = null;
      const idleTweens: Array<ReturnType<typeof gsap.to>> = [];
      let heroVisible = true;
      let tagObserver: IntersectionObserver | undefined;

      const applyPause = () => {
        const paused = !heroVisible || document.hidden;
        for (const tween of idleTweens) tween.paused(paused);
        currentTl?.paused(paused);
        pendingCall?.paused(paused);
      };

      const applySide = (side: HeroTagSide, parts: TagParts, def: SideDef) => {
        const resolvedTone = def.tone ?? (side === "left" ? "raw" : "ready");
        parts.tag.dataset.form = def.form;
        parts.tag.dataset.tone = resolvedTone;
        parts.tag.dataset.glyph = def.glyph ?? "poster";
        parts.tag.dataset.decor = def.decor ?? "none";
        parts.tag.dataset.underline = def.underline ? "true" : "false";
        parts.tag.dataset.cta = "idle";
        if (def.avatar) {
          parts.tag.dataset.avatar = def.avatar;
          parts.mascotImg.src = AVATAR_SRC[def.avatar];
        }
        if (def.label !== undefined) {
          if (def.form === "mascot") parts.bubbleLabel.textContent = def.label;
          else if (def.form === "cta") parts.ctaLabel.textContent = def.label;
          else if (def.form === "pill") parts.label.textContent = def.label;
        }
      };

      const resetTag = (parts: TagParts) => {
        gsap.set(parts.intro, {
          opacity: 1,
          x: 0,
          y: 0,
          rotation: 0,
          rotationX: 0,
          rotationY: 0,
          scale: 1,
          scaleX: 1,
          scaleY: 1,
        });
        gsap.set(parts.pill, {
          x: 0,
          y: 0,
          rotation: 0,
          rotationX: 0,
          rotationY: 0,
          scale: 1,
          scaleX: 1,
          scaleY: 1,
          skewX: 0,
        });
        parts.pill.style.width = "";
        gsap.set(parts.ctaBtn, {
          x: 0,
          y: 0,
          rotation: 0,
          rotationX: 0,
          rotationY: 0,
          scale: 1,
          scaleX: 1,
          scaleY: 1,
        });
        parts.ctaBtn.style.width = "";
        gsap.set([parts.label, parts.ctaLabel, parts.bubbleLabel], {
          clearProps: "transform,opacity,filter",
        });
        gsap.set(parts.ctaIcon, { rotation: 0 });
        gsap.set(parts.cursor, { opacity: 0, x: 0, y: 0, scale: 1, rotation: 0 });
        gsap.set(parts.ripple, { opacity: 0, scale: 0.2 });
        gsap.set(parts.burst, { opacity: 0, scale: 0.2, rotation: 0 });
        gsap.set(parts.leaderLine, { strokeDashoffset: 1 });
        gsap.set(parts.leaderDot, { scale: 0, svgOrigin: "37 33.5" });
        gsap.set(parts.squiggle, { opacity: 0 });
        gsap.set(parts.squiggleLine, { strokeDashoffset: 1 });
        gsap.set(parts.chip, { scale: 1, rotation: 0 });
        gsap.set(parts.bubble, { scale: 1, opacity: 1 });
        gsap.set([parts.markerSwash, parts.ctaMarkerSwash], {
          clipPath: "inset(0 100% 0 0)",
          scaleX: 1,
          skewX: 0,
        });
      };

      const resetFx = () => {
        gsap.set(flight, { opacity: 0, x: 0, y: 0, scale: 0.4, rotation: 0 });
        gsap.set(marquee, { opacity: 0, width: 0, x: 0, y: 0, rotation: 0, scaleY: 1 });
        gsap.set(seal, { opacity: 0, x: 0, y: 0, scale: 0.2, rotation: -20 });
        trailLine.style.opacity = "0";
        trailLine.style.strokeDashoffset = "1";
        trailLine.style.stroke = "";
        trailLine.style.strokeWidth = "";
        trailLine.setAttribute("d", "");
        gsap.set(ghost, { opacity: 0, x: 0, y: 0, scale: 1, rotation: 0 });
        ghostLabel.textContent = "";
        gsap.set(ctaProgress, { opacity: 0, x: 0, y: 0, scale: 0.4, rotation: 0 });
        for (const ring of rings) gsap.set(ring, { opacity: 0, x: 0, y: 0, scale: 0.3 });
        for (const piece of confetti) gsap.set(piece, { opacity: 0, x: 0, y: 0, scale: 1, rotation: 0 });
        for (const handle of handles) gsap.set(handle, { opacity: 0, scale: 0 });
      };

      const layerBox = () => {
        const base = layer.getBoundingClientRect();
        return {
          width: base.width,
          height: base.height,
          of: (el: Element) => {
            const r = el.getBoundingClientRect();
            return {
              left: r.left - base.left,
              top: r.top - base.top,
              right: r.right - base.left,
              bottom: r.bottom - base.top,
              width: r.width,
              height: r.height,
            };
          },
        };
      };

      const measureWith = (container: HTMLElement, labelEl: HTMLElement, next: string) => {
        const prev = labelEl.textContent;
        labelEl.textContent = next;
        const width = container.offsetWidth;
        labelEl.textContent = prev;
        return width;
      };

      const splitChars = (el: HTMLElement) => {
        const text = el.textContent ?? "";
        el.textContent = "";
        const chars: HTMLElement[] = [];
        for (const part of text.split(/(\s+)/)) {
          if (!part) continue;
          if (/^\s+$/.test(part)) {
            el.appendChild(document.createTextNode(part));
            continue;
          }
          for (const ch of Array.from(part)) {
            const span = document.createElement("span");
            span.className = "hero-tag-char";
            span.textContent = ch;
            el.appendChild(span);
            chars.push(span);
          }
        }
        return chars;
      };

      const drawSwash = (
        tl: ReturnType<typeof gsap.timeline>,
        el: HTMLElement,
        at: number,
        dur = 0.5,
      ) => {
        tl.fromTo(
          el,
          { clipPath: "inset(0 100% 0 0)", skewX: -4 },
          {
            clipPath: "inset(0 0% 0 0)",
            skewX: 0,
            duration: dur,
            ease: "power2.inOut",
            immediateRender: false,
          },
          at,
        );
      };

      const revealPeel = (
        tl: ReturnType<typeof gsap.timeline>,
        p: TagParts,
        at: number,
        dir: number,
      ) => {
        tl.fromTo(
          p.intro,
          {
            opacity: 0,
            y: 28,
            scale: 0.72,
            rotationX: -32,
            rotationY: dir * 34,
            transformPerspective: 700,
          },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            rotationX: 0,
            rotationY: 0,
            duration: 0.8,
            ease: "back.out(1.7)",
            immediateRender: false,
          },
          at,
        );
      };

      const ringPop = (
        tl: ReturnType<typeof gsap.timeline>,
        cx: number,
        cy: number,
        at: number,
        offset = 0,
        n = 2,
      ) => {
        for (let i = 0; i < n; i += 1) {
          const ring = rings[(offset + i) % rings.length]!;
          const start = at + i * 0.11;
          tl.set(ring, { x: cx - 21, y: cy - 21 }, start).fromTo(
            ring,
            { scale: 0.32, opacity: 0.92 },
            { scale: 2.5 + i * 0.35, opacity: 0, duration: 0.72, ease: "power2.out" },
            start,
          );
        }
      };

      const confettiBurst = (
        tl: ReturnType<typeof gsap.timeline>,
        cx: number,
        cy: number,
        at: number,
        offset = 0,
        count = 12,
      ) => {
        for (let i = 0; i < count; i += 1) {
          const piece = confetti[(offset + i) % confetti.length]!;
          const angle = -Math.PI * 0.95 + (Math.PI * 1.9 * (i + 0.5)) / count;
          const dist = 68 + ((i * 53) % 58);
          const dx = Math.cos(angle) * dist;
          const dy = Math.sin(angle) * dist;
          const rot = (((i * 97) % 300) + 60) * (i % 2 === 0 ? 1 : -1);
          const dur = 0.72 + ((i * 29) % 26) / 100;
          tl.set(
            piece,
            {
              x: cx,
              y: cy,
              scale: 0.55 + ((i * 17) % 7) / 10,
              rotation: 0,
              opacity: 1,
            },
            at,
          )
            .to(
              piece,
              { x: cx + dx, y: cy + dy, rotation: rot, duration: dur, ease: "power2.out" },
              at,
            )
            .to(
              piece,
              { y: cy + dy + 52, opacity: 0, duration: dur * 0.55, ease: "power1.in" },
              at + dur * 0.45,
            );
        }
      };

      const shakeStage = (
        tl: ReturnType<typeof gsap.timeline>,
        at: number,
        strength = 4,
      ) => {
        tl.to(
          [L.intro, R.intro],
          {
            keyframes: [
              { x: -strength, y: strength * 0.35, duration: 0.07 },
              { x: strength * 0.8, y: -strength * 0.3, duration: 0.08 },
              { x: -strength * 0.45, y: strength * 0.18, duration: 0.08 },
              { x: 0, y: 0, duration: 0.12 },
            ],
            ease: "power1.out",
          },
          at,
        );
      };

      const rollLabel = (
        tl: ReturnType<typeof gsap.timeline>,
        container: HTMLElement,
        labelEl: HTMLElement,
        words: string[],
        at: number,
        step = 0.28,
      ) => {
        let t = at;
        for (const word of words) {
          const targetW = measureWith(container, labelEl, word);
          tl.to(
            labelEl,
            { y: -12, opacity: 0, skewX: -8, filter: "blur(3px)", duration: step * 0.42, ease: "power2.in" },
            t,
          )
            .to(container, { width: targetW, duration: step * 0.72, ease: "back.out(1.8)" }, t + step * 0.36)
            .call(
              () => {
                labelEl.textContent = word;
              },
              [],
              t + step * 0.42,
            )
            .fromTo(
              labelEl,
              { y: 14, opacity: 0, skewX: 8, filter: "blur(3px)" },
              {
                y: 0,
                opacity: 1,
                skewX: 0,
                filter: "blur(0px)",
                duration: step * 0.66,
                ease: "back.out(2.2)",
                immediateRender: false,
              },
              t + step * 0.46,
            );
          t += step;
        }
        tl.set(container, { clearProps: "width" }, t + 0.04);
        tl.set(labelEl, { clearProps: "filter,skewX" }, t + 0.04);
      };

      const drawTrail = (
        tl: ReturnType<typeof gsap.timeline>,
        d: string,
        at: number,
        dur: number,
        stroke: string,
        fadeAt?: number,
      ) => {
        trailLine.setAttribute("d", d);
        trailLine.style.stroke = stroke;
        tl.set(trailLine, { opacity: 1, strokeDashoffset: 1 }, at).to(
          trailLine,
          { strokeDashoffset: 0, duration: dur, ease: "power1.inOut" },
          at,
        );
        tl.to(
          trailLine,
          { opacity: 0, duration: 0.32, ease: "power1.in" },
          fadeAt ?? at + dur + 0.16,
        );
      };

      const flyArc = (
        tl: ReturnType<typeof gsap.timeline>,
        x0: number,
        y0: number,
        x1: number,
        y1: number,
        lift: number,
        at: number,
        dur: number,
        stroke = "#c9ef5b",
      ) => {
        const cx = (x0 + x1) / 2;
        const cy = Math.min(y0, y1) - lift;
        drawTrail(tl, `M ${x0} ${y0} Q ${cx} ${cy} ${x1} ${y1}`, at, dur, stroke, at + dur + 0.14);
        tl.set(flight, { opacity: 1, scale: 0.55, rotation: 0 }, at);
        const prog = { t: 0 };
        tl.to(
          prog,
          {
            t: 1,
            duration: dur,
            ease: "power1.inOut",
            onUpdate: () => {
              const t = prog.t;
              const u = 1 - t;
              const x = u * u * x0 + 2 * u * t * cx + t * t * x1;
              const y = u * u * y0 + 2 * u * t * cy + t * t * y1;
              gsap.set(flight, {
                x: x - 10,
                y: y - 10,
                rotation: t * 220,
                scale: 0.55 + Math.sin(t * Math.PI) * 0.65,
              });
            },
          },
          at,
        ).set(flight, { opacity: 0 }, at + dur);
      };

      const cursorIn = (
        tl: ReturnType<typeof gsap.timeline>,
        p: TagParts,
        at: number,
        fromX = -10,
        fromY = -8,
      ) => {
        tl.fromTo(
          p.cursor,
          { x: fromX, y: fromY, opacity: 0 },
          { x: 0, y: 0, opacity: 1, duration: 0.38, ease: "power3.out", immediateRender: false },
          at,
        );
      };

      const clickBeat = (
        tl: ReturnType<typeof gsap.timeline>,
        p: TagParts,
        at: number,
      ) => {
        tl.to(p.cursor, { scale: 0.88, duration: 0.09, ease: "power2.in" }, at)
          .to(p.cursor, { scale: 1, duration: 0.24, ease: "back.out(2.4)" }, at + 0.11)
          .fromTo(
            p.ripple,
            { scale: 0.2, opacity: 0.85 },
            { scale: 1.8, opacity: 0, duration: 0.5, ease: "power2.out", immediateRender: false },
            at + 0.02,
          );
      };

      const popBurst = (
        tl: ReturnType<typeof gsap.timeline>,
        p: TagParts,
        at: number,
        dir = 1,
      ) => {
        tl.fromTo(
          p.burst,
          { scale: 0.2, opacity: 0, rotation: -25 * dir },
          { scale: 1, opacity: 1, rotation: 0, duration: 0.24, ease: "back.out(2)", immediateRender: false },
          at,
        ).to(p.burst, { scale: 0.7, opacity: 0, duration: 0.28, ease: "power1.in" }, at + 0.28);
      };

      const buildScene = (def: SceneDef, geo: SceneGeo, delay: number) => {
        const tl = gsap.timeline({ delay, defaults: { ease: "power2.out" } });
        const cxL = geo.leftPill.left + geo.leftPill.width / 2;
        const cyL = geo.leftPill.top + geo.leftPill.height / 2;
        const cxR = geo.rightPill.left + geo.rightPill.width / 2;
        const cyR = geo.rightPill.top + geo.rightPill.height / 2;
        const cxCta = geo.leftCta.left + geo.leftCta.width / 2;
        const cyCta = geo.leftCta.top + geo.leftCta.height / 2;
        const inkStroke = getComputedStyle(L.leaderLine).stroke || "#171410";

        switch (def.id) {
          case "click": {
            revealPeel(tl, L, 0, -1);
            revealPeel(tl, R, 0.14, 1);
            drawSwash(tl, L.markerSwash, 0.16, 0.52);
            drawSwash(tl, R.markerSwash, 0.32, 0.52);

            const lChars = splitChars(L.label);
            const rChars = splitChars(R.label);
            gsap.set(lChars, { opacity: 0, y: 8, rotation: 5, scale: 0.85 });
            gsap.set(rChars, { opacity: 0, y: 8, rotation: 5, scale: 0.85 });
            tl.to(
              lChars,
              {
                opacity: 1,
                y: 0,
                rotation: 0,
                scale: 1,
                duration: 0.3,
                stagger: 0.024,
                ease: "back.out(2.2)",
              },
              0.46,
            ).to(
              rChars,
              {
                opacity: 1,
                y: 0,
                rotation: 0,
                scale: 1,
                duration: 0.3,
                stagger: 0.024,
                ease: "back.out(2.2)",
              },
              0.62,
            );

            cursorIn(tl, L, 0.78);
            cursorIn(tl, R, 0.92);
            const hitL = 1.36;
            const hitR = 1.62;

            clickBeat(tl, L, hitL);
            tl.to(L.pill, { scaleY: 0.84, scaleX: 1.1, duration: 0.08, ease: "power3.in" }, hitL)
              .to(L.pill, { scaleY: 1, scaleX: 1, duration: 0.55, ease: "back.out(3.2)" }, hitL + 0.09)
              .to(L.chip, { rotation: 16, scale: 1.3, duration: 0.14, ease: "back.out(2)" }, hitL + 0.05)
              .to(L.chip, { rotation: 0, scale: 1, duration: 0.4, ease: "elastic.out(1,0.5)" }, hitL + 0.19)
              .to(L.intro, { rotation: -3, duration: 0.1, ease: "power2.out" }, hitL)
              .to(L.intro, { rotation: 0, duration: 0.5, ease: "elastic.out(1,0.55)" }, hitL + 0.1);
            popBurst(tl, L, hitL + 0.02, 1);
            ringPop(tl, cxL, cyL, hitL + 0.02, 0, 2);
            confettiBurst(tl, cxL, cyL, hitL + 0.04, 0, 8);

            clickBeat(tl, R, hitR);
            tl.to(R.pill, { scaleY: 0.84, scaleX: 1.1, duration: 0.08, ease: "power3.in" }, hitR)
              .to(R.pill, { scaleY: 1, scaleX: 1, duration: 0.55, ease: "back.out(3.2)" }, hitR + 0.09)
              .to(R.chip, { rotation: -18, scale: 1.3, duration: 0.14, ease: "back.out(2)" }, hitR + 0.05)
              .to(R.chip, { rotation: 0, scale: 1, duration: 0.4, ease: "elastic.out(1,0.5)" }, hitR + 0.19)
              .to(R.intro, { rotation: 3, duration: 0.1, ease: "power2.out" }, hitR)
              .to(R.intro, { rotation: 0, duration: 0.5, ease: "elastic.out(1,0.55)" }, hitR + 0.1);
            popBurst(tl, R, hitR + 0.02, 1);
            ringPop(tl, cxR, cyR, hitR + 0.02, 3, 2);
            confettiBurst(tl, cxR, cyR, hitR + 0.04, 8, 10);
            break;
          }

          case "chips": {
            revealPeel(tl, L, 0, -1);
            revealPeel(tl, R, 0.14, 1);
            drawSwash(tl, L.markerSwash, 0.18, 0.5);
            drawSwash(tl, R.markerSwash, 0.34, 0.5);

            const lChars = splitChars(L.label);
            const rChars = splitChars(R.label);
            gsap.set(lChars, { opacity: 0, y: 7, rotation: 4, scale: 0.85 });
            gsap.set(rChars, { opacity: 0, y: 7, rotation: 4, scale: 0.85 });
            tl.to(
              lChars,
              {
                opacity: 1,
                y: 0,
                rotation: 0,
                scale: 1,
                duration: 0.28,
                stagger: 0.022,
                ease: "back.out(2.2)",
              },
              0.44,
            ).to(
              rChars,
              {
                opacity: 1,
                y: 0,
                rotation: 0,
                scale: 1,
                duration: 0.28,
                stagger: 0.022,
                ease: "back.out(2.2)",
              },
              0.6,
            );

            tl.to(L.leaderLine, { strokeDashoffset: 0, duration: 0.56, ease: "power2.inOut" }, 0.34)
              .to(
                L.leaderDot,
                { scale: 1, duration: 0.42, ease: "back.out(2.8)", svgOrigin: "37 33.5" },
                0.74,
              )
              .to(R.leaderLine, { strokeDashoffset: 0, duration: 0.56, ease: "power2.inOut" }, 0.56)
              .to(
                R.leaderDot,
                { scale: 1, duration: 0.42, ease: "back.out(2.8)", svgOrigin: "37 33.5" },
                0.96,
              )
              .to(L.chip, { scale: 1.25, duration: 0.14, ease: "back.out(2)" }, 0.78)
              .to(L.chip, { scale: 1, duration: 0.34, ease: "elastic.out(1,0.5)" }, 0.92)
              .to(R.chip, { scale: 1.25, duration: 0.14, ease: "back.out(2)" }, 1.0)
              .to(R.chip, { scale: 1, duration: 0.34, ease: "elastic.out(1,0.5)" }, 1.14);

            const anchorLy = geo.leftPill.top + geo.leftPill.height + 30.5;
            const anchorLx = geo.leftPill.left + 53;
            const anchorRx = geo.rightPill.right - 53;
            const anchorRy = geo.rightPill.top + geo.rightPill.height + 30.5;
            const dotL = 0.86;
            const dotR = 1.08;
            ringPop(tl, anchorLx, anchorLy, dotL, 0, 2);
            confettiBurst(tl, anchorLx, anchorLy, dotL + 0.02, 0, 6);
            ringPop(tl, anchorRx, anchorRy, dotR, 3, 2);
            confettiBurst(tl, anchorRx, anchorRy, dotR + 0.02, 6, 6);
            break;
          }

          case "story": {
            revealPeel(tl, L, 0, -1);
            revealPeel(tl, R, 0.14, 1);
            drawSwash(tl, L.markerSwash, 0.18, 0.5);
            drawSwash(tl, R.markerSwash, 0.32, 0.5);

            cursorIn(tl, L, 0.12);
            const hitL = 0.95;
            clickBeat(tl, L, hitL);
            tl.to(L.pill, { scaleY: 0.85, scaleX: 1.1, duration: 0.08, ease: "power3.in" }, hitL)
              .to(L.pill, { scaleY: 1, scaleX: 1, duration: 0.48, ease: "back.out(2.8)" }, hitL + 0.08);
            popBurst(tl, L, hitL + 0.02, 1);
            ringPop(tl, cxL, cyL, hitL + 0.02, 0, 2);
            confettiBurst(tl, cxL, cyL, hitL + 0.04, 0, 8);

            const launch = hitL + 0.5;
            const flyDur = 0.78;
            const arrive = launch + flyDur;
            flyArc(
              tl,
              geo.leftPill.right - 6,
              geo.leftPill.top + 8,
              geo.rightPill.left + 6,
              geo.rightPill.top + 8,
              64,
              launch,
              flyDur,
            );

            tl.to(
              R.pill,
              { rotationY: 360, scale: 1.12, duration: 0.56, ease: "power2.inOut" },
              arrive,
            )
              .set(R.pill, { rotationY: 0 }, arrive + 0.56)
              .to(R.chip, { rotation: -360, scale: 1.32, duration: 0.5, ease: "back.out(1.8)" }, arrive)
              .to(R.chip, { scale: 1, duration: 0.34, ease: "power2.out" }, arrive + 0.5)
              .set(R.chip, { rotation: 0 }, arrive + 0.88);

            const stampAt = arrive + 0.34;
            const impact = stampAt + 0.32;
            const sx = cxR - 19;
            const sy = cyR - 19;
            tl.set(seal, { x: sx, y: sy - 160, scale: 2.4, rotation: -28, opacity: 0 }, stampAt)
              .to(seal, { opacity: 1, duration: 0.08 }, stampAt)
              .to(seal, { y: sy, scale: 1.42, rotation: -6, duration: 0.32, ease: "power4.in" }, stampAt)
              .to(seal, { scale: 1.26, duration: 0.12, ease: "power2.out" }, impact)
              .to(seal, { scale: 1.34, duration: 0.32, ease: "back.out(2)" }, impact + 0.12)
              .to(
                seal,
                { y: sy - 16, scale: 0.7, opacity: 0, rotation: 14, duration: 0.36, ease: "power2.in" },
                impact + 1.85,
              );
            tl.to([L.pill, R.pill], { scaleY: 0.9, scaleX: 1.06, duration: 0.08, ease: "power3.in" }, impact)
              .to(
                [L.pill, R.pill],
                { scaleY: 1, scaleX: 1, duration: 0.58, ease: "elastic.out(1,0.45)" },
                impact + 0.08,
              );
            popBurst(tl, R, impact, 1);
            popBurst(tl, L, impact + 0.02, -1);
            ringPop(tl, cxR, cyR, impact, 3, 3);
            confettiBurst(tl, cxR, cyR, impact + 0.02, 8, 16);
            shakeStage(tl, impact, 4.5);
            break;
          }

          case "drag-pop": {
            revealPeel(tl, L, 0, -1);
            revealPeel(tl, R, 0.14, 1);
            drawSwash(tl, L.markerSwash, 0.18, 0.5);
            drawSwash(tl, R.markerSwash, 0.32, 0.5);
            cursorIn(tl, L, 0.12);
            cursorIn(tl, R, 0.26);

            const t0 = 0.72;
            tl.to(L.cursor, { scale: 0.88, duration: 0.09, ease: "power2.in" }, t0)
              .to(L.pill, { scaleY: 0.9, scaleX: 1.04, duration: 0.09, ease: "power2.in" }, t0)
              .fromTo(
                L.ripple,
                { scale: 0.2, opacity: 0.85 },
                { scale: 1.8, opacity: 0, duration: 0.5, ease: "power2.out", immediateRender: false },
                t0 + 0.02,
              )
              .to([L.pill, L.cursor], { x: 26, y: -8, duration: 0.42, ease: "power2.out" }, t0 + 0.12)
              .to(
                L.pill,
                { scaleX: 1.16, scaleY: 0.86, skewX: -6, duration: 0.42, ease: "power2.out" },
                t0 + 0.12,
              )
              .to(L.cursor, { scale: 1, duration: 0.28, ease: "back.out(2.2)" }, t0 + 0.12)
              .to([L.pill, L.cursor], { x: 36, y: -12, duration: 0.24, ease: "power1.in" }, t0 + 0.58)
              .to(
                L.pill,
                { scaleX: 1.26, scaleY: 0.8, skewX: -9, duration: 0.24, ease: "power1.in" },
                t0 + 0.58,
              )
              .to([L.pill, L.cursor], { x: 0, y: 0, duration: 0.78, ease: "elastic.out(1,0.42)" }, t0 + 1.0)
              .to(
                L.pill,
                { scaleX: 1, scaleY: 1, skewX: 0, duration: 0.78, ease: "elastic.out(1,0.38)" },
                t0 + 1.0,
              );
            const release = t0 + 1.02;
            popBurst(tl, L, release, -1);
            ringPop(tl, cxL + 18, cyL - 4, release + 0.02, 0, 2);
            confettiBurst(tl, cxL + 18, cyL - 4, release + 0.04, 0, 8);

            const r0 = 2.3;
            clickBeat(tl, R, r0);
            clickBeat(tl, R, r0 + 0.26);
            tl.to(R.chip, { rotation: 360, scale: 1.42, duration: 0.5, ease: "back.out(1.8)" }, r0 + 0.05)
              .to(R.chip, { scale: 1, duration: 0.34, ease: "power2.out" }, r0 + 0.5)
              .set(R.chip, { rotation: 0 }, r0 + 0.94);

            const flipAt = r0 + 0.4;
            tl.to(R.pill, { rotationY: 360, scale: 1.08, duration: 0.78, ease: "power2.inOut" }, flipAt)
              .call(
                () => {
                  R.label.textContent = "Store-ready";
                },
                [],
                flipAt + 0.39,
              )
              .to(R.pill, { scale: 1, duration: 0.52, ease: "elastic.out(1,0.5)" }, flipAt + 0.78);
            popBurst(tl, R, flipAt + 0.39, 1);
            ringPop(tl, cxR, cyR, flipAt + 0.39, 3, 2);
            confettiBurst(tl, cxR, cyR, flipAt + 0.4, 8, 12);
            break;
          }

          case "underline": {
            revealPeel(tl, L, 0, -1);
            revealPeel(tl, R, 0.1, 1);
            const lChars = splitChars(L.label);
            const rChars = splitChars(R.label);
            gsap.set(lChars, { opacity: 0, y: 8, rotation: 5, scale: 0.85, filter: "blur(2px)" });
            gsap.set(rChars, { opacity: 0, y: 8, rotation: 5, scale: 0.85, filter: "blur(2px)" });

            drawSwash(tl, L.markerSwash, 0.22, 0.56);
            drawSwash(tl, R.markerSwash, 0.42, 0.56);
            tl.to(
              lChars,
              {
                opacity: 1,
                y: 0,
                rotation: 0,
                scale: 1,
                filter: "blur(0px)",
                duration: 0.34,
                stagger: 0.03,
                ease: "back.out(2)",
              },
              0.48,
            ).to(
              rChars,
              {
                opacity: 1,
                y: 0,
                rotation: 0,
                scale: 1,
                filter: "blur(0px)",
                duration: 0.34,
                stagger: 0.03,
                ease: "back.out(2)",
              },
              0.68,
            );

            const lSq = 1.05;
            const rSq = 1.25;
            tl.set(L.squiggle, { opacity: 1 }, lSq)
              .to(L.squiggleLine, { strokeDashoffset: 0, duration: 0.55, ease: "power2.inOut" }, lSq)
              .set(R.squiggle, { opacity: 1 }, rSq)
              .to(R.squiggleLine, { strokeDashoffset: 0, duration: 0.55, ease: "power2.inOut" }, rSq);

            const loopRx = geo.rightPill.width / 2 + 13;
            const loopRy = geo.rightPill.height / 2 + 9;
            const loop = `M ${cxR - loopRx} ${cyR} C ${cxR - loopRx} ${cyR - loopRy * 1.38}, ${cxR + loopRx} ${cyR - loopRy * 1.38}, ${cxR + loopRx} ${cyR} C ${cxR + loopRx} ${cyR + loopRy * 1.38}, ${cxR - loopRx} ${cyR + loopRy * 1.38}, ${cxR - loopRx} ${cyR}`;
            trailLine.style.strokeWidth = "2.2";
            drawTrail(tl, loop, 1.55, 0.68, inkStroke, 3.55);

            popBurst(tl, L, 1.72, 1);
            popBurst(tl, R, 1.98, -1);
            ringPop(tl, cxR, cyR, 1.98, 3, 2);
            confettiBurst(tl, cxR, cyR, 2.0, 0, 8);
            tl.to([L.squiggle, R.squiggle], { opacity: 0, duration: 0.4, ease: "power1.in" }, 3.5);
            break;
          }

          case "chase": {
            revealPeel(tl, L, 0, -1);
            revealPeel(tl, R, 0.14, 1);
            drawSwash(tl, L.markerSwash, 0.18, 0.5);
            drawSwash(tl, R.markerSwash, 0.32, 0.5);

            const hitR = 1.35;
            flyArc(
              tl,
              geo.leftPill.right - 6,
              geo.leftPill.top + 8,
              geo.rightPill.left + 6,
              geo.rightPill.top + 8,
              64,
              0.65,
              0.7,
            );
            tl.to(R.pill, { scale: 1.12, rotation: 4, duration: 0.16, ease: "power2.out" }, hitR)
              .to(R.pill, { scale: 1, rotation: 0, duration: 0.52, ease: "elastic.out(1,0.45)" }, hitR + 0.16);
            popBurst(tl, R, hitR + 0.02, 1);
            ringPop(tl, cxR, cyR, hitR + 0.02, 0, 2);
            confettiBurst(tl, cxR, cyR, hitR + 0.04, 0, 10);
            rollLabel(tl, R.pill, R.label, ["Every size", def.swap?.rightAfter ?? "Store-ready"], hitR + 0.2, 0.28);

            const hitL = 2.5;
            flyArc(
              tl,
              geo.rightPill.left - 6,
              geo.rightPill.top + 8,
              geo.leftPill.right + 6,
              geo.leftPill.top + 8,
              64,
              hitR + 0.45,
              0.7,
            );
            tl.to(L.pill, { scale: 1.12, rotation: -4, duration: 0.16, ease: "power2.out" }, hitL)
              .to(L.pill, { scale: 1, rotation: 0, duration: 0.52, ease: "elastic.out(1,0.45)" }, hitL + 0.16);
            popBurst(tl, L, hitL + 0.02, -1);
            ringPop(tl, cxL, cyL, hitL + 0.02, 3, 2);
            confettiBurst(tl, cxL, cyL, hitL + 0.04, 10, 10);
            rollLabel(tl, L.pill, L.label, ["Clean crop", def.swap?.leftAfter ?? "Every size"], hitL + 0.2, 0.28);

            const orbitAt = 3.2;
            const ocx = geo.layerW / 2;
            const ocy = (cyL + cyR) / 2 - 6;
            const orx = Math.max(150, geo.layerW * 0.24);
            const ory = 58;
            const orbitPath = `M ${ocx - orx} ${ocy} A ${orx} ${ory} 0 1 1 ${ocx + orx} ${ocy} A ${orx} ${ory} 0 1 1 ${ocx - orx} ${ocy}`;
            drawTrail(tl, orbitPath, orbitAt, 1.15, "#c9ef5b", orbitAt + 1.95);
            tl.set(flight, { opacity: 1, scale: 0.7, rotation: 0 }, orbitAt);
            const orbitProg = { t: 0 };
            tl.to(
              orbitProg,
              {
                t: 1,
                duration: 1.75,
                ease: "power1.inOut",
                onUpdate: () => {
                  const angle = -Math.PI / 2 + orbitProg.t * Math.PI * 2 * 1.25;
                  const x = ocx + Math.cos(angle) * orx;
                  const y = ocy + Math.sin(angle) * ory;
                  gsap.set(flight, {
                    x: x - 10,
                    y: y - 10,
                    rotation: orbitProg.t * 560,
                    scale: 0.7 + Math.sin(orbitProg.t * Math.PI) * 0.35,
                  });
                },
              },
              orbitAt,
            )
              .set(flight, { opacity: 0 }, orbitAt + 1.75)
              .to(
                [L.pill, R.pill],
                { y: -4, duration: 0.36, yoyo: true, repeat: 4, ease: "sine.inOut" },
                orbitAt,
              );
            break;
          }

          case "lean-in": {
            revealPeel(tl, L, 0, -1);
            revealPeel(tl, R, 0.14, 1);
            drawSwash(tl, L.markerSwash, 0.18, 0.5);
            drawSwash(tl, R.markerSwash, 0.32, 0.5);
            gsap.set([L.intro, R.intro], { transformPerspective: 800 });

            const centerX = geo.layerW / 2;
            const moveL = centerX - 30 - cxL;
            const moveR = centerX + 30 - cxR;
            const orbitAt = 0.86;
            tl.to(
              L.intro,
              {
                keyframes: [
                  {
                    x: moveL * 0.42,
                    y: -20,
                    rotation: -8,
                    rotationY: 28,
                    scale: 0.96,
                    duration: 0.95,
                    ease: "power2.inOut",
                  },
                  {
                    x: moveL,
                    y: -64,
                    rotation: 12,
                    rotationY: -24,
                    scale: 1.12,
                    duration: 0.85,
                    ease: "power2.inOut",
                  },
                  {
                    x: moveL * 0.48,
                    y: -86,
                    rotation: 16,
                    rotationY: 10,
                    scale: 1.04,
                    duration: 0.5,
                    ease: "power1.inOut",
                  },
                  {
                    x: 0,
                    y: 0,
                    rotation: 0,
                    rotationY: 0,
                    scale: 1,
                    duration: 1.3,
                    ease: "elastic.out(1,0.6)",
                  },
                ],
              },
              orbitAt,
            ).to(
              R.intro,
              {
                keyframes: [
                  {
                    x: moveR * 0.42,
                    y: 20,
                    rotation: 8,
                    rotationY: -28,
                    scale: 0.96,
                    duration: 0.95,
                    ease: "power2.inOut",
                  },
                  {
                    x: moveR,
                    y: 56,
                    rotation: -10,
                    rotationY: 24,
                    scale: 0.9,
                    duration: 0.85,
                    ease: "power2.inOut",
                  },
                  {
                    x: moveR * 0.48,
                    y: 76,
                    rotation: -16,
                    rotationY: -10,
                    scale: 0.94,
                    duration: 0.5,
                    ease: "power1.inOut",
                  },
                  {
                    x: 0,
                    y: 0,
                    rotation: 0,
                    rotationY: 0,
                    scale: 1,
                    duration: 1.3,
                    ease: "elastic.out(1,0.6)",
                  },
                ],
              },
              orbitAt,
            );

            const ocx = (cxL + cxR) / 2;
            const ocy = (cyL + cyR) / 2 - 10;
            const loopRx = 120;
            const loopRy = 64;
            const orbitPath = `M ${ocx - loopRx} ${ocy} A ${loopRx} ${loopRy} 0 1 1 ${ocx + loopRx} ${ocy} A ${loopRx} ${loopRy} 0 1 1 ${ocx - loopRx} ${ocy}`;
            drawTrail(tl, orbitPath, orbitAt + 0.15, 0.95, "#c9ef5b", orbitAt + 2.15);
            tl.set(flight, { opacity: 1, scale: 0.7, rotation: 0 }, orbitAt + 0.3);
            const orbitProg = { t: 0 };
            tl.to(
              orbitProg,
              {
                t: 1,
                duration: 1.7,
                ease: "power1.inOut",
                onUpdate: () => {
                  const angle = -Math.PI / 2 + orbitProg.t * Math.PI * 2;
                  const x = ocx + Math.cos(angle) * loopRx;
                  const y = ocy + Math.sin(angle) * loopRy;
                  gsap.set(flight, {
                    x: x - 10,
                    y: y - 10,
                    rotation: orbitProg.t * 720,
                    scale: 0.7 + Math.sin(orbitProg.t * Math.PI) * 0.4,
                  });
                },
              },
              orbitAt + 0.3,
            ).set(flight, { opacity: 0 }, orbitAt + 2.0);

            const apex = orbitAt + 1.35;
            tl.call(
              () => {
                const leftTone = L.tag.dataset.tone ?? "raw";
                L.tag.dataset.tone = R.tag.dataset.tone ?? "ready";
                R.tag.dataset.tone = leftTone;
              },
              [],
              apex,
            );
            ringPop(tl, ocx, ocy + 20, apex, 0, 2);
            confettiBurst(tl, ocx, ocy + 20, apex, 0, 14);
            popBurst(tl, L, apex, 1);
            popBurst(tl, R, apex + 0.04, -1);
            break;
          }

          case "cursors": {
            tl.set(L.cursor, { opacity: 1, x: -40, y: 30, rotation: -20 }, 0.12).to(
              L.cursor,
              {
                keyframes: [
                  { x: 12, y: -6, rotation: 6, duration: 0.34, ease: "power2.out" },
                  { x: 0, y: 0, rotation: 0, duration: 0.3, ease: "back.out(2.2)" },
                ],
              },
              0.12,
            );
            tl.set(R.cursor, { opacity: 1, x: 40, y: -26, rotation: 20 }, 0.24).to(
              R.cursor,
              {
                keyframes: [
                  { x: -10, y: 6, rotation: -6, duration: 0.34, ease: "power2.out" },
                  { x: 0, y: 0, rotation: 0, duration: 0.3, ease: "back.out(2.2)" },
                ],
              },
              0.24,
            );

            clickBeat(tl, L, 0.64);
            clickBeat(tl, R, 0.88);

            const drag = 1.25;
            const dragDur = 0.95;
            const startX = geo.leftTag.left + 2;
            const startY = geo.leftTag.top + 4;
            const endX = geo.rightTag.left + 4;
            const endY = geo.rightTag.top + 4;
            const dx = endX - startX;
            const dy = endY - startY;
            const dist = Math.hypot(dx, dy);
            const angle = (Math.atan2(dy, dx) * 180) / Math.PI;

            tl.set(marquee, { x: startX, y: startY - 11, rotation: angle, width: 0, opacity: 1 }, drag)
              .to(marquee, { width: dist, duration: dragDur, ease: "power2.inOut" }, drag)
              .to(L.cursor, { x: dx, y: dy, duration: dragDur, ease: "power2.inOut" }, drag)
              .fromTo(
                handles,
                { opacity: 0, scale: 0 },
                {
                  opacity: 1,
                  scale: 1,
                  duration: 0.26,
                  stagger: 0.05,
                  ease: "back.out(2.4)",
                  immediateRender: false,
                },
                drag + dragDur * 0.72,
              );

            const release = drag + dragDur + 0.06;
            clickBeat(tl, R, release);
            clickBeat(tl, R, release + 0.26);

            const gLeft = geo.leftTag.left;
            const gTop = geo.leftTag.top + 2;
            const gRight = geo.rightTag.right - 138;
            const gTopR = geo.rightTag.top + 2;
            ghostLabel.textContent = "Raw screenshot";
            gsap.set(ghost, {
              width: 138,
              height: 34,
              x: gLeft,
              y: gTop,
              opacity: 0,
              scale: 0.85,
              rotation: -4,
            });
            const ghostAt = release + 0.08;
            tl.to(marquee, { opacity: 0, duration: 0.35, ease: "power1.in" }, ghostAt + 0.15)
              .set(ghost, { opacity: 1, scale: 0.94, x: gLeft, y: gTop, rotation: -4 }, ghostAt)
              .to(
                ghost,
                { x: gRight, y: gTopR - 12, scale: 1.06, rotation: 4, duration: 0.52, ease: "power2.inOut" },
                ghostAt + 0.16,
              )
              .to(
                ghost,
                { y: gTopR, scale: 1, rotation: 0, duration: 0.34, ease: "bounce.out" },
                ghostAt + 0.66,
              )
              .to(
                ghost,
                { opacity: 0, scale: 0.86, duration: 0.22, ease: "power1.in" },
                ghostAt + 1.42,
              )
              .to(L.cursor, { x: 0, y: 0, duration: 0.62, ease: "power3.inOut" }, ghostAt + 0.2);

            const landAt = ghostAt + 1.0;
            const ghostCx = gRight + 69;
            const ghostCy = gTopR + 17;
            clickBeat(tl, R, landAt);
            tl.set(seal, { x: ghostCx - 19, y: ghostCy - 19, scale: 0.2, opacity: 0, rotation: -24 }, landAt)
              .to(
                seal,
                { scale: 1.08, opacity: 1, rotation: 0, duration: 0.36, ease: "back.out(2.2)" },
                landAt,
              )
              .to(
                seal,
                { scale: 0.62, opacity: 0, rotation: 10, duration: 0.3, ease: "power2.in" },
                landAt + 1.55,
              )
              .set(flight, { x: ghostCx - 10, y: ghostCy - 10, opacity: 0, scale: 0.4, rotation: 0 }, landAt + 0.12)
              .to(
                flight,
                { opacity: 1, scale: 1, rotation: 90, duration: 0.35, ease: "back.out(2)" },
                landAt + 0.12,
              )
              .to(flight, { opacity: 0, scale: 0.3, duration: 0.24 }, landAt + 1.15);
            ringPop(tl, ghostCx, ghostCy, landAt + 0.02, 3, 2);
            confettiBurst(tl, ghostCx, ghostCy, landAt + 0.03, 8, 12);
            popBurst(tl, R, landAt + 0.02, 1);
            break;
          }

          case "mascot": {
            gsap.set(L.intro, {
              opacity: 0,
              y: 28,
              scale: 0.35,
              rotation: -10,
              transformPerspective: 700,
            });
            tl.to(
              L.intro,
              { opacity: 1, y: 0, scale: 1, rotation: 0, duration: 0.68, ease: "back.out(2.4)" },
              0,
            )
              .to(L.intro, { rotation: 5, x: 3, duration: 0.16, ease: "power1.inOut" }, 0.9)
              .to(L.intro, { rotation: -4, x: -2, duration: 0.18, ease: "power1.inOut" }, 1.08)
              .to(L.intro, { rotation: 0, x: 0, duration: 0.36, ease: "elastic.out(1,0.5)" }, 1.28);

            revealPeel(tl, R, 0.16, 1);
            drawSwash(tl, R.markerSwash, 0.3, 0.5);
            cursorIn(tl, R, 0.38);

            gsap.set(L.bubble, { scale: 0.4, opacity: 0, rotation: -8 });
            tl.to(
              L.bubble,
              { scale: 1, opacity: 1, rotation: 0, duration: 0.46, ease: "back.out(2.4)" },
              0.35,
            );
            const bChars = splitChars(L.bubbleLabel);
            gsap.set(bChars, { opacity: 0, y: 6, scale: 0.7 });
            tl.to(
              bChars,
              { opacity: 1, y: 0, scale: 1, duration: 0.18, stagger: 0.032, ease: "back.out(2.4)" },
              0.58,
            );

            const mascotCx = geo.leftTag.left + 29;
            const mascotCy = geo.leftTag.top + 29;
            popBurst(tl, L, 0.5, -1);
            ringPop(tl, mascotCx, mascotCy, 0.55, 0, 2);
            confettiBurst(tl, mascotCx, mascotCy, 0.55, 0, 8);

            const hit = 1.6;
            clickBeat(tl, R, hit);
            tl.to(R.pill, { scaleY: 0.86, scaleX: 1.08, duration: 0.08, ease: "power3.in" }, hit)
              .to(R.pill, { scaleY: 1, scaleX: 1, duration: 0.5, ease: "back.out(2.8)" }, hit + 0.09)
              .to(L.bubble, { scale: 1.12, duration: 0.14, ease: "power2.out" }, hit + 0.12)
              .to(L.bubble, { scale: 1, duration: 0.46, ease: "elastic.out(1,0.5)" }, hit + 0.26);
            popBurst(tl, R, hit + 0.02, 1);
            ringPop(tl, cxR, cyR, hit + 0.03, 3, 2);
            confettiBurst(tl, cxR, cyR, hit + 0.04, 8, 10);
            break;
          }

          case "mini-cta": {
            revealPeel(tl, L, 0, -1);
            revealPeel(tl, R, 0.14, 1);
            drawSwash(tl, L.ctaMarkerSwash, 0.18, 0.52);
            drawSwash(tl, R.markerSwash, 0.34, 0.52);
            cursorIn(tl, L, 0.28);

            const clickAt = 1.02;
            tl.to(L.cursor, { x: -18, y: -8, duration: 0.35, ease: "power2.out" }, clickAt - 0.28)
              .to(L.cursor, { scale: 0.86, x: -14, y: -6, duration: 0.09, ease: "power2.in" }, clickAt)
              .to(L.ctaBtn, { scale: 0.9, scaleY: 0.94, duration: 0.09, ease: "power2.in" }, clickAt)
              .fromTo(
                L.ripple,
                { scale: 0.2, opacity: 0.85 },
                { scale: 1.9, opacity: 0, duration: 0.55, ease: "power2.out", immediateRender: false },
                clickAt + 0.02,
              )
              .to(L.cursor, { scale: 1, duration: 0.28, ease: "back.out(2.4)" }, clickAt + 0.13)
              .to(L.cursor, { x: 0, y: 0, duration: 0.42, ease: "power3.inOut" }, clickAt + 0.32)
              .to(L.ctaBtn, { scale: 1, scaleY: 1, duration: 0.4, ease: "back.out(2.6)" }, clickAt + 0.14);

            const loadAt = clickAt + 0.22;
            const iconCx = geo.leftCtaIcon.left + geo.leftCtaIcon.width / 2;
            const iconCy = geo.leftCtaIcon.top + geo.leftCtaIcon.height / 2;
            tl.set(ctaProgress, { x: iconCx - 15, y: iconCy - 15, scale: 0.4, opacity: 0, rotation: 0 }, loadAt)
              .to(ctaProgress, { opacity: 1, scale: 1, duration: 0.16, ease: "back.out(2)" }, loadAt)
              .to(ctaProgress, { rotation: 540, duration: 0.66, ease: "power1.inOut" }, loadAt + 0.04)
              .to(ctaProgress, { opacity: 0, scale: 1.45, duration: 0.2, ease: "power1.out" }, loadAt + 0.66);

            const wStart = L.ctaBtn.offsetWidth;
            const wPacking = measureWith(L.ctaBtn, L.ctaLabel, "Packing…");
            const wZip = measureWith(L.ctaBtn, L.ctaLabel, "ZIP ready");
            const swapCtaLabel = (text: string, fromW: number, toW: number, at: number) => {
              tl.to(L.ctaLabel, { y: -7, opacity: 0, duration: 0.13, ease: "power2.in" }, at)
                .call(
                  () => {
                    L.ctaLabel.textContent = text;
                  },
                  [],
                  at + 0.13,
                )
                .fromTo(
                  L.ctaBtn,
                  { width: fromW },
                  { width: toW, duration: 0.26, ease: "back.out(1.8)", immediateRender: false },
                  at + 0.13,
                )
                .fromTo(
                  L.ctaLabel,
                  { y: 7, opacity: 0 },
                  { y: 0, opacity: 1, duration: 0.24, ease: "power2.out", immediateRender: false },
                  at + 0.14,
                )
                .set(L.ctaBtn, { clearProps: "width" }, at + 0.42);
            };

            swapCtaLabel("Packing…", wStart, wPacking, loadAt + 0.02);
            tl.call(
              () => {
                L.tag.dataset.cta = "loading";
              },
              [],
              loadAt + 0.05,
            );
            const doneAt = loadAt + 0.72;
            swapCtaLabel("ZIP ready", wPacking, wZip, doneAt);
            tl.call(
              () => {
                L.tag.dataset.cta = "done";
              },
              [],
              doneAt + 0.13,
            );
            tl.to(L.ctaIcon, { rotation: 360, scale: 1.25, duration: 0.55, ease: "back.out(1.8)" }, doneAt + 0.1)
              .to(L.ctaIcon, { scale: 1, duration: 0.32, ease: "power2.out" }, doneAt + 0.65);

            const stampAt = doneAt + 0.18;
            const impact = stampAt + 0.32;
            const sx = cxR - 19;
            const sy = cyR - 19;
            tl.set(seal, { x: sx, y: sy - 140, scale: 2.3, rotation: -28, opacity: 0 }, stampAt)
              .to(seal, { opacity: 1, duration: 0.08 }, stampAt)
              .to(seal, { y: sy, scale: 1.32, rotation: -6, duration: 0.32, ease: "power4.in" }, stampAt)
              .to(seal, { scale: 1.2, duration: 0.12, ease: "power2.out" }, impact)
              .to(seal, { scale: 1.26, duration: 0.3, ease: "back.out(2)" }, impact + 0.12)
              .to(
                seal,
                { y: sy - 14, scale: 0.7, opacity: 0, rotation: 12, duration: 0.34, ease: "power2.in" },
                impact + 1.95,
              );
            tl.to(R.pill, { scale: 1.14, rotation: 3, duration: 0.16, ease: "power2.out" }, impact)
              .to(R.pill, { scale: 1, rotation: 0, duration: 0.56, ease: "elastic.out(1,0.45)" }, impact + 0.16)
              .to(L.ctaBtn, { scale: 1.07, duration: 0.16, ease: "power2.out" }, impact + 0.06)
              .to(L.ctaBtn, { scale: 1, duration: 0.45, ease: "elastic.out(1,0.5)" }, impact + 0.22);
            popBurst(tl, R, impact, 1);
            popBurst(tl, L, impact, -1);
            ringPop(tl, cxR, cyR, impact, 0, 2);
            ringPop(tl, cxCta, cyCta, impact + 0.05, 3, 2);
            confettiBurst(tl, cxR, cyR, impact + 0.02, 0, 12);
            confettiBurst(tl, cxCta, cyCta, impact + 0.04, 12, 12);
            shakeStage(tl, impact, 2.8);
            break;
          }
        }
        return tl;
      };

      const emitChange = (def: SceneDef) => {
        window.dispatchEvent(
          new CustomEvent("hero-tags:scene-change", {
            detail: { id: def.id, auto: frozen === null },
          }),
        );
      };

      const playScene = (index: number, opts: { first?: boolean; replay?: boolean } = {}) => {
        currentTl?.kill();
        currentTl = null;
        pendingCall?.kill();
        pendingCall = null;

        const base = scenes[index]!;
        const visit = opts.replay
          ? Math.max(0, (visits[base.id] ?? 1) - 1)
          : (visits[base.id] ?? 0);
        const def = resolveScene(base, visit);
        if (!opts.replay) visits[base.id] = visit + 1;
        currentIndex = index;

        applySide("left", L, def.left);
        applySide("right", R, def.right);
        resetTag(L);
        resetTag(R);
        resetFx();

        const measure = layerBox();
        const geo = {
          layerW: measure.width,
          layerH: measure.height,
          leftTag: measure.of(L.tag),
          rightTag: measure.of(R.tag),
          leftPill: measure.of(L.pill),
          rightPill: measure.of(R.pill),
          leftCta: measure.of(L.ctaBtn),
          leftCtaIcon: measure.of(L.ctaIcon),
        };

        gsap.set([L.intro, R.intro], { opacity: 0, y: 12, scale: 0.84 });

        currentTl = buildScene(def, geo, opts.first ? 0.95 : 0);
        emitChange(def);
        if (!frozen) {
          const jitter = Math.random() * 0.5 - 0.25;
          const delay = Math.max(6.4, def.dwell + jitter);
          pendingCall = gsap.delayedCall(delay, () => {
            pendingCall = null;
            advance();
          });
        }
        applyPause();
      };

      const advance = () => {
        if (frozen) return;
        currentTl?.kill();
        const exit = gsap.timeline({
          onComplete: () => {
            playScene((currentIndex + 1) % scenes.length);
          },
        });
        exit.to(
          [L.intro, R.intro],
          { opacity: 0, y: -8, scale: 0.9, duration: 0.28, stagger: 0.04, ease: "power2.in" },
          0,
        );
        currentTl = exit;
        applyPause();
      };

      const onSceneEvent = (event: Event) => {
        const id = (event as CustomEvent<{ id?: string }>).detail?.id;
        if (!id) return;
        if (id === "auto") {
          frozen = null;
          playScene((currentIndex + 1) % scenes.length);
        } else {
          const index = scenes.findIndex((scene) => scene.id === id);
          if (index >= 0) {
            frozen = id;
            playScene(index);
          }
        }
      };
      const onReplay = () => {
        playScene(currentIndex, { replay: true });
      };
      const onStyleEvent = (event: Event) => {
        const id = (event as CustomEvent<{ id?: string }>).detail?.id;
        if (!isHeroTagStyle(id) || layer.dataset.style === id) return;
        layer.dataset.style = id;
        window.dispatchEvent(new CustomEvent("hero-tags:style-change", { detail: { id } }));
        if (currentTl) playScene(currentIndex, { replay: true });
      };
      const onVisibility = () => applyPause();

      window.addEventListener("hero-tags:scene", onSceneEvent);
      window.addEventListener("hero-tags:replay", onReplay);
      window.addEventListener("hero-tags:style", onStyleEvent);
      document.addEventListener("visibilitychange", onVisibility);

      // Continuous idle breathing on the float layer (never resets per scene).
      tags.forEach((p, i) => {
        const side = i === 0 ? "left" : "right";
        const baseTilt = side === "left" ? -4 : 3;
        gsap.set(p.float, { rotation: baseTilt });
        idleTweens.push(
          gsap.to(p.float, {
            y: 3.5,
            rotation: baseTilt + (side === "left" ? 0.8 : -0.8),
            duration: 5.6 + i * 1.1,
            delay: 1.2 + i * 0.3,
            ease: "sine.inOut",
            yoyo: true,
            repeat: -1,
          }),
        );
      });

      // Pointer parallax + proximity lift (shared with the hero's pointer).
      const tagCtl = tags.map((p, i) => ({
        p,
        side: i === 0 ? -1 : 1,
        xTo: gsap.quickTo(p.tag, "x", { duration: 0.7, ease: "power3.out" }),
        yTo: gsap.quickTo(p.tag, "y", { duration: 0.7, ease: "power3.out" }),
      }));
      const onPointerMove = (event: PointerEvent) => {
        if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
        const rect = hero.getBoundingClientRect();
        const nx = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width) * 2 - 1));
        const ny = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height) * 2 - 1));
        for (const t of tagCtl) {
          if (t.side < 0) {
            t.xTo(nx * 10);
            t.yTo(ny * 6);
          } else {
            t.xTo(-nx * 14);
            t.yTo(-ny * 8);
          }
          const r = t.p.tag.getBoundingClientRect();
          const dist = Math.hypot(
            event.clientX - (r.left + r.width / 2),
            event.clientY - (r.top + r.height / 2),
          );
          const near = Math.max(0, 1 - dist / 150);
          t.p.tag.classList.toggle("is-near", near > 0.2);
        }
      };
      const onPointerLeave = () => {
        for (const t of tagCtl) {
          t.xTo(0);
          t.yTo(0);
          t.p.tag.classList.remove("is-near");
        }
      };
      hero.addEventListener("pointermove", onPointerMove);
      hero.addEventListener("pointerleave", onPointerLeave);

      // Pause the director + idle breathing while the hero is offscreen.
      tagObserver = new IntersectionObserver(([entry]) => {
        if (!entry) return;
        heroVisible = entry.isIntersecting;
        applyPause();
      });
      tagObserver.observe(hero);

      // Scroll depth for each tag.
      const scrollTweens = [
        gsap.to(must<HTMLElement>(layer, ".hero-tag--left .hero-tag-scroll"), {
          y: -34,
          ease: "none",
          scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: 1 },
        }),
        gsap.to(must<HTMLElement>(layer, ".hero-tag--right .hero-tag-scroll"), {
          y: -52,
          ease: "none",
          scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: 1 },
        }),
      ];

      playScene(currentIndex, { first: true });

      cleanup = () => {
        window.removeEventListener("hero-tags:scene", onSceneEvent);
        window.removeEventListener("hero-tags:replay", onReplay);
        window.removeEventListener("hero-tags:style", onStyleEvent);
        document.removeEventListener("visibilitychange", onVisibility);
        hero.removeEventListener("pointermove", onPointerMove);
        hero.removeEventListener("pointerleave", onPointerLeave);
        tagObserver?.disconnect();
        currentTl?.kill();
        pendingCall?.kill();
        for (const tween of idleTweens) tween.kill();
        for (const tween of scrollTweens) {
          tween.scrollTrigger?.kill();
          tween.kill();
        }
      };
    })();

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, []);

  return (
    <div
      className="hero-tag-layer"
      data-style={DEFAULT_HERO_TAG_STYLE}
      ref={layerRef}
      aria-hidden="true"
    >
      <TagSlot side="left" />
      <TagSlot side="right" />
      <div className="hero-tag-fx">
        <svg className="hero-tag-trail" aria-hidden="true" focusable="false">
          <path className="hero-tag-trail-line" pathLength={1} />
        </svg>
        <span className="hero-tag-flight">
          <StickerGlyph name="spark" />
        </span>
        <span className="hero-tag-selectbox">
          <i className="hero-tag-handle hero-tag-handle--tl" />
          <i className="hero-tag-handle hero-tag-handle--tr" />
          <i className="hero-tag-handle hero-tag-handle--bl" />
          <i className="hero-tag-handle hero-tag-handle--br" />
        </span>
        <span className="hero-tag-ghost">
          <span className="hero-tag-ghost-label" />
        </span>
        <span className="hero-tag-cta-progress" />
        {Array.from({ length: 6 }, (_, index) => (
          <span key={`ring-${index}`} className="hero-tag-ring" />
        ))}
        <span className="hero-tag-confetti" aria-hidden="true">
          {Array.from({ length: 24 }, (_, index) => (
            <i key={`confetti-${index}`} />
          ))}
        </span>
        <span className="hero-tag-seal">
          <StickerGlyph name="check" />
        </span>
      </div>
      <svg className="hero-tag-defs" aria-hidden="true" focusable="false">
        <defs>
          <filter id="hero-marker-rough" x="-8%" y="-18%" width="116%" height="136%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.035 0.085"
              numOctaves={2}
              seed={9}
              result="noise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale={2.2}
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>
    </div>
  );
}

/** Dev-only scene + style picker. Never rendered in prerender/build; visible
 *  only under Vite dev or with ?heroTagScene= / ?heroTagStyle= present.
 *  Keys: 1–9,0 freeze a scene, A / Esc resumes auto, R replays the current
 *  scene, S cycles the tag style. */
export function HeroTagLab() {
  const [visible, setVisible] = useState(false);
  const [activeId, setActiveId] = useState<string>("click");
  const [auto, setAuto] = useState(true);
  const [tagStyle, setTagStyle] = useState<HeroTagStyle>(DEFAULT_HERO_TAG_STYLE);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const params = new URLSearchParams(window.location.search);
    if (import.meta.env.DEV || params.has("heroTagScene") || params.has("heroTagStyle")) {
      setVisible(true);
    }
    const layer = document.querySelector<HTMLElement>(".hero-tag-layer");
    if (isHeroTagStyle(layer?.dataset.style)) setTagStyle(layer.dataset.style);
    const onChange = (event: Event) => {
      const detail = (event as CustomEvent<{ id?: string; auto?: boolean }>).detail;
      if (!detail?.id) return;
      setActiveId(detail.id);
      setAuto(detail.auto !== false);
    };
    const onStyle = (event: Event) => {
      const detail = (event as CustomEvent<{ id?: string }>).detail;
      if (isHeroTagStyle(detail?.id)) setTagStyle(detail.id);
    };
    window.addEventListener("hero-tags:scene-change", onChange);
    window.addEventListener("hero-tags:style-change", onStyle);
    return () => {
      window.removeEventListener("hero-tags:scene-change", onChange);
      window.removeEventListener("hero-tags:style-change", onStyle);
    };
  }, []);

  useEffect(() => {
    if (!visible) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)
      ) {
        return;
      }
      const scene = HERO_TAG_SCENES.find((item) => item.key === event.key);
      if (scene) {
        event.preventDefault();
        window.dispatchEvent(new CustomEvent("hero-tags:scene", { detail: { id: scene.id } }));
      } else if (event.key === "a" || event.key === "A" || event.key === "Escape") {
        window.dispatchEvent(new CustomEvent("hero-tags:scene", { detail: { id: "auto" } }));
      } else if (event.key === "r" || event.key === "R") {
        window.dispatchEvent(new Event("hero-tags:replay"));
      } else if (event.key === "s" || event.key === "S") {
        const index = HERO_TAG_STYLES.findIndex((style) => style.id === tagStyle);
        const next = HERO_TAG_STYLES[(index + 1) % HERO_TAG_STYLES.length]!;
        window.dispatchEvent(new CustomEvent("hero-tags:style", { detail: { id: next.id } }));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [visible, tagStyle]);

  if (!visible) return null;

  return (
    <div className="hero-tag-lab" role="group" aria-label="Hero tag lab">
      <div className="hero-tag-lab-row">
        <span className="hero-tag-lab-label">Style</span>
        {HERO_TAG_STYLES.map((style) => (
          <button
            key={style.id}
            type="button"
            aria-current={tagStyle === style.id ? "true" : undefined}
            onClick={() =>
              window.dispatchEvent(new CustomEvent("hero-tags:style", { detail: { id: style.id } }))
            }
          >
            {style.name}
          </button>
        ))}
        <span className="hero-tag-lab-hint">S cycle</span>
      </div>
      <div className="hero-tag-lab-row">
        <span className="hero-tag-lab-label">Tags</span>
        <button
          type="button"
          aria-current={auto ? "true" : undefined}
          onClick={() =>
            window.dispatchEvent(new CustomEvent("hero-tags:scene", { detail: { id: "auto" } }))
          }
        >
          Auto
        </button>
        {HERO_TAG_SCENES.map((scene) => (
          <button
            key={scene.id}
            type="button"
            aria-current={!auto && activeId === scene.id ? "true" : undefined}
            onClick={() =>
              window.dispatchEvent(
                new CustomEvent("hero-tags:scene", { detail: { id: scene.id } }),
              )
            }
          >
            {scene.key} · {scene.name}
          </button>
        ))}
        <button
          type="button"
          className="hero-tag-lab-replay"
          onClick={() => window.dispatchEvent(new Event("hero-tags:replay"))}
        >
          ↻ Replay (R)
        </button>
      </div>
    </div>
  );
}
