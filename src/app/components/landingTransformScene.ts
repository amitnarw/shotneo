/**
 * Three.js scene for the raw → Play circular fan.
 *
 * Loaded lazily by LandingTransform only when the section approaches the
 * viewport. The canvas is transparent: the field, headline, CTA, beam, wash
 * and dust stay in the DOM, while the cards themselves become true rounded
 * slabs with bevels, glass highlights and lighting.
 */

import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  TRANSFORM_ASPECT,
  TRANSFORM_CAMERA,
  TRANSFORM_DRIFT_SPEED,
  TRANSFORM_FIGURES,
  transformCardPose,
  transformCardScale,
  transformFigurePairIds,
  transformGreenWeight,
  transformProjectedX,
  transformSplitFraction,
  transformWrapU,
  type TransformPair,
} from "./transformLayout";

export interface TransformSceneOptions {
  /** Full-bleed stage element whose box the canvas fills. */
  stage: HTMLElement;
  canvas: HTMLCanvasElement;
  pairs: readonly TransformPair[];
  centrePairIndex: number;
  /** Called once the first textured frame is on screen. */
  onReady?: () => void;
}

interface SceneTheme {
  edge: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  keyColor: number;
  keyIntensity: number;
  rimColor: number;
  rimIntensity: number;
  environment: number;
  sheen: number;
  sheenColor: [number, number, number];
  greenTint: [number, number, number];
}

const THEMES: Record<"light" | "dark", SceneTheme> = {
  light: {
    edge: 0xd2cbbc,
    hemiSky: 0xffffff,
    hemiGround: 0xd7d0c0,
    hemiIntensity: 1.05,
    keyColor: 0xfff4e4,
    keyIntensity: 2.25,
    rimColor: 0xe7efff,
    rimIntensity: 0.8,
    environment: 0.62,
    sheen: 0.105,
    sheenColor: [1, 1, 1],
    greenTint: [0.82, 0.9, 0.56],
  },
  dark: {
    edge: 0x343531,
    hemiSky: 0xdfe8d4,
    hemiGround: 0x10110d,
    hemiIntensity: 0.72,
    keyColor: 0xfff4e0,
    keyIntensity: 1.65,
    rimColor: 0xcff67f,
    rimIntensity: 1.65,
    environment: 0.78,
    sheen: 0.145,
    sheenColor: [0.93, 0.97, 0.9],
    greenTint: [0.68, 0.8, 0.44],
  },
};

const FRONT_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRONT_FRAGMENT = /* glsl */ `
  precision highp float;

  uniform sampler2D uRaw;
  uniform sampler2D uPlay;
  uniform vec2 uRawScale;
  uniform vec2 uRawOffset;
  uniform float uSplit;
  uniform float uGreen;
  uniform float uGlint;
  uniform float uSheen;
  uniform vec3 uSheenColor;
  uniform vec3 uGreenTint;

  varying vec2 vUv;

  float luma(vec3 c) {
    return dot(c, vec3(0.299, 0.587, 0.114));
  }

  void main() {
    vec3 raw = texture2D(uRaw, vUv * uRawScale + uRawOffset).rgb;
    vec3 play = texture2D(uPlay, vUv).rgb;

    // Raw captures read as monochrome phone screens; Play renders keep their
    // template colour. Neither is cropped or stretched: both textures share
    // the card's true source aspect.
    float rawL = luma(raw);
    raw = clamp((vec3(rawL) - 0.5) * 1.04 + 0.5, 0.0, 1.0) * 1.065;
    play = mix(vec3(luma(play)), play, 1.035);

    float edge = max(fwidth(vUv.x) * 1.2, 0.0008);
    float playMix;
    if (uSplit <= 0.0005) {
      playMix = 1.0;
    } else if (uSplit >= 0.9995) {
      playMix = 0.0;
    } else {
      playMix = smoothstep(uSplit - edge, uSplit + edge, vUv.x);
    }

    vec3 col = mix(raw, play, playMix);

    // Olive wash centered on the conversion beam.
    vec3 washed = vec3(luma(col)) * uGreenTint;
    col = mix(col, washed, clamp(uGreen, 0.0, 1.0) * 0.8);

    // Soft glass: a diagonal reflection band that travels with the card plus
    // a gentle top-edge lift. Kept subtle so screenshot text stays crisp.
    float bandPos = mix(-0.3, 1.3, clamp(uGlint, 0.0, 1.0));
    float diag = vUv.x * 0.88 + (1.0 - vUv.y) * 0.22;
    float band = exp(-pow((diag - bandPos) / 0.13, 2.0));
    float lift = smoothstep(0.7, 1.0, vUv.y) * 0.62
      + smoothstep(0.25, 0.0, vUv.y) * 0.12;
    col += uSheenColor * uSheen * (band * 0.9 + lift);

    gl_FragColor = vec4(col, 1.0);
  }
`;

function roundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const r = Math.min(radius, width / 2, height / 2);
  const x = -width / 2;
  const y = -height / 2;
  const s = new THREE.Shape();
  s.moveTo(x + r, y);
  s.lineTo(x + width - r, y);
  s.quadraticCurveTo(x + width, y, x + width, y + r);
  s.lineTo(x + width, y + height - r);
  s.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  s.lineTo(x + r, y + height);
  s.quadraticCurveTo(x, y + height, x, y + height - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

interface PairGeometry {
  backing: THREE.ExtrudeGeometry;
  front: THREE.ShapeGeometry;
  /** Local z of the slab's front face. */
  frontZ: number;
}

interface PairAsset {
  pair: TransformPair;
  rawTex: THREE.Texture;
  playTex: THREE.Texture;
  aspect: number;
  /** UV cover fit for the raw texture if a future capture differs in aspect. */
  rawScale: [number, number];
  rawOffset: [number, number];
  geometry: PairGeometry;
  /** Local z of the image plane (slightly proud of the slab face). */
  imageZ: number;
}

interface CardView {
  group: THREE.Group;
  material: THREE.ShaderMaterial;
  asset: PairAsset;
}

function makePairGeometry(cardAspect: number): PairGeometry {
  const h = 1 / cardAspect;

  // Rounded slab: an extruded rounded rectangle with a soft bevel all round.
  const backing = new THREE.ExtrudeGeometry(roundedRectShape(1, h, 0.074), {
    depth: 0.056,
    steps: 1,
    curveSegments: 10,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.008,
    bevelSegments: 4,
  });
  backing.center();
  backing.computeBoundingBox();
  const frontZ = backing.boundingBox?.max.z ?? 0.04;

  // Image face: same rounded shape, inset slightly so the bevel reads as a
  // rim of material around the screen.
  const faceW = 0.982;
  const faceH = h - 0.018;
  const faceR = Math.max(0.04, 0.074 * 0.86);
  const front = new THREE.ShapeGeometry(roundedRectShape(faceW, faceH, faceR), 12);
  const pos = front.getAttribute("position");
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = pos.getX(i) / faceW + 0.5;
    uv[i * 2 + 1] = pos.getY(i) / faceH + 0.5;
  }
  front.setAttribute("uv", new THREE.BufferAttribute(uv, 2));

  return { backing, front, frontZ };
}

function coverUv(
  sourceAspect: number,
  targetAspect: number,
): { scale: [number, number]; offset: [number, number] } {
  let sx = 1;
  let sy = 1;
  if (sourceAspect > targetAspect) sx = targetAspect / sourceAspect;
  else if (sourceAspect < targetAspect) sy = sourceAspect / targetAspect;
  return { scale: [sx, sy], offset: [(1 - sx) / 2, (1 - sy) / 2] };
}

export async function mountTransformScene(
  options: TransformSceneOptions,
): Promise<() => void> {
  const { stage, canvas, pairs, centrePairIndex, onReady } = options;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;

  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const loader = new THREE.TextureLoader();

  const loadTexture = async (src: string, anisotropy: number): Promise<THREE.Texture> => {
    const tex = await loader.loadAsync(src);
    // The front is drawn by our own shader, which outputs display-referred
    // values directly (the same values authored in the WebP files).
    tex.colorSpace = THREE.NoColorSpace;
    tex.anisotropy = anisotropy;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;
    return tex;
  };

  let assets: PairAsset[];
  try {
    assets = await Promise.all(
      pairs.map(async (pair) => {
        const [rawTex, playTex] = await Promise.all([
          loadTexture(pair.rawSrc, maxAniso),
          loadTexture(pair.playSrc, maxAniso),
        ]);
        const playImage = playTex.image as { width?: number; height?: number };
        const rawImage = rawTex.image as { width?: number; height?: number };
        const playAspect =
          playImage.width && playImage.height
            ? playImage.width / playImage.height
            : TRANSFORM_ASPECT;
        const rawAspect =
          rawImage.width && rawImage.height
            ? rawImage.width / rawImage.height
            : playAspect;
        const geometry = makePairGeometry(playAspect);
        const fit = coverUv(rawAspect, playAspect);
        return {
          pair,
          rawTex,
          playTex,
          aspect: playAspect,
          rawScale: fit.scale,
          rawOffset: fit.offset,
          geometry,
          imageZ: geometry.frontZ + 0.003,
        };
      }),
    );
  } catch (error) {
    renderer.dispose();
    throw error;
  }

  const disposePairAssets = () => {
    for (const asset of assets) {
      asset.rawTex.dispose();
      asset.playTex.dispose();
      asset.geometry.backing.dispose();
      asset.geometry.front.dispose();
    }
  };

  const assetById = new Map(assets.map((asset) => [asset.pair.id, asset]));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new RoomEnvironment();
  const envRT = pmrem.fromScene(envScene, 0.04);
  scene.environment = envRT.texture;
  envScene.dispose();
  pmrem.dispose();

  const hemi = new THREE.HemisphereLight(0xffffff, 0xcccccc, 1);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xffffff, 1);
  key.position.set(-3.2, 4.2, 5.6);
  scene.add(key);
  scene.add(key.target);

  const rim = new THREE.DirectionalLight(0xffffff, 1);
  rim.position.set(4.2, 2.8, -2.6);
  scene.add(rim);

  const edgeMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xd2cbbc,
    roughness: 0.32,
    metalness: 0.24,
    clearcoat: 0.9,
    clearcoatRoughness: 0.22,
    envMapIntensity: 0.9,
  });

  const cardRoot = new THREE.Group();
  scene.add(cardRoot);

  const makeFrontMaterial = (asset: PairAsset): THREE.ShaderMaterial =>
    new THREE.ShaderMaterial({
      vertexShader: FRONT_VERTEX,
      fragmentShader: FRONT_FRAGMENT,
      toneMapped: false,
      depthTest: true,
      depthWrite: true,
      side: THREE.FrontSide,
      uniforms: {
        uRaw: { value: asset.rawTex },
        uPlay: { value: asset.playTex },
        uRawScale: { value: new THREE.Vector2(asset.rawScale[0], asset.rawScale[1]) },
        uRawOffset: { value: new THREE.Vector2(asset.rawOffset[0], asset.rawOffset[1]) },
        uSplit: { value: 0.5 },
        uGreen: { value: 1 },
        uGlint: { value: 0.5 },
        uSheen: { value: THEMES.light.sheen },
        uSheenColor: { value: new THREE.Vector3(1, 1, 1) },
        uGreenTint: { value: new THREE.Vector3(0.82, 0.9, 0.56) },
      },
    });

  let cards: CardView[] = [];

  const disposeCards = () => {
    for (const card of cards) {
      cardRoot.remove(card.group);
      card.material.dispose();
    }
    cards = [];
  };

  const buildCards = () => {
    disposeCards();
    // The circular wall has a fixed eleven-figure loop: at ±5.5 pitches it
    // wraps well beyond either viewport edge, so the loop is seamless
    // without a fade.
    const pairIds = transformFigurePairIds(
      TRANSFORM_FIGURES,
      pairs,
      centrePairIndex,
    );
    for (let i = 0; i < TRANSFORM_FIGURES; i++) {
      const asset = assetById.get(pairIds[i] ?? "") ?? assets[i % assets.length]!;
      const material = makeFrontMaterial(asset);
      const group = new THREE.Group();

      const backing = new THREE.Mesh(asset.geometry.backing, edgeMaterial);
      group.add(backing);

      const face = new THREE.Mesh(asset.geometry.front, material);
      face.position.z = asset.imageZ;
      group.add(face);

      cardRoot.add(group);
      cards.push({ group, material, asset });
    }
  };

  const currentTheme = (): SceneTheme =>
    document.documentElement.dataset.theme === "dark" ? THEMES.dark : THEMES.light;

  const applyTheme = () => {
    const t = currentTheme();
    edgeMaterial.color.setHex(t.edge);

    hemi.color.setHex(t.hemiSky);
    hemi.groundColor.setHex(t.hemiGround);
    hemi.intensity = t.hemiIntensity;
    key.color.setHex(t.keyColor);
    key.intensity = t.keyIntensity;
    rim.color.setHex(t.rimColor);
    rim.intensity = t.rimIntensity;
    scene.environmentIntensity = t.environment;

    for (const card of cards) {
      const u = card.material.uniforms;
      u.uSheen!.value = t.sheen;
      (u.uSheenColor!.value as THREE.Vector3).set(...t.sheenColor);
      (u.uGreenTint!.value as THREE.Vector3).set(...t.greenTint);
    }
  };

  // View geometry, recomputed on resize. The camera sits on the cylinder
  // axis, TRANSFORM_CAMERA card-widths in front of the beam plane, while the
  // wall is pushed back by TRANSFORM_RETREAT so the middle cards recede. The
  // CSS stage height is tuned to the same 30° camera, so one world unit at
  // the beam plane lands at --t-card-w and the fan keeps its circular
  // perspective at every breakpoint.
  const FOV = 30;
  const TAN_HALF_FOV = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
  let worldWidth = 8;
  let worldHeight = 1;
  let phase = 0;

  const updateView = () => {
    const viewW = Math.max(1, stage.clientWidth);
    const viewH = Math.max(1, stage.clientHeight);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(viewW, viewH, false);

    camera.aspect = viewW / viewH;
    camera.position.set(0, 0, TRANSFORM_CAMERA);
    camera.lookAt(0, 0, 0);
    camera.near = 0.5;
    camera.far = 30;
    camera.updateProjectionMatrix();

    worldHeight = 2 * TRANSFORM_CAMERA * TAN_HALF_FOV;
    worldWidth = worldHeight * camera.aspect;
  };

  const applyPhase = (nextPhase: number) => {
    if (cards.length === 0) return;
    const halfWorld = worldWidth * 0.5;
    const halfCount = (cards.length - 1) / 2;
    for (let i = 0; i < cards.length; i++) {
      const card = cards[i]!;
      const u = transformWrapU(i - halfCount + nextPhase, cards.length);
      const pose = transformCardPose(u);
      const projectedX = transformProjectedX(pose);

      card.group.position.set(pose.x, 0, pose.z);
      card.group.rotation.set(0, pose.rotateY, 0);
      // Once a card is fully past the edge it can sleep until the loop wraps
      // it in from the other side.
      const projectedHalfWidth = transformCardScale(pose.z) * 0.5;
      card.group.visible =
        Math.abs(projectedX) < halfWorld + projectedHalfWidth + 0.9;

      const uniforms = card.material.uniforms;
      uniforms.uSplit!.value = transformSplitFraction(
        pose.x,
        pose.rotateY,
        card.asset.imageZ,
      );
      uniforms.uGreen!.value = transformGreenWeight(u);
      uniforms.uGlint!.value = Math.max(
        0,
        Math.min(1, (projectedX / Math.max(0.001, halfWorld)) * 0.5 + 0.5),
      );
    }
  };

  let disposed = false;
  let raf = 0;
  let lastTime = 0;
  let onScreen = true;
  let reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced) phase = 0;

  const shouldRun = () => !disposed && onScreen && !document.hidden && !reduced;

  const renderFrame = () => {
    if (disposed) return;
    applyPhase(phase);
    renderer.render(scene, camera);
  };

  const tick = (now: number) => {
    raf = 0;
    if (!shouldRun()) return;
    const dt = Math.min(Math.max(0, now - lastTime), 64) / 1000;
    lastTime = now;
    phase += dt * TRANSFORM_DRIFT_SPEED;
    applyPhase(phase);
    renderer.render(scene, camera);
    raf = requestAnimationFrame(tick);
  };

  const schedule = () => {
    if (raf || !shouldRun()) return;
    lastTime = performance.now();
    raf = requestAnimationFrame(tick);
  };

  const onMotionChange = (event: MediaQueryListEvent) => {
    reduced = event.matches;
    if (reduced) {
      cancelAnimationFrame(raf);
      raf = 0;
      phase = 0;
      renderFrame();
    } else {
      schedule();
    }
  };
  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  motionQuery.addEventListener("change", onMotionChange);

  const onVisibility = () => {
    if (document.hidden) {
      cancelAnimationFrame(raf);
      raf = 0;
    } else {
      schedule();
    }
  };
  document.addEventListener("visibilitychange", onVisibility);

  const intersection = new IntersectionObserver(
    ([entry]) => {
      onScreen = entry?.isIntersecting ?? false;
      if (onScreen) schedule();
      else {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    },
    { threshold: 0.02 },
  );
  intersection.observe(stage);

  const themeObserver = new MutationObserver(() => {
    applyTheme();
    renderFrame();
  });
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });

  let resizeRaf = 0;
  const resizeObserver = new ResizeObserver(() => {
    if (resizeRaf) return;
    resizeRaf = requestAnimationFrame(() => {
      resizeRaf = 0;
      if (disposed) return;
      updateView();
      renderFrame();
    });
  });
  resizeObserver.observe(stage);

  buildCards();
  updateView();
  applyTheme();
  renderFrame();
  schedule();
  onReady?.();

  return () => {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(raf);
    if (resizeRaf) cancelAnimationFrame(resizeRaf);
    raf = 0;
    resizeObserver.disconnect();
    intersection.disconnect();
    themeObserver.disconnect();
    motionQuery.removeEventListener("change", onMotionChange);
    document.removeEventListener("visibilitychange", onVisibility);
    disposeCards();
    edgeMaterial.dispose();
    envRT.dispose();
    scene.environment = null;
    scene.clear();
    disposePairAssets();
    renderer.dispose();
  };
}
