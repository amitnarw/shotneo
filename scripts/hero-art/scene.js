/**
 * Offline three.js scenes for the landing hero fan cards.
 *
 * Loaded in headless Chrome by scripts/render-hero-art.mjs. Each builder
 * returns a small glossy toy-like character on a transparent background;
 * the renderer script saves it as PNG and make-landing-assets.ts composites
 * it into the final poster (ground, headline, phone screenshot).
 *
 * window.__renderCard(id) -> PNG data URL (1100x1100, alpha preserved).
 */
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const SIZE = 1100;

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  alpha: true,
  preserveDrawingBuffer: true,
});
renderer.setPixelRatio(1);
renderer.setSize(SIZE, SIZE, false);
renderer.setClearColor(0x000000, 0);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const pmrem = new THREE.PMREMGenerator(renderer);
const envScene = new RoomEnvironment();
const envTexture = pmrem.fromScene(envScene, 0.04).texture;
pmrem.dispose();

const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
camera.position.set(0, 0.25, 8.4);
camera.lookAt(0, -0.05, 0);

/* ------------------------------------------------------------ materials */

function gloss(color, opts = {}) {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.24,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.12,
    ...opts,
  });
}

function satin(color, opts = {}) {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.52,
    metalness: 0,
    clearcoat: 0.35,
    clearcoatRoughness: 0.45,
    ...opts,
  });
}

function darkGloss(color = 0x14141f) {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.1,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
  });
}

function whiteGloss() {
  return new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.14,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
  });
}

function glow(color, intensity = 1.4) {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: intensity,
    roughness: 0.35,
  });
}

/* -------------------------------------------------------------- helpers */

function add(parent, geometry, material, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1]) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(pos[0], pos[1], pos[2]);
  mesh.rotation.set(rot[0], rot[1], rot[2]);
  mesh.scale.set(scale[0], scale[1], scale[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function sphere(r, segments = 48) {
  return new THREE.SphereGeometry(r, segments, segments);
}

function starGeometry(outer = 0.5, inner = 0.24, depth = 0.16) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSize: 0.07,
    bevelThickness: 0.07,
    bevelSegments: 6,
    curveSegments: 16,
  });
  geometry.center();
  return geometry;
}

function leafGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(0.32, 0.08, 0.52, 0.36, 0.55, 0.62);
  shape.bezierCurveTo(0.28, 0.62, 0.04, 0.42, 0, 0);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.1,
    bevelEnabled: true,
    bevelSize: 0.05,
    bevelThickness: 0.05,
    bevelSegments: 5,
    curveSegments: 16,
  });
  geometry.center();
  return geometry;
}

function addCheeks(group, { y, z, x = 0.7, color = 0xff8fa3 }) {
  const mat = satin(color, { roughness: 0.7, clearcoat: 0 });
  for (const sx of [-1, 1]) {
    add(group, sphere(0.17, 24), mat, [sx * x, y, z], [0, 0, 0], [1, 0.62, 0.3]);
  }
}

function addSmile(group, { x = 0, y = -0.26, z = 1, r = 0.23, tube = 0.05, color = 0x14141f }) {
  add(
    group,
    new THREE.TorusGeometry(r, tube, 16, 48, Math.PI),
    darkGloss(color),
    [x, y, z],
    [0, 0, Math.PI],
  );
}

function addGlasses(group, { x = 0, y = 0.18, z = 0.95, r = 0.33, tube = 0.075, gap = 0.42 }) {
  const frame = darkGloss();
  const lensMat = new THREE.MeshPhysicalMaterial({
    color: 0x1a2032,
    roughness: 0.06,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    transparent: true,
    opacity: 0.9,
  });
  for (const sx of [-1, 1]) {
    add(group, new THREE.TorusGeometry(r, tube, 22, 72), frame, [x + sx * gap, y, z]);
    add(
      group,
      new THREE.CircleGeometry(r * 0.9, 48),
      lensMat,
      [x + sx * gap, y, z + 0.004],
    );
    // Eye glints inside each lens.
    add(group, sphere(0.075, 20), whiteGloss(), [x + sx * gap - 0.11, y + 0.12, z + 0.03], [0, 0, 0], [1, 1, 0.4]);
    add(group, sphere(0.04, 16), whiteGloss(), [x + sx * gap + 0.09, y - 0.08, z + 0.03], [0, 0, 0], [1, 1, 0.4]);
  }
  add(
    group,
    new THREE.CylinderGeometry(tube * 0.82, tube * 0.82, gap * 2 - r * 2 + 0.1, 20),
    frame,
    [x, y + 0.02, z],
    [0, 0, Math.PI / 2],
  );
}

function addFloaters(group, list) {
  for (const f of list) {
    const mat = f.glow ? glow(f.color, 1.2) : gloss(f.color);
    if (f.kind === "sphere") {
      add(group, sphere(f.size ?? 0.2, 32), mat, f.pos, [0, 0, 0]);
    } else if (f.kind === "star") {
      add(group, starGeometry(f.size ?? 0.42, (f.size ?? 0.42) * 0.46, 0.14), mat, f.pos, f.rot ?? [0.1, 0.2, 0.1]);
    } else if (f.kind === "ring") {
      add(group, new THREE.TorusGeometry(f.size ?? 0.28, f.tube ?? 0.09, 20, 64), mat, f.pos, f.rot ?? [0.3, 0.5, 0.2]);
    } else if (f.kind === "capsule") {
      add(group, new THREE.CapsuleGeometry(f.size ?? 0.16, f.len ?? 0.4, 10, 24), mat, f.pos, f.rot ?? [0, 0, 0.5]);
    }
  }
}

/* ------------------------------------------------------------- characters */

/** Centre teal card: periwinkle blob with glasses holding a pink flower. */
function buildBlob() {
  const g = new THREE.Group();
  const bodyMat = gloss(0x8db9ff, { roughness: 0.2 });
  const body = add(g, sphere(1.24, 72), bodyMat, [0, -0.05, 0], [0, 0, 0], [1, 1.06, 0.9]);
  body.receiveShadow = true;

  addGlasses(g, { y: 0.24, z: 1.13, r: 0.34, tube: 0.078, gap: 0.43 });
  addSmile(g, { y: -0.27, z: 1.14, r: 0.25, tube: 0.052 });
  addCheeks(g, { y: -0.08, z: 0.88, x: 0.78 });

  // Arms: left rests down, right is raised toward the flower.
  add(g, new THREE.CapsuleGeometry(0.15, 0.52, 12, 24), bodyMat, [-1.08, -0.22, 0.25], [0, 0, 0.75]);
  add(g, new THREE.CapsuleGeometry(0.15, 0.5, 12, 24), bodyMat, [1.12, 0.28, 0.25], [0, 0, -0.55]);

  // Flower: yellow face, six pink petals, green stem.
  const flower = new THREE.Group();
  const petalMat = gloss(0xff8fd0);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    add(
      flower,
      sphere(0.2, 28),
      petalMat,
      [Math.cos(a) * 0.34, Math.sin(a) * 0.34, 0],
      [0, 0, 0],
      [1, 1, 0.55],
    );
  }
  add(flower, sphere(0.23, 36), gloss(0xffd23f), [0, 0, 0.12], [0, 0, 0], [1, 1, 0.6]);
  add(flower, sphere(0.045, 12), darkGloss(), [-0.075, 0.03, 0.27]);
  add(flower, sphere(0.045, 12), darkGloss(), [0.075, 0.03, 0.27]);
  add(flower, new THREE.TorusGeometry(0.06, 0.018, 10, 24, Math.PI), darkGloss(), [0, -0.03, 0.27], [0, 0, Math.PI]);
  add(flower, new THREE.CylinderGeometry(0.035, 0.035, 0.62, 16), gloss(0x2fbf71), [0, -0.55, -0.1], [0.1, 0, 0.12]);
  add(flower, leafGeometry(), gloss(0x2fbf71), [0.17, -0.62, -0.1], [0.2, 0.1, -0.9], [0.55, 0.55, 0.55]);
  flower.position.set(1.34, 0.78, 0.42);
  flower.rotation.set(0.05, -0.15, -0.12);
  flower.scale.setScalar(0.82);
  g.add(flower);

  addFloaters(g, [
    { kind: "sphere", pos: [-1.5, 0.95, 0.45], size: 0.2, color: 0xffd23f },
    { kind: "ring", pos: [-1.42, -0.62, 0.5], size: 0.2, tube: 0.065, color: 0xff8fd0, rot: [0.5, 0.3, 0.2] },
    { kind: "star", pos: [1.28, -0.92, 0.4], size: 0.24, color: 0xffd23f, rot: [0.2, -0.3, 0.2] },
    { kind: "sphere", pos: [1.56, 1.32, 0.2], size: 0.11, color: 0xffffff },
  ]);

  g.rotation.set(0.04, -0.16, 0.03);
  g.position.set(0, -0.12, 0);
  return g;
}

/** Left outer violet card: cloud buddy with a floating star and planet. */
function buildCloud() {
  const g = new THREE.Group();
  const cloudMat = gloss(0xf7f4ff, { roughness: 0.3 });
  const puffs = [
    [0, 0, 0, 1.0, [1, 0.9, 0.82]],
    [-0.86, -0.14, 0, 0.72, [1, 0.92, 0.85]],
    [0.86, -0.1, 0, 0.76, [1, 0.92, 0.85]],
    [-0.38, 0.54, -0.05, 0.62, [1, 0.95, 0.85]],
    [0.4, 0.5, -0.05, 0.58, [1, 0.95, 0.85]],
  ];
  for (const [x, y, z, r, s] of puffs) {
    add(g, sphere(r, 64), cloudMat, [x, y, z], [0, 0, 0], s);
  }

  // Face on the front puff.
  const eyeMat = darkGloss();
  for (const sx of [-1, 1]) {
    add(g, sphere(0.105, 28), eyeMat, [sx * 0.34, 0.14, 0.8], [0, 0, 0], [1, 1.45, 0.55]);
    add(g, sphere(0.035, 14), whiteGloss(), [sx * 0.34 - 0.035, 0.2, 0.86]);
  }
  addSmile(g, { y: -0.16, z: 0.84, r: 0.17, tube: 0.04 });
  addCheeks(g, { y: -0.02, z: 0.76, x: 0.62, color: 0xff9fbf });

  // Tiny dangling arms.
  const armMat = cloudMat;
  add(g, new THREE.CapsuleGeometry(0.11, 0.32, 10, 20), armMat, [-0.95, -0.55, 0.15], [0, 0, 0.5]);
  add(g, new THREE.CapsuleGeometry(0.11, 0.32, 10, 20), armMat, [0.95, -0.52, 0.15], [0, 0, -0.5]);

  addFloaters(g, [
    { kind: "star", pos: [1.42, 0.92, 0.4], size: 0.42, color: 0xffd23f, rot: [0.15, 0.3, -0.2] },
    { kind: "ring", pos: [-1.42, 0.62, 0.35], size: 0.32, tube: 0.09, color: 0xb9a8ff, rot: [0.6, 0.3, 0.3] },
    { kind: "sphere", pos: [1.25, -0.72, 0.45], size: 0.16, color: 0x8de8ff },
    { kind: "sphere", pos: [-1.32, -0.5, 0.4], size: 0.12, color: 0xffd23f },
  ]);

  g.rotation.set(0.03, 0.14, -0.04);
  g.position.set(0, 0.02, 0);
  return g;
}

/** Near-left coral card: cream robot buddy with a dark visor. */
function buildRobot() {
  const g = new THREE.Group();
  const shell = gloss(0xfff1e4, { roughness: 0.28 });
  const accent = gloss(0xffd23f);
  const dark = darkGloss();

  // Body + head are one rounded block, retro-toy style.
  add(g, new RoundedBoxGeometry(1.92, 1.5, 0.92, 8, 0.4), shell, [0, -0.02, 0]);

  // Visor.
  add(g, new RoundedBoxGeometry(1.34, 0.6, 0.16, 6, 0.2), dark, [0, 0.2, 0.42]);
  // Eyes inside the visor.
  for (const sx of [-1, 1]) {
    add(g, sphere(0.115, 28), glow(0xbff4ff, 1.5), [sx * 0.31, 0.2, 0.5], [0, 0, 0], [1, 1.3, 0.5]);
  }
  addSmile(g, { y: -0.28, z: 0.47, r: 0.2, tube: 0.045 });
  addCheeks(g, { y: -0.2, z: 0.44, x: 0.72, color: 0xff9aa8 });

  // Antenna.
  add(g, new THREE.CylinderGeometry(0.035, 0.035, 0.5, 16), dark, [0, 0.98, 0]);
  add(g, sphere(0.15, 28), accent, [0, 1.28, 0]);

  // Ear bolts.
  for (const sx of [-1, 1]) {
    add(g, new THREE.CylinderGeometry(0.24, 0.24, 0.16, 32), accent, [sx * 0.99, 0.12, 0], [0, 0, Math.PI / 2]);
    add(g, new THREE.CylinderGeometry(0.11, 0.11, 0.19, 24), dark, [sx * 1.02, 0.12, 0], [0, 0, Math.PI / 2]);
  }

  // Arms: one down, one waving.
  add(g, new THREE.CapsuleGeometry(0.16, 0.52, 12, 24), shell, [-1.1, -0.42, 0.12], [0, 0, 0.55]);
  add(g, new THREE.CapsuleGeometry(0.16, 0.5, 12, 24), shell, [1.12, -0.08, 0.12], [0, 0, -0.85]);

  addFloaters(g, [
    { kind: "ring", pos: [1.4, 0.95, 0.35], size: 0.28, tube: 0.085, color: 0x8de8ff, rot: [0.4, 0.4, 0.2] },
    { kind: "sphere", pos: [-1.38, 0.85, 0.4], size: 0.18, color: 0xff8fb5 },
    { kind: "star", pos: [-1.2, -0.95, 0.4], size: 0.26, color: 0xffd23f, rot: [0.1, 0.2, 0.3] },
  ]);

  g.rotation.set(0.04, -0.1, 0.02);
  g.position.set(0, 0, 0);
  return g;
}

/** Near-right lime card: cream square pal with glasses and a sprout. */
function buildSquarePal() {
  const g = new THREE.Group();
  const shell = gloss(0xfbfaf0, { roughness: 0.26 });
  const green = gloss(0x35c56e);

  add(g, new RoundedBoxGeometry(1.72, 1.72, 0.78, 10, 0.42), shell, [0, -0.08, 0]);

  addGlasses(g, { y: 0.14, z: 0.42, r: 0.35, tube: 0.078, gap: 0.43 });
  addSmile(g, { y: -0.38, z: 0.43, r: 0.24, tube: 0.05 });
  addCheeks(g, { y: -0.26, z: 0.41, x: 0.68, color: 0xff9aa8 });

  // Sprout on top.
  add(g, new THREE.CylinderGeometry(0.045, 0.055, 0.36, 16), green, [0, 0.92, 0]);
  const leaf = leafGeometry();
  add(g, leaf, green, [-0.26, 1.14, 0], [0.05, 0.1, 1.95], [0.95, 0.95, 0.95]);
  add(g, leaf, green, [0.26, 1.14, 0], [0.05, -0.1, 0.5], [0.95, 0.95, 0.95]);

  // Arms.
  add(g, new THREE.CapsuleGeometry(0.15, 0.46, 12, 24), shell, [-0.98, -0.28, 0.12], [0, 0, 0.6]);
  add(g, new THREE.CapsuleGeometry(0.15, 0.44, 12, 24), shell, [0.98, -0.1, 0.12], [0, 0, -0.8]);

  addFloaters(g, [
    { kind: "star", pos: [1.36, 1.02, 0.35], size: 0.32, color: 0xffd23f, rot: [0.15, 0.3, 0.2] },
    { kind: "sphere", pos: [-1.36, 0.88, 0.4], size: 0.17, color: 0x8de8ff },
    { kind: "ring", pos: [1.34, -0.78, 0.35], size: 0.22, tube: 0.07, color: 0xff8fb5, rot: [0.4, 0.3, 0.2] },
  ]);

  g.rotation.set(0.03, 0.12, 0.03);
  g.position.set(0, -0.02, 0);
  return g;
}

/** Right outer indigo card: friendly laptop with a glowing face. */
function buildLaptop() {
  const g = new THREE.Group();
  const shell = gloss(0xcdd2ff, { roughness: 0.3 });
  const dark = darkGloss(0x14162c);
  const face = glow(0xb9f0ff, 1.6);
  const keyMat = satin(0x9aa3f5, { roughness: 0.5 });

  // Base, tilted slightly toward the viewer.
  const base = new THREE.Group();
  base.position.set(0, -0.78, 0.2);
  base.rotation.x = 0.12;
  add(base, new RoundedBoxGeometry(2.36, 0.16, 1.4, 6, 0.08), shell, [0, 0, 0]);
  add(base, new RoundedBoxGeometry(1.95, 0.03, 0.72, 4, 0.02), dark, [0, 0.085, -0.08]);
  // Key rows.
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 10; col++) {
      const x = -0.86 + col * 0.191;
      const z = -0.35 + row * 0.155;
      add(base, new RoundedBoxGeometry(0.15, 0.035, 0.115, 3, 0.02), keyMat, [x, 0.095, z]);
    }
  }
  // Trackpad.
  add(base, new RoundedBoxGeometry(0.62, 0.025, 0.32, 4, 0.02), keyMat, [0, 0.09, 0.44]);
  g.add(base);

  // Screen, hinged at the back of the base and leaning back.
  const screen = new THREE.Group();
  screen.position.set(0, -0.72, -0.44);
  screen.rotation.x = -0.2;
  add(screen, new RoundedBoxGeometry(2.2, 1.48, 0.14, 6, 0.16), shell, [0, 0.74, 0]);
  add(screen, new RoundedBoxGeometry(1.94, 1.2, 0.05, 5, 0.1), dark, [0, 0.74, 0.08]);
  // Glowing face on the display.
  for (const sx of [-1, 1]) {
    add(screen, sphere(0.11, 28), face, [sx * 0.4, 0.86, 0.12], [0, 0, 0], [1, 1.45, 0.35]);
  }
  add(screen, new THREE.TorusGeometry(0.2, 0.045, 14, 40, Math.PI), face, [0, 0.5, 0.12], [0, 0, Math.PI]);
  add(screen, sphere(0.07, 18), satin(0xff8fb5, { roughness: 0.6, clearcoat: 0 }), [-0.68, 0.62, 0.115], [0, 0, 0], [1, 0.65, 0.25]);
  add(screen, sphere(0.07, 18), satin(0xff8fb5, { roughness: 0.6, clearcoat: 0 }), [0.68, 0.62, 0.115], [0, 0, 0], [1, 0.65, 0.25]);
  g.add(screen);

  addFloaters(g, [
    { kind: "ring", pos: [1.48, 0.98, 0.2], size: 0.3, tube: 0.09, color: 0xffd23f, rot: [0.4, 0.4, 0.2] },
    { kind: "sphere", pos: [-1.42, 0.92, 0.3], size: 0.17, color: 0x8de8ff },
    { kind: "star", pos: [-1.34, -0.82, 0.35], size: 0.26, color: 0xff8fb5, rot: [0.1, 0.2, 0.2] },
    { kind: "sphere", pos: [1.36, -0.72, 0.35], size: 0.13, color: 0xffffff },
  ]);

  g.rotation.set(0.04, -0.24, 0.02);
  g.position.set(0, 0.04, 0);
  return g;
}

const BUILDERS = {
  blob: buildBlob,
  cloud: buildCloud,
  robot: buildRobot,
  square: buildSquarePal,
  laptop: buildLaptop,
};

/* ------------------------------------------------------------- rendering */

function makeScene(id) {
  const scene = new THREE.Scene();
  scene.environment = envTexture;
  scene.environmentIntensity = 0.9;

  const key = new THREE.DirectionalLight(0xffffff, 2.6);
  key.position.set(-3.4, 4.6, 5.2);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -4;
  key.shadow.camera.right = 4;
  key.shadow.camera.top = 4;
  key.shadow.camera.bottom = -4;
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 20;
  key.shadow.bias = -0.0004;
  key.shadow.radius = 5;
  scene.add(key);

  const fill = new THREE.DirectionalLight(0xdfe8ff, 1.1);
  fill.position.set(4.2, 0.8, 4);
  scene.add(fill);

  const rim = new THREE.DirectionalLight(0xffffff, 1.8);
  rim.position.set(1.5, 3.5, -4.5);
  scene.add(rim);

  const warm = new THREE.PointLight(0xffd7b0, 14, 14, 2);
  warm.position.set(-2.6, -1.8, 3.2);
  scene.add(warm);

  const builder = BUILDERS[id];
  if (!builder) throw new Error(`Unknown hero art card: ${id}`);
  scene.add(builder());
  return scene;
}

window.__renderCard = (id) => {
  const scene = makeScene(id);
  renderer.render(scene, camera);
  return renderer.domElement.toDataURL("image/png");
};

// Warm up shaders once so the first real capture is deterministic.
renderer.compile(makeScene("blob"), camera);
window.__heroArtReady = true;
