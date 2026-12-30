/**
 * "shotneo has characters" — the living landing-header wordmark
 * (components/BrandLogo.tsx, "full" variant only; studio and secondary
 * headers keep the CSS-lite hover).
 *
 * The SVG wordmark (brandLogoPaths.ts) is a cast:
 *  - the two "o"s are eyes: white eyeballs + pupils that open, blink, look
 *    at the dot and dilate like camera lenses on the capture beat;
 *  - the accent dot is the hero ball: anticipation crouch, stretch, gravity
 *    arcs, squash on every landing, a pinball run across the letter tops,
 *    and a big spinning leap home;
 *  - the letters are rubber actors: they pop in with overshoot and follow-
 *    through wobble, get squashed under the ball, dance out of line, and
 *    scatter into pieces before snapping back together.
 *
 * One master timeline, repeat: -1, 25s, five short gags with rests:
 *   0.0  Wake up        letters pop in one by one, wobble wave, eyes open
 *                       and look around, blink, dot boings
 *   5.2  Pinball        dot bounces home -> e -> n -> o -> h -> home,
 *                       squashing each letter, shadow tracking, ghost trail,
 *                       eyes tracking, then a spinning leap home
 *  10.0  Capture        ticks snap in, eyes dilate + blink like shutters,
 *                       flash + bloom + brand-colour sparkle burst, swoosh
 *                       whips out, letters hop, sheen sweep
 *  14.1  Dance wave     each letter crouches, jumps with a tilt and lands
 *                       with squash, left->right then dot-led right->left
 *  18.7  Scatter/gather letters float apart, snap back together, eyes
 *                       reopen, happy hop, swoosh + sheen, eyes close,
 *                       dot breathes — then ~1.1s of stillness before repeat
 *
 * Smoothness rules: transforms and opacity only on SVG groups (compositor-
 * friendly); no filters, no variable-font animation, no per-frame layout
 * reads, geometry is static em-unit path data. Timeline built once; paused
 * offscreen/hidden; reduced motion never initializes GSAP and the CSS rest
 * state is the plain printed wordmark. Hover is additive so the loop keeps
 * running: the root does a magnetic lean + rubber pop, the accent dot hops
 * (via .brand-logo-dot-rig) and both pupils follow the cursor (via the
 * .brand-logo-look wrapper, separate from the loop's pupil tweens).
 */
import { useEffect, type RefObject } from "react";
import { LOGO_DOT } from "./brandLogoPaths";

type Gsap = typeof import("gsap").gsap;
type CustomBounceType = typeof import("gsap/CustomBounce").CustomBounce;

const SQUASH_EASE = "brandLogoSquash";
const LOOP_END = 25;

const DOT_X = LOGO_DOT.x;

function initBrandLogoMotion(
  gsap: Gsap,
  CustomBounce: CustomBounceType,
  root: HTMLElement,
): () => void {
  const cleanups: Array<() => void> = [];

  // CustomBounce reads its CustomEase factory off the registered core
  // (gsap.parseEase("_CE")); the hook registers CustomEase first. If the
  // create ever fails, fall back to a stock ease rather than killing init.
  let squashEase = "power2.out";
  try {
    CustomBounce.create("brandLogoBounce", {
      strength: 0.55,
      squash: 2.2,
      squashID: SQUASH_EASE,
    });
    squashEase = SQUASH_EASE;
  } catch {
    /* stock ease above */
  }

  const ctx = gsap.context(() => {
    const dot = root.querySelector<SVGCircleElement>(".brand-logo-dot");
    const dotRig = root.querySelector<SVGGElement>(".brand-logo-dot-rig");
    const swoosh = root.querySelector<SVGPathElement>(".brand-logo-swoosh-path");
    const pen = root.querySelector<SVGCircleElement>(".brand-logo-pen");
    const bloom = root.querySelector<SVGCircleElement>(".brand-logo-bloom");
    const shadow = root.querySelector<SVGEllipseElement>(".brand-logo-shadow");
    const sheen = root.querySelector<HTMLElement>(".brand-logo-sheen");
    const chars = gsap.utils.toArray<SVGGElement>(root.querySelectorAll(".brand-logo-char"));
    const eyes = gsap.utils.toArray<SVGGElement>(root.querySelectorAll(".brand-logo-eye"));
    const pupils = gsap.utils.toArray<SVGCircleElement>(
      root.querySelectorAll(".brand-logo-pupil"),
    );
    const looks = gsap.utils.toArray<SVGGElement>(root.querySelectorAll(".brand-logo-look"));
    const ghosts = gsap.utils.toArray<SVGCircleElement>(
      root.querySelectorAll(".brand-logo-ghost"),
    );
    const ticks = gsap.utils.toArray<SVGGElement>(root.querySelectorAll(".brand-logo-tick"));
    const sparks = gsap.utils.toArray<SVGGElement>(root.querySelectorAll(".brand-logo-spark"));
    if (
      !dot ||
      !dotRig ||
      !swoosh ||
      !pen ||
      !bloom ||
      !shadow ||
      !sheen ||
      chars.length !== 7 ||
      eyes.length !== 2 ||
      looks.length !== 2 ||
      pupils.length !== 2
    ) {
      return;
    }

    // ---- transform origins (SVG user units / bbox) ----------------------
    gsap.set(chars, { transformOrigin: "50% 100%" });
    gsap.set(eyes, { transformOrigin: "50% 50%" });
    gsap.set(pupils, { transformOrigin: "50% 50%" });
    gsap.set(dot, { transformOrigin: "50% 100%" });
    gsap.set(bloom, { transformOrigin: "50% 50%" });
    gsap.set(shadow, { transformOrigin: "50% 50%" });
    gsap.set(sparks, { transformOrigin: "50% 50%" });
    const tickOrigins = ["0% 0%", "100% 0%", "0% 100%", "100% 100%"];
    ticks.forEach((tick, index) =>
      gsap.set(tick, { transformOrigin: tickOrigins[index] ?? "50% 50%" }),
    );

    const master = gsap.timeline({ repeat: -1, paused: true });

    // Clean initial state on every repeat (time 0) so the loop is
    // deterministic no matter where the previous cycle ended.
    master
      .set(chars, { x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1, opacity: 1 }, 0)
      .set(eyes, { opacity: 0, scaleX: 0, scaleY: 0 }, 0)
      .set(pupils, { x: 0, y: 0, scaleX: 1, scaleY: 1 }, 0)
      .set(dot, { x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1 }, 0)
      .set(ghosts, { x: 0, y: 0, opacity: 0 }, 0)
      .set(shadow, { x: 0, opacity: 0, scaleX: 1 }, 0)
      .set(ticks, { opacity: 0, scale: 1 }, 0)
      .set(bloom, { opacity: 0, scale: 0.3 }, 0)
      .set(sheen, { xPercent: -170, autoAlpha: 0 }, 0)
      .set(swoosh, { autoAlpha: 0, drawSVG: "0% 0%" }, 0)
      .set(pen, { opacity: 0 }, 0)
      .set(sparks, { x: 0, y: 0, rotation: 0, scale: 0, opacity: 0 }, 0);

    const motionVars = {
      path: swoosh,
      align: swoosh,
      alignOrigin: [0.5, 0.5] as [number, number],
    };

    const addSwoosh = (t: number, dur: number, ease: string) => {
      master
        .fromTo(
          swoosh,
          { autoAlpha: 0, drawSVG: "0% 0%" },
          { autoAlpha: 1, drawSVG: "0% 100%", duration: dur, ease, immediateRender: false },
          t,
        )
        .fromTo(
          pen,
          { opacity: 0, motionPath: { ...motionVars, start: 0, end: 0 } },
          {
            opacity: 1,
            motionPath: { ...motionVars, start: 0, end: 1 },
            duration: dur,
            ease,
            immediateRender: false,
          },
          t,
        )
        .to(pen, { opacity: 0, duration: 0.18, ease: "sine.out" }, t + dur - 0.04);
    };

    const addSwooshRetract = (t: number, dur: number) => {
      master
        .fromTo(
          swoosh,
          { drawSVG: "0% 100%" },
          { drawSVG: "100% 100%", duration: dur, ease: "power2.inOut", immediateRender: false },
          t,
        )
        .to(swoosh, { autoAlpha: 0, duration: 0.2, ease: "sine.out" }, t + dur - 0.12);
    };

    // ---- GAG 1: WAKE UP (0.0 – 5.0) ------------------------------------
    // Rubber pop-in, one letter at a time.
    chars.forEach((ch, i) => {
      const t = 0.05 + i * 0.075;
      master
        .fromTo(
          ch,
          { y: 0.42, scaleX: 0.45, scaleY: 0.25, opacity: 0 },
          {
            y: -0.05,
            scaleX: 1.1,
            scaleY: 1.18,
            opacity: 1,
            duration: 0.28,
            ease: "power3.out",
            immediateRender: false,
          },
          t,
        )
        .to(ch, { y: 0, scaleX: 1, scaleY: 1, duration: 0.85, ease: "elastic.out(1, 0.42)" }, t + 0.26);
    });

    // Follow-through wobble down the word.
    chars.forEach((ch, i) => {
      const t = 1.7 + i * 0.055;
      master
        .to(ch, { rotation: i % 2 === 0 ? -7 : 7, duration: 0.16, ease: "sine.inOut" }, t)
        .to(ch, { rotation: 0, duration: 0.55, ease: "elastic.out(1, 0.4)" }, t + 0.16);
    });

    // The o's open their eyes, look around, blink.
    master
      .to(eyes, { opacity: 1, duration: 0.04, ease: "none" }, 2.15)
      .to(eyes, { scaleX: 1, scaleY: 1, duration: 0.55, ease: "back.out(2.4)", stagger: 0.14 }, 2.15)
      .to(pupils, { x: -0.045, duration: 0.22, ease: "power2.out" }, 2.98)
      .to(eyes, { scaleY: 0.1, duration: 0.07, ease: "power2.in" }, 3.2)
      .to(eyes, { scaleY: 1, duration: 0.22, ease: "back.out(2.5)" }, 3.27)
      .to(pupils, { x: 0.045, duration: 0.3, ease: "power2.inOut" }, 3.4)
      .to(pupils, { x: 0, duration: 0.25, ease: "power2.inOut" }, 4.05);

    // Dot boings to say hello.
    master
      .to(dot, { scaleX: 1.22, scaleY: 0.74, duration: 0.14, ease: "power2.out" }, 4.0)
      .to(dot, { y: -0.28, scaleX: 0.86, scaleY: 1.18, duration: 0.2, ease: "power2.out" }, 4.14)
      .to(dot, { y: 0, duration: 0.22, ease: "power2.in" }, 4.34)
      .to(dot, { scaleX: 1.26, scaleY: 0.72, duration: 0.08, ease: "power2.out" }, 4.54)
      .to(dot, { scaleX: 1, scaleY: 1, duration: 0.55, ease: "elastic.out(1, 0.4)" }, 4.62);

    // ---- GAG 2: PINBALL (5.2 – 9.3) ------------------------------------
    // Target letter centres (em units, relative to the dot's home x).
    const targetRel = (index: number) => {
      const b = [
        [0.0367, 0.5432], // s
        [0.6213, 1.1282], // h
        [1.2054, 1.7661], // o
        [1.8036, 2.1388], // t
        [2.2103, 2.7172], // n
        [2.7944, 3.3382], // e
        [3.3934, 3.9541], // o
      ][index]!;
      return (b[0]! + b[1]!) / 2 - DOT_X;
    };

    const landSquash = (t: number) => {
      master.to(
        dot,
        { scaleX: 1.22, scaleY: 0.76, duration: 0.07, ease: "power2.out" },
        t,
      );
    };

    const hitLetter = (index: number, t: number) => {
      const ch = chars[index]!;
      master
        .to(ch, { scaleY: 0.78, scaleX: 1.14, y: 0.02, duration: 0.07, ease: "power2.out" }, t)
        .to(
          ch,
          { scaleY: 1, scaleX: 1, y: 0, duration: 0.7, ease: squashEase },
          t + 0.08,
        );
      // Neighbours lean away from the impact and spring back.
      const left = chars[index - 1];
      const right = chars[index + 1];
      if (left) {
        master
          .to(left, { rotation: -3.5, duration: 0.1, ease: "power2.out" }, t + 0.02)
          .to(left, { rotation: 0, duration: 0.5, ease: "elastic.out(1, 0.4)" }, t + 0.12);
      }
      if (right) {
        master
          .to(right, { rotation: 3.5, duration: 0.1, ease: "power2.out" }, t + 0.02)
          .to(right, { rotation: 0, duration: 0.5, ease: "elastic.out(1, 0.4)" }, t + 0.12);
      }
    };

    const addHop = (
      t: number,
      dur: number,
      fromX: number,
      fromY: number,
      toX: number,
      toY: number,
      apex: number,
      spin: number | null = null,
    ) => {
      const rise = dur * 0.46;
      const apexY = (fromY + toY) / 2 - apex;
      master
        .fromTo(
          dot,
          { x: fromX, y: fromY },
          { x: toX, duration: dur, ease: "power1.inOut", immediateRender: false },
          t,
        )
        .to(dot, { y: apexY, duration: rise, ease: "power2.out" }, t)
        .to(dot, { y: toY, duration: dur - rise, ease: "power2.in" }, t + rise)
        .to(dot, { scaleX: 0.86, scaleY: 1.18, duration: 0.13, ease: "power2.out" }, t)
        .to(dot, { scaleX: 1, scaleY: 1, duration: 0.1, ease: "power1.out" }, t + dur - 0.15);
      if (spin !== null) {
        master.to(dot, { rotation: spin, duration: dur, ease: "power1.inOut" }, t);
      }
      // Shadow tracks the dot's ground position and breathes with height.
      master
        .fromTo(
          shadow,
          { x: fromX, opacity: 0, scaleX: 1 },
          { opacity: 0.32, duration: 0.14, ease: "sine.out", immediateRender: false },
          t,
        )
        .to(shadow, { x: toX, duration: dur, ease: "power1.inOut" }, t)
        .to(shadow, { scaleX: 0.5, duration: rise, ease: "power2.out" }, t)
        .to(shadow, { scaleX: 1, duration: dur - rise, ease: "power2.in" }, t + rise);
      // Ghost echoes trailing off the launch.
      ghosts.forEach((ghost, i) => {
        const lag = 0.04 * (i + 1);
        master
          .fromTo(
            ghost,
            { x: fromX, y: fromY, opacity: i === 0 ? 0.38 : 0.2 },
            {
              x: fromX + (toX - fromX) * 0.55,
              y: apexY + 0.18,
              opacity: 0,
              duration: dur * 0.75,
              ease: "power1.out",
              immediateRender: false,
            },
            t + lag,
          );
      });
    };

    const HOP_LAND_Y = -0.54; // dot centre resting on top of the x-height (≈0.295 - r)
    const px = (index: number) => targetRel(index);

    // Crouch.
    master.to(dot, { scaleX: 1.24, scaleY: 0.72, duration: 0.16, ease: "power2.out" }, 5.2);

    // Hop 1: home → e.
    addHop(5.36, 0.65, 0, 0, px(5), HOP_LAND_Y, 0.36);
    landSquash(5.98);
    hitLetter(5, 5.99);
    master.to(pupils, { x: -0.045, y: -0.015, duration: 0.2, ease: "power2.out" }, 5.4);

    // Hop 2: e → n.
    addHop(6.08, 0.58, px(5), HOP_LAND_Y, px(4), HOP_LAND_Y, 0.32);
    landSquash(6.63);
    hitLetter(4, 6.64);

    // Hop 3: n → first o (eyes bounce as it lands).
    addHop(6.78, 0.58, px(4), HOP_LAND_Y, px(2), HOP_LAND_Y, 0.34);
    landSquash(7.33);
    hitLetter(2, 7.34);
    master
      .to(eyes, { scaleY: 0.86, duration: 0.06, ease: "power2.out" }, 7.34)
      .to(eyes, { scaleY: 1, duration: 0.5, ease: "elastic.out(1, 0.4)" }, 7.4);

    // Hop 4: o → h.
    addHop(7.48, 0.58, px(2), HOP_LAND_Y, px(1), HOP_LAND_Y, 0.32);
    landSquash(8.03);
    hitLetter(1, 8.04);

    // Hop 5: big spinning leap home.
    addHop(8.18, 1.05, px(1), HOP_LAND_Y, 0, 0, 0.72, 360);
    landSquash(9.2);
    master
      .to(dot, { scaleX: 1, scaleY: 1, duration: 0.6, ease: "elastic.out(1, 0.4)" }, 9.27)
      .set(dot, { rotation: 0 }, 9.24)
      .to(pupils, { x: 0.045, y: -0.02, duration: 0.22, ease: "power2.out" }, 8.2)
      .to(pupils, { x: 0, y: 0, duration: 0.25, ease: "power2.inOut" }, 9.25)
      .to(shadow, { opacity: 0, duration: 0.3, ease: "sine.out" }, 9.3);

    // ---- GAG 3: CAPTURE (10.0 – 13.4) ----------------------------------
    master
      .fromTo(
        ticks,
        { opacity: 0, scale: 2.2 },
        {
          opacity: 1,
          scale: 1,
          duration: 0.32,
          ease: "back.out(2.4)",
          stagger: 0.05,
          immediateRender: false,
        },
        10.0,
      )
      // Lenses dilate...
      .to(eyes, { scaleX: 1.32, scaleY: 1.32, duration: 0.22, ease: "power2.out" }, 10.28)
      .to(pupils, { scaleX: 0.62, scaleY: 0.62, duration: 0.22, ease: "power2.out" }, 10.28)
      // ...and snap like shutters.
      .to(eyes, { scaleY: 0.1, duration: 0.08, ease: "power2.in" }, 10.58)
      .to(eyes, { scaleY: 1.32, duration: 0.2, ease: "back.out(2)" }, 10.66)
      // Flash: bloom + sparkle burst.
      .fromTo(
        bloom,
        { opacity: 0, scale: 0.3 },
        { opacity: 0.68, scale: 1, duration: 0.12, ease: "sine.out", immediateRender: false },
        10.62,
      )
      .to(bloom, { opacity: 0, scale: 2.1, duration: 0.55, ease: "expo.out" }, 10.74)
      .to(ticks, { opacity: 0, scale: 1.4, duration: 0.26, ease: "power2.in", stagger: 0.03 }, 11.0);

    // Swoosh whips out for the capture.
    addSwoosh(10.6, 0.5, "power3.out");

    // Sparkles fly out from the dot in brand colours.
    sparks.forEach((spark, i) => {
      const dx = Number(spark.dataset.dx ?? 0);
      const dy = Number(spark.dataset.dy ?? 0);
      const s = Number(spark.dataset.s ?? 1);
      const spin = Number(spark.dataset.spin ?? 0);
      const t = 10.62 + i * 0.012;
      master
        .fromTo(
          spark,
          { x: 0, y: 0, rotation: 0, scale: 0, opacity: 0 },
          {
            scale: s,
            opacity: 1,
            duration: 0.16,
            ease: "back.out(3)",
            immediateRender: false,
          },
          t,
        )
        .to(spark, { x: dx, y: dy, duration: 0.85, ease: "power2.out" }, t + 0.02)
        .to(spark, { rotation: spin, duration: 0.85, ease: "power2.out" }, t + 0.02)
        .to(spark, { scale: s * 0.45, duration: 0.6, ease: "power1.in" }, t + 0.28)
        .to(spark, { opacity: 0, duration: 0.35, ease: "power1.in" }, t + 0.56);
    });

    // Letters do an excited hop wave; dot pops up and lands.
    chars.forEach((ch, i) => {
      const t = 10.66 + i * 0.045;
      master
        .to(ch, { y: -0.15, scaleY: 1.08, scaleX: 0.95, duration: 0.16, ease: "power2.out" }, t)
        .to(ch, { y: 0, scaleY: 0.88, scaleX: 1.1, duration: 0.12, ease: "power2.in" }, t + 0.16)
        .to(ch, { scaleY: 1, scaleX: 1, duration: 0.5, ease: "elastic.out(1, 0.4)" }, t + 0.28);
    });
    master
      .to(dot, { y: -0.34, scaleY: 1.14, scaleX: 0.9, duration: 0.2, ease: "power2.out" }, 10.7)
      .to(dot, { y: 0, scaleY: 1, scaleX: 1, duration: 0.25, ease: "power2.in" }, 10.9)
      .to(dot, { scaleX: 1.25, scaleY: 0.75, duration: 0.07, ease: "power2.out" }, 11.15)
      .to(dot, { scaleX: 1, scaleY: 1, duration: 0.6, ease: "elastic.out(1, 0.4)" }, 11.22);

    // Sheen sweep, eyes relax and look around.
    master
      .fromTo(
        sheen,
        { xPercent: -170, autoAlpha: 0 },
        {
          xPercent: 430,
          autoAlpha: 1,
          duration: 0.85,
          ease: "power2.inOut",
          immediateRender: false,
        },
        11.35,
      )
      .to(sheen, { autoAlpha: 0, duration: 0.15, ease: "sine.out" }, 12.1)
      .to(eyes, { scaleX: 1, scaleY: 1, duration: 0.4, ease: "elastic.out(1, 0.5)" }, 11.45)
      .to(pupils, { scaleX: 1, scaleY: 1, duration: 0.35, ease: "back.out(2)" }, 11.45)
      .to(pupils, { x: 0.045, duration: 0.25, ease: "power2.inOut" }, 11.6)
      .to(pupils, { x: -0.045, duration: 0.35, ease: "power2.inOut" }, 11.95)
      .to(pupils, { x: 0, duration: 0.25, ease: "power2.inOut" }, 12.4);

    addSwooshRetract(12.35, 0.85);

    master
      .to(eyes, { scaleY: 0.12, duration: 0.07, ease: "power2.in" }, 12.9)
      .to(eyes, { scaleY: 1, duration: 0.22, ease: "back.out(2.5)" }, 12.97);

    // ---- GAG 4: DANCE WAVE (14.1 – 17.8) -------------------------------
    const danceStep = (ch: SVGGElement, t: number, tilt: number) => {
      master
        .to(ch, { scaleY: 0.78, scaleX: 1.16, duration: 0.1, ease: "power2.in" }, t)
        .to(
          ch,
          { y: -0.26, rotation: tilt, scaleY: 1.16, scaleX: 0.88, duration: 0.22, ease: "power2.out" },
          t + 0.1,
        )
        .to(ch, { y: 0, rotation: 0, scaleY: 0.88, scaleX: 1.1, duration: 0.14, ease: "power2.in" }, t + 0.32)
        .to(ch, { scaleY: 1, scaleX: 1, duration: 0.45, ease: "elastic.out(1, 0.38)" }, t + 0.46);
    };

    // Pass 1: left → right, dot jumps last.
    chars.forEach((ch, i) => danceStep(ch, 14.1 + i * 0.12, i % 2 === 0 ? -13 : 13));
    const dotDance = (t: number) => {
      master
        .to(dot, { scaleX: 1.22, scaleY: 0.74, duration: 0.1, ease: "power2.in" }, t)
        .to(dot, { y: -0.42, scaleX: 0.86, scaleY: 1.18, rotation: 360, duration: 0.24, ease: "power2.out" }, t + 0.1)
        .to(dot, { y: 0, duration: 0.16, ease: "power2.in" }, t + 0.34)
        .to(dot, { scaleX: 1.24, scaleY: 0.76, rotation: 360, duration: 0.07, ease: "power2.out" }, t + 0.5)
        .set(dot, { rotation: 0 }, t + 0.58);
    };
    dotDance(14.94);
    master
      .to(dot, { scaleX: 1, scaleY: 1, duration: 0.5, ease: "elastic.out(1, 0.4)" }, 15.58)
      .to(pupils, { x: -0.045, duration: 0.7, ease: "sine.inOut" }, 14.2)
      .to(pupils, { x: 0.045, duration: 0.8, ease: "sine.inOut" }, 15.05);

    // Pass 2: dot leads, letters right → left.
    dotDance(16.05);
    for (let i = 6; i >= 0; i--) {
      const order = 6 - i;
      danceStep(chars[i]!, 16.3 + order * 0.11, (order + i) % 2 === 0 ? 12 : -12);
    }
    master
      .to(dot, { scaleX: 1, scaleY: 1, duration: 0.5, ease: "elastic.out(1, 0.4)" }, 16.69)
      .to(pupils, { x: -0.045, duration: 0.8, ease: "sine.inOut" }, 16.4)
      .to(pupils, { x: 0, duration: 0.25, ease: "power2.inOut" }, 17.85);

    // The eyes glance at each other, share a blink.
    if (pupils.length >= 2) {
      const [leftEye, rightEye] = pupils;
      master
        .to(leftEye!, { x: 0.03, y: 0.012, duration: 0.24, ease: "power2.inOut" }, 17.95)
        .to(rightEye!, { x: -0.03, y: 0.012, duration: 0.24, ease: "power2.inOut" }, 17.95)
        .to(eyes, { scaleY: 0.1, duration: 0.07, ease: "power2.in" }, 18.32)
        .to(eyes, { scaleY: 1, duration: 0.2, ease: "back.out(2.5)" }, 18.38);
    }

    // ---- GAG 5: SCATTER & REASSEMBLE (18.75 – 23.9) --------------------
    const scatter = [
      { x: -0.34, y: -0.42, r: -24 },
      { x: -0.13, y: -0.66, r: 15 },
      { x: -0.28, y: -0.32, r: -19 },
      { x: 0.06, y: -0.76, r: 26 },
      { x: 0.15, y: -0.4, r: 13 },
      { x: 0.24, y: -0.62, r: -20 },
      { x: 0.33, y: -0.36, r: 18 },
    ];
    chars.forEach((ch, i) => {
      const s = scatter[i]!;
      const t = 18.75 + i * 0.03;
      master
        .to(ch, { x: s.x, y: s.y, rotation: s.r, duration: 0.6, ease: "power2.out" }, t)
        .to(
          ch,
          { y: s.y - 0.06, rotation: s.r + (i % 2 === 0 ? -6 : 6), duration: 0.55, ease: "sine.inOut" },
          t + 0.62,
        );
    });
    master
      .to(eyes, { scaleX: 0, scaleY: 0, duration: 0.2, ease: "back.in(2)", stagger: 0.05 }, 18.8)
      .to(pupils, { x: 0, y: 0, duration: 0.01 }, 18.86)
      .to(dot, { y: -0.5, scaleX: 0.86, scaleY: 1.18, duration: 0.34, ease: "power2.out" }, 18.78)
      .to(dot, { y: 0, duration: 0.3, ease: "bounce.out" }, 19.12)
      .to(dot, { scaleX: 1.22, scaleY: 0.76, duration: 0.07, ease: "power2.out" }, 19.44)
      .to(dot, { scaleX: 1, scaleY: 1, duration: 0.55, ease: "elastic.out(1, 0.4)" }, 19.51)
      .to(dot, { y: -0.28, duration: 0.22, ease: "power2.out" }, 20.95)
      .to(dot, { y: 0, duration: 0.22, ease: "power2.in" }, 21.17)
      .to(dot, { scaleX: 1.22, scaleY: 0.76, duration: 0.07, ease: "power2.out" }, 21.38)
      .to(dot, { scaleX: 1, scaleY: 1, duration: 0.55, ease: "elastic.out(1, 0.4)" }, 21.45);

    chars.forEach((ch, i) => {
      const t = 20.0 + i * 0.07;
      master
        .to(ch, { x: 0, y: 0, rotation: 0, duration: 0.6, ease: "back.out(1.7)" }, t)
        .to(ch, { scaleY: 1.14, scaleX: 0.9, duration: 0.12, ease: "power2.out" }, t + 0.46)
        .to(ch, { scaleY: 1, scaleX: 1, duration: 0.5, ease: "elastic.out(1, 0.4)" }, t + 0.58);
    });

    master
      .to(eyes, { scaleX: 1, scaleY: 1, duration: 0.5, ease: "back.out(2.4)", stagger: 0.1 }, 21.2)
      .to(pupils, { x: 0.04, duration: 0.22, ease: "power2.out" }, 21.8)
      .to(pupils, { x: -0.04, duration: 0.32, ease: "power2.inOut" }, 22.05)
      .to(pupils, { x: 0, duration: 0.22, ease: "power2.inOut" }, 22.42);

    // Happy finish: wave hop, swoosh, sheen.
    chars.forEach((ch, i) => {
      const t = 21.7 + i * 0.04;
      master
        .to(ch, { y: -0.075, duration: 0.12, ease: "sine.out" }, t)
        .to(ch, { y: 0, duration: 0.32, ease: "bounce.out" }, t + 0.12);
    });
    addSwoosh(21.75, 0.5, "power3.out");
    master
      .fromTo(
        sheen,
        { xPercent: -170, autoAlpha: 0 },
        {
          xPercent: 430,
          autoAlpha: 1,
          duration: 0.75,
          ease: "power2.inOut",
          immediateRender: false,
        },
        21.9,
      )
      .to(sheen, { autoAlpha: 0, duration: 0.15, ease: "sine.out" }, 22.6);

    addSwooshRetract(22.55, 0.7);

    // Eyes close, dot takes a breath, stillness.
    master
      .to(eyes, { scaleX: 0, scaleY: 0, duration: 0.22, ease: "back.in(2)" }, 23.15)
      .to(dot, { scaleX: 1.14, scaleY: 0.84, duration: 0.16, ease: "sine.out" }, 23.2)
      .to(dot, { scaleX: 1, scaleY: 1, duration: 0.5, ease: "elastic.out(1, 0.45)" }, 23.36);

    master.addLabel("rest", 23.9);
    master.set({}, {}, LOOP_END);

    const clearAll = () => {
      const nodes = [
        ...chars,
        ...eyes,
        ...pupils,
        ...looks,
        ...ghosts,
        ...ticks,
        ...sparks,
        dot,
        dotRig,
        swoosh,
        pen,
        bloom,
        shadow,
        sheen,
      ];
      gsap.set(nodes, { clearProps: "all" });
    };

    // ---- visibility / pause control ------------------------------------
    let visible = true;
    const sync = () => {
      if (!visible || document.hidden) master.pause();
      else master.play();
    };
    sync();

    // ---- hover/focus: cursor-following pupils, dot hop, rubber pop ------
    // Every hover motion is additive so the master loop keeps running:
    //  - root: magnetic lean + rubber pop (scale/x/y),
    //  - .brand-logo-look (wraps each pupil): look offset toward the cursor,
    //    separate from the loop's own pupil x/y/scale tweens,
    //  - .brand-logo-dot-rig (wraps the dot): happy hop on enter, separate
    //    from the loop's dot bounces.
    const host: HTMLElement = root.closest<HTMLElement>("a") ?? root;
    const dotHop = () => {
      gsap.killTweensOf(dotRig);
      gsap.to(dotRig, {
        keyframes: [
          { y: -0.16, duration: 0.16, ease: "power2.out" },
          { y: 0, duration: 0.44, ease: "bounce.out" },
        ],
        onComplete: () => gsap.set(dotRig, { clearProps: "transform" }),
      });
    };
    const onEnter = () => {
      gsap.fromTo(
        root,
        { scale: 0.94 },
        {
          scale: 1,
          duration: 0.6,
          ease: "elastic.out(1, 0.45)",
          immediateRender: false,
          overwrite: false,
          clearProps: "scale",
        },
      );
      dotHop();
    };
    host.addEventListener("pointerenter", onEnter);
    host.addEventListener("focusin", onEnter);

    type Quick = ReturnType<Gsap["quickTo"]>;
    let leanX: Quick | null = null;
    let leanY: Quick | null = null;
    let lookX: Quick[] | null = null;
    let lookY: Quick[] | null = null;
    const makeQuick = () => {
      if (!leanX || !leanY || !lookX || !lookY) {
        leanX = gsap.quickTo(root, "x", { duration: 0.45, ease: "power3.out" });
        leanY = gsap.quickTo(root, "y", { duration: 0.45, ease: "power3.out" });
        lookX = looks.map((look) =>
          gsap.quickTo(look, "x", { duration: 0.32, ease: "power3.out" }),
        );
        lookY = looks.map((look) =>
          gsap.quickTo(look, "y", { duration: 0.32, ease: "power3.out" }),
        );
      }
      return { leanX, leanY, lookX, lookY };
    };
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
      const rect = root.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const q = makeQuick();
      const nx = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width) * 2 - 1));
      const ny = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height) * 2 - 1));
      q.leanX(nx * 4);
      q.leanY(ny * 2.5);
      // Each pupil looks from its eye's centre toward the pointer. Offset
      // saturates once the pointer is ~70 CSS px away; limits (0.036 /
      // 0.026 em) keep the pupil r=0.05 inside the r=0.102 eyeball.
      looks.forEach((look, index) => {
        const eye = look.closest<SVGGElement>(".brand-logo-eye") ?? look;
        const eyeRect = eye.getBoundingClientRect();
        const dx = event.clientX - (eyeRect.left + eyeRect.width / 2);
        const dy = event.clientY - (eyeRect.top + eyeRect.height / 2);
        const dist = Math.hypot(dx, dy);
        if (dist < 0.001) {
          q.lookX[index]?.(0);
          q.lookY[index]?.(0);
          return;
        }
        const reach = Math.min(1, dist / 70);
        q.lookX[index]?.((dx / dist) * reach * 0.036);
        q.lookY[index]?.((dy / dist) * reach * 0.026);
      });
    };
    const onLeave = () => {
      leanX = null;
      leanY = null;
      lookX = null;
      lookY = null;
      gsap.killTweensOf([root, dotRig, ...looks]);
      gsap.to(root, {
        x: 0,
        y: 0,
        scale: 1,
        duration: 0.7,
        ease: "elastic.out(1, 0.4)",
        clearProps: "transform",
      });
      for (const look of looks) {
        gsap.to(look, {
          x: 0,
          y: 0,
          duration: 0.45,
          ease: "power3.out",
          clearProps: "transform",
        });
      }
      gsap.to(dotRig, { y: 0, duration: 0.2, ease: "power2.out", clearProps: "transform" });
    };
    if (finePointer) {
      host.addEventListener("pointermove", onMove);
      host.addEventListener("pointerleave", onLeave);
    }

    // ---- reduced motion toggled mid-session: stop and go static --------
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMqChange = (event: MediaQueryListEvent) => {
      if (!event.matches) return;
      master.kill();
      gsap.killTweensOf([root, dotRig, ...looks]);
      clearAll();
    };
    mq.addEventListener("change", onMqChange);

    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = Boolean(entry?.isIntersecting);
        sync();
      },
      { threshold: 0.05 },
    );
    observer.observe(root);
    document.addEventListener("visibilitychange", sync);

    cleanups.push(
      () => host.removeEventListener("pointerenter", onEnter),
      () => host.removeEventListener("focusin", onEnter),
      () => host.removeEventListener("pointermove", onMove),
      () => host.removeEventListener("pointerleave", onLeave),
      () => mq.removeEventListener("change", onMqChange),
      () => observer.disconnect(),
      () => document.removeEventListener("visibilitychange", sync),
      () => gsap.killTweensOf([root, dotRig, ...looks]),
      () => {
        master.kill();
        clearAll();
      },
    );
  }, root);

  return () => {
    for (const fn of cleanups) fn();
    ctx.revert();
  };
}

export function useBrandLogoMotion(
  rootRef: RefObject<HTMLElement | null>,
  enabled: boolean,
): void {
  useEffect(() => {
    if (!enabled) return;
    const root = rootRef.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let cancelled = false;
    let cleanup: (() => void) | undefined;

    void (async () => {
      const [
        { gsap },
        { DrawSVGPlugin },
        { MotionPathPlugin },
        { CustomBounce },
        { CustomEase },
      ] = await Promise.all([
        import("gsap"),
        import("gsap/DrawSVGPlugin"),
        import("gsap/MotionPathPlugin"),
        import("gsap/CustomBounce"),
        import("gsap/CustomEase"),
      ]);
      if (cancelled || !rootRef.current) return;
      gsap.registerPlugin(CustomEase, DrawSVGPlugin, MotionPathPlugin);
      cleanup = initBrandLogoMotion(gsap, CustomBounce, rootRef.current);
    })();

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [enabled, rootRef]);
}
