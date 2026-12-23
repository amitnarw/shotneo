/**
 * Motion for the landing "How it works" cards.
 *
 * Each step illustration is a small looping scene driven by GSAP:
 *   - screenshots: two raw captures drop into the tray, settle, float, exit
 *   - look: the fanned templates open up, take turns in the spotlight while
 *     the palette swatches pop, then a picked check lands
 *   - zip: the folder pops in with its badge and README, the size rows unpack
 *     one by one and pulse, then everything packs away
 *
 * The DOM starts in its complete resting state (SSR/no-JS/reduced motion), so
 * GSAP only ever sets start states once motion is allowed. Loops start when a
 * card scrolls into view, pause off-screen or in a hidden tab, and are torn
 * down on unmount. Pointer tilt/sheen is fine-pointer only.
 */

import { useEffect, type RefObject } from "react";

type Gsap = typeof import("gsap").gsap;
type Timeline = ReturnType<Gsap["timeline"]>;

const num = (value: unknown, fallback = 0): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const must = <T extends Element>(root: ParentNode, selector: string): T => {
  const el = root.querySelector(selector);
  if (!el) throw new Error(`HowItWorks: missing ${selector}`);
  return el as T;
};

const all = <T extends Element>(root: ParentNode, selector: string): T[] =>
  Array.from(root.querySelectorAll<T>(selector));

const restOf = (gsap: Gsap, el: HTMLElement) => ({
  x: num(gsap.getProperty(el, "x")),
  y: num(gsap.getProperty(el, "y")),
  rotation: num(gsap.getProperty(el, "rotation")),
});

/** Card 1 — raw screenshots drop into the tray and rebound. */
function buildScreenshots(gsap: Gsap, card: HTMLElement): Timeline {
  const shotA = must<HTMLElement>(card, ".how-shot--a");
  const shotB = must<HTMLElement>(card, ".how-shot--b");
  const ringA = must<HTMLElement>(card, ".how-drop-ring--a");
  const ringB = must<HTMLElement>(card, ".how-drop-ring--b");
  const zone = must<HTMLElement>(card, ".how-dropzone");
  const restA = restOf(gsap, shotA).rotation;
  const restB = restOf(gsap, shotB).rotation;

  gsap.set(shotA, { opacity: 0, y: -46, rotation: restA - 12, scale: 0.9 });
  gsap.set(shotB, { opacity: 0, y: -54, rotation: restB + 12, scale: 0.9 });
  gsap.set([ringA, ringB], { opacity: 0, scale: 0.9 });

  const tl = gsap.timeline({ repeat: -1, repeatDelay: 0.7, defaults: { ease: "power3.out" } });

  // Tray flexes as the captures land.
  tl.to(zone, { scale: 1.015, duration: 0.28, ease: "sine.out" }, 0)
    .to(zone, { scale: 1, duration: 0.6, ease: "sine.inOut" }, 0.28)
    .to(zone, { scale: 1.012, duration: 0.3, ease: "sine.out" }, 0.5)
    .to(zone, { scale: 1, duration: 0.65, ease: "sine.inOut" }, 0.8);

  // Drop A, then B, each with a soft landing ring behind the tray.
  tl.to(
    shotA,
    { opacity: 1, y: 0, rotation: restA, scale: 1, duration: 0.72, ease: "back.out(1.45)" },
    0.08,
  )
    .fromTo(
      ringA,
      { opacity: 0.55, scale: 0.9 },
      { opacity: 0, scale: 1.16, duration: 0.9, ease: "power2.out", immediateRender: false },
      0.34,
    )
    .to(
      shotB,
      { opacity: 1, y: 0, rotation: restB, scale: 1, duration: 0.78, ease: "back.out(1.4)" },
      0.5,
    )
    .fromTo(
      ringB,
      { opacity: 0.5, scale: 0.9 },
      { opacity: 0, scale: 1.16, duration: 0.9, ease: "power2.out", immediateRender: false },
      0.82,
    );

  // Gentle float while the pair rests.
  tl.to(shotA, { y: -5, duration: 1.2, yoyo: true, repeat: 1, ease: "sine.inOut" }, 1.6)
    .to(
      shotA,
      { rotation: restA - 1.4, duration: 1.2, yoyo: true, repeat: 1, ease: "sine.inOut" },
      1.6,
    )
    .to(shotB, { y: -4, duration: 1.05, yoyo: true, repeat: 1, ease: "sine.inOut" }, 1.72)
    .to(
      shotB,
      { rotation: restB + 1.2, duration: 1.05, yoyo: true, repeat: 1, ease: "sine.inOut" },
      1.72,
    );

  // Lift away so the repeat starts on an empty tray.
  tl.to(
    [shotA, shotB],
    { opacity: 0, y: -24, scale: 0.94, duration: 0.5, stagger: 0.08, ease: "power2.in" },
    4.65,
  );

  return tl;
}

/** Card 2 — templates fan out, take turns, and a check picks the look. */
function buildLook(gsap: Gsap, card: HTMLElement): Timeline {
  const left = must<HTMLElement>(card, ".how-look-card--left");
  const center = must<HTMLElement>(card, ".how-look-card--center");
  const right = must<HTMLElement>(card, ".how-look-card--right");
  const palette = must<HTMLElement>(card, ".how-palette");
  const pick = must<HTMLElement>(card, ".how-look-pick");
  const swatches = all<HTMLElement>(card, ".how-swatch");

  const restL = restOf(gsap, left);
  const restC = restOf(gsap, center);
  const restR = restOf(gsap, right);
  const pickRot = restOf(gsap, pick).rotation;

  // Collapsed stack: the three previews sit on the centre spot.
  const foldL = { x: restL.x + 64, y: restL.y + 10, rotation: 0, scale: 0.9 };
  const foldC = { x: restC.x, y: restC.y + 10, rotation: 0, scale: 0.9 };
  const foldR = { x: restR.x - 64, y: restR.y + 10, rotation: 0, scale: 0.9 };

  gsap.set(left, foldL);
  gsap.set(center, foldC);
  gsap.set(right, foldR);
  gsap.set(palette, { opacity: 0, y: 12 });
  gsap.set(swatches, { scale: 1, y: 0 });
  gsap.set(pick, { opacity: 0, scale: 0, rotation: pickRot - 30 });

  const tl = gsap.timeline({ repeat: -1, repeatDelay: 0.4, defaults: { ease: "power3.out" } });

  // Fan open.
  const open = { duration: 0.85, ease: "back.out(1.45)" };
  tl.to(left, { x: restL.x, y: restL.y, rotation: restL.rotation, scale: 1, ...open }, 0.05)
    .to(center, { x: restC.x, y: restC.y, rotation: restC.rotation, scale: 1, ...open }, 0.11)
    .to(right, { x: restR.x, y: restR.y, rotation: restR.rotation, scale: 1, ...open }, 0.17)
    .to(palette, { opacity: 1, y: 0, duration: 0.5, ease: "back.out(1.6)" }, 0.42);

  // Spotlight each template in turn; its z-index rises while lifted.
  const spots = [
    { el: left, rest: restL, baseZ: 0, tilt: -2.2, at: 1.35 },
    { el: center, rest: restC, baseZ: 1, tilt: 0, at: 1.95 },
    { el: right, rest: restR, baseZ: 0, tilt: 2.2, at: 2.55 },
  ];
  for (const spot of spots) {
    tl.set(spot.el, { zIndex: 4 }, spot.at)
      .to(
        spot.el,
        {
          y: spot.rest.y - 11,
          scale: 1.06,
          rotation: spot.rest.rotation + spot.tilt,
          duration: 0.3,
          ease: "back.out(1.7)",
        },
        spot.at,
      )
      .to(
        spot.el,
        { y: spot.rest.y, scale: 1, rotation: spot.rest.rotation, duration: 0.4, ease: "power3.inOut" },
        spot.at + 0.36,
      )
      .set(spot.el, { zIndex: spot.baseZ }, spot.at + 0.78);
  }

  // Swatch wave alongside the spotlight pass.
  swatches.forEach((dot, i) => {
    tl.to(
      dot,
      {
        keyframes: [
          { scale: 1.5, y: -4, duration: 0.16, ease: "power2.out" },
          { scale: 1, y: 0, duration: 0.34, ease: "back.out(2.4)" },
        ],
      },
      1.28 + i * 0.12,
    );
  });

  // The chosen-look check pops in, then the set idles.
  tl.to(pick, { opacity: 1, scale: 1, rotation: pickRot, duration: 0.48, ease: "back.out(2.4)" }, 3.32)
    .to(pick, { scale: 1.08, duration: 0.22, yoyo: true, repeat: 1, ease: "sine.inOut" }, 3.84)
    .to(center, { y: restC.y - 4, duration: 0.9, yoyo: true, repeat: 1, ease: "sine.inOut" }, 3.55)
    .to(
      left,
      {
        y: restL.y - 3,
        rotation: restL.rotation - 1.3,
        duration: 0.85,
        yoyo: true,
        repeat: 1,
        ease: "sine.inOut",
      },
      3.62,
    )
    .to(
      right,
      {
        y: restR.y - 3,
        rotation: restR.rotation + 1.3,
        duration: 0.85,
        yoyo: true,
        repeat: 1,
        ease: "sine.inOut",
      },
      3.68,
    )
    .to(palette, { y: -2.5, duration: 0.8, yoyo: true, repeat: 1, ease: "sine.inOut" }, 3.6);

  // Fold back into the stack; this matches the start state, so the repeat
  // joins seamlessly.
  tl.to(pick, { opacity: 0, scale: 0, rotation: pickRot - 20, duration: 0.28, ease: "power2.in" }, 5.42)
    .to(palette, { opacity: 0, y: 10, duration: 0.3, ease: "power2.in" }, 5.46)
    .to(
      left,
      { ...foldL, duration: 0.56, ease: "power3.inOut" },
      5.48,
    )
    .to(
      center,
      { ...foldC, duration: 0.56, ease: "power3.inOut" },
      5.52,
    )
    .to(
      right,
      { ...foldR, duration: 0.56, ease: "power3.inOut" },
      5.56,
    );

  return tl;
}

/** Card 3 — the folder pops in and the size rows unpack one by one. */
function buildZip(gsap: Gsap, card: HTMLElement): Timeline {
  const folder = must<HTMLElement>(card, ".how-zip-folder");
  const sheet = must<HTMLElement>(card, ".how-zip-sheet");
  const front = must<HTMLElement>(card, ".how-zip-front");
  const badge = must<HTMLElement>(card, ".how-zip-badge");
  const readme = must<HTMLElement>(card, ".how-zip-readme");
  const rows = all<HTMLElement>(card, ".how-zip-row");
  const sheetRot = restOf(gsap, sheet).rotation;
  const badgeRot = restOf(gsap, badge).rotation;

  gsap.set(folder, { opacity: 0, y: 16, scale: 0.93, rotation: -4 });
  gsap.set(sheet, { opacity: 0, x: 10, y: -4, rotation: sheetRot + 10 });
  gsap.set(front, { y: 8 });
  gsap.set(badge, { opacity: 0, scale: 1.8, rotation: badgeRot + 16 });
  gsap.set(readme, { opacity: 0, x: -12 });
  gsap.set(rows, { opacity: 0, x: -22, scale: 0.94 });

  const tl = gsap.timeline({ repeat: -1, repeatDelay: 0.55, defaults: { ease: "power3.out" } });

  // Folder arrives with a little swing; sheet, badge and README follow.
  tl.to(folder, { opacity: 1, y: 0, scale: 1, rotation: 0, duration: 0.7, ease: "back.out(1.4)" }, 0.05)
    .to(front, { y: 0, duration: 0.55, ease: "power3.out" }, 0.2)
    .to(
      sheet,
      { opacity: 1, x: 0, y: 0, rotation: sheetRot, duration: 0.55, ease: "back.out(1.5)" },
      0.22,
    )
    .to(
      badge,
      { opacity: 1, scale: 1, rotation: badgeRot, duration: 0.48, ease: "back.out(2.2)" },
      0.42,
    )
    .to(readme, { opacity: 1, x: 0, duration: 0.42, ease: "power2.out" }, 0.62);

  // Size rows unpack from the folder one by one.
  rows.forEach((row, i) => {
    tl.to(
      row,
      { opacity: 1, x: 0, scale: 1, duration: 0.52, ease: "back.out(1.5)" },
      0.86 + i * 0.14,
    );
  });

  // A soft confirmation pulse travels down the finished list.
  rows.forEach((row, i) => {
    const at = 1.82 + i * 0.11;
    tl.to(row, { scale: 1.035, duration: 0.14, ease: "power2.out" }, at).to(
      row,
      { scale: 1, duration: 0.26, ease: "power2.inOut" },
      at + 0.14,
    );
  });

  // Settled idle rock.
  tl.to(folder, { rotation: 1.5, y: -3, duration: 0.85, yoyo: true, repeat: 1, ease: "sine.inOut" }, 2.2)
    .to(readme, { x: 2, duration: 0.6, yoyo: true, repeat: 1, ease: "sine.inOut" }, 2.3);

  // Pack everything away before the repeat.
  tl.to(
    rows,
    { opacity: 0, x: -20, scale: 0.95, duration: 0.3, stagger: 0.055, ease: "power2.in" },
    4.2,
  )
    .to(readme, { opacity: 0, x: -8, duration: 0.28, ease: "power2.in" }, 4.34)
    .to(
      badge,
      { opacity: 0, scale: 0.75, rotation: badgeRot - 12, duration: 0.28, ease: "power2.in" },
      4.38,
    )
    .to(
      sheet,
      { opacity: 0, x: 8, rotation: sheetRot + 8, duration: 0.34, ease: "power2.in" },
      4.42,
    )
    .to(
      folder,
      { opacity: 0, y: 10, scale: 0.95, rotation: -2, duration: 0.4, ease: "power2.in" },
      4.5,
    );

  return tl;
}

function initHowItWorks(gsap: Gsap, root: HTMLElement): () => void {
  const cleanups: Array<() => void> = [];

  const ctx = gsap.context(() => {
    type Loop = { card: HTMLElement; tl: Timeline; visible: boolean };
    const loops: Loop[] = [];

    for (const card of all<HTMLElement>(root, ".how-step")) {
      const step = card.dataset.step;
      let tl: Timeline | null = null;
      if (step === "screenshots") tl = buildScreenshots(gsap, card);
      else if (step === "look") tl = buildLook(gsap, card);
      else if (step === "zip") tl = buildZip(gsap, card);
      if (!tl) continue;
      tl.pause();
      loops.push({ card, tl, visible: false });
    }

    // Each card plays only while it is on screen and the tab is visible.
    const sync = () => {
      for (const loop of loops) {
        if (loop.visible && !document.hidden) loop.tl.play();
        else loop.tl.pause();
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const loop = loops.find((item) => item.card === entry.target);
          if (loop) loop.visible = entry.isIntersecting;
        }
        sync();
      },
      { threshold: 0.15 },
    );
    for (const loop of loops) observer.observe(loop.card);

    const onVisibility = () => sync();
    document.addEventListener("visibilitychange", onVisibility);
    cleanups.push(() => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    });

    // Fine-pointer tilt + sheen position; touch and reduced motion stay still.
    for (const stage of all<HTMLElement>(root, ".how-stage")) {
      const scene = stage.querySelector<HTMLElement>(".how-tilt");
      if (!scene) continue;
      gsap.set(scene, { transformPerspective: 900 });
      const rotX = gsap.quickTo(scene, "rotationX", { duration: 0.55, ease: "power3.out" });
      const rotY = gsap.quickTo(scene, "rotationY", { duration: 0.55, ease: "power3.out" });
      const onMove = (event: PointerEvent) => {
        if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
        const rect = stage.getBoundingClientRect();
        const nx = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width) * 2 - 1));
        const ny = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height) * 2 - 1));
        rotY(nx * 5);
        rotX(-ny * 3.5);
        stage.style.setProperty("--how-mx", `${((nx + 1) / 2) * 100}%`);
        stage.style.setProperty("--how-my", `${((ny + 1) / 2) * 100}%`);
      };
      const onLeave = () => {
        rotX(0);
        rotY(0);
      };
      stage.addEventListener("pointermove", onMove);
      stage.addEventListener("pointerleave", onLeave);
      cleanups.push(() => {
        stage.removeEventListener("pointermove", onMove);
        stage.removeEventListener("pointerleave", onLeave);
      });
    }
  }, root);

  return () => {
    for (const fn of cleanups) fn();
    ctx.revert();
  };
}

export function useHowItWorksMotion(rootRef: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let cancelled = false;
    let cleanup: (() => void) | undefined;

    void (async () => {
      const { gsap } = await import("gsap");
      if (cancelled || !rootRef.current) return;
      cleanup = initHowItWorks(gsap, rootRef.current);
    })();

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [rootRef]);
}
