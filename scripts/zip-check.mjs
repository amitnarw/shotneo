/**
 * End-to-end check of the export package: clicks Download in headless Chrome, then
 * inspects the resulting ZIP tree, every PNG header, the manifest and the README.
 *
 *   npm run dev
 *   node scripts/zip-check.mjs
 *
 * Asserts the documented structure from docs/12-build-plan.md §10:
 *   /apple/<WxH>/NN.png, /play/<WxH>/NN.png, /play/feature-graphic.png,
 *   /manifest.json, /README.txt
 */
import { spawn } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { unzipSync } from "fflate";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const PORT = 9334;
const URL = process.env.APP_URL ?? "http://localhost:5173/";
const DOWNLOAD_DIR = resolve("out/downloads");
const VIEW = { width: 1440, height: 1280 };

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForJson(path, attempts = 80) {
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}${path}`);
      if (res.ok) return await res.json();
    } catch {
      /* not up yet */
    }
    await sleep(250);
  }
  throw new Error(`Chrome did not expose ${path}`);
}

function connect(wsUrl) {
  const ws = new WebSocket(wsUrl);
  let nextId = 1;
  const pending = new Map();
  ws.addEventListener("message", (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message));
      else resolve(msg.result);
    }
  });
  const ready = new Promise((res, rej) => {
    ws.addEventListener("open", res, { once: true });
    ws.addEventListener("error", rej, { once: true });
  });
  const send = (method, params = {}) => {
    const id = nextId++;
    const promise = new Promise((res, rej) => pending.set(id, { resolve: res, reject: rej }));
    ws.send(JSON.stringify({ id, method, params }));
    return promise;
  };
  return { ready, send, close: () => ws.close() };
}

function pngHeader(bytes) {
  return {
    width: Buffer.from(bytes.slice(16, 20)).readUInt32BE(0),
    height: Buffer.from(bytes.slice(20, 24)).readUInt32BE(0),
    colourType: bytes[25],
  };
}

/** Expected folder -> pixel size. */
function folderSizes(names) {
  const map = new Map();
  for (const name of names) {
    const match = /^(apple|play)\/(\d+)x(\d+)\//.exec(name);
    if (match) map.set(`${match[1]}/${match[2]}x${match[3]}`, [Number(match[2]), Number(match[3])]);
  }
  return map;
}

function checkArchive(label, entries, expectedNames, extraChecks) {
  const names = Object.keys(entries).sort();
  const expected = [...expectedNames].sort();
  const problems = [];

  if (names.join("\n") !== expected.join("\n")) {
    problems.push(`tree mismatch\n  got:      ${names.join(", ")}\n  expected: ${expected.join(", ")}`);
  }

  const sizes = folderSizes(names);
  for (const name of names) {
    const bytes = entries[name];
    if (!bytes) continue;
    if (!name.endsWith(".png")) {
      console.log(`  ${name}  ${(bytes.length / 1024).toFixed(1)} KB`);
      continue;
    }
    const { width, height, colourType } = pngHeader(bytes);
    const match = /^(apple|play)\/(\d+)x(\d+)\//.exec(name);
    const intended = match
      ? sizes.get(`${match[1]}/${match[2]}x${match[3]}`)
      : name.endsWith("feature-graphic.png")
        ? [1024, 500]
        : null;
    const sizeOk = intended ? width === intended[0] && height === intended[1] : true;
    const alphaOk = colourType === 2;
    if (!sizeOk) problems.push(`${name} is ${width}x${height}, expected ${intended.join("x")}`);
    if (!alphaOk) problems.push(`${name} has PNG colour type ${colourType}, expected 2`);
    console.log(
      `  ${name}  ${width}x${height}  colourType=${colourType}  ${(bytes.length / 1024).toFixed(0)} KB  ${sizeOk ? "size ok" : "SIZE WRONG"}  ${alphaOk ? "no alpha" : "HAS ALPHA"}`,
    );
  }

  const manifestBytes = entries["manifest.json"];
  const readmeBytes = entries["README.txt"];
  if (!manifestBytes) problems.push("manifest.json missing");
  if (!readmeBytes) problems.push("README.txt missing");

  let manifest = null;
  let readme = "";
  if (manifestBytes) {
    try {
      manifest = JSON.parse(new TextDecoder().decode(manifestBytes));
    } catch {
      problems.push("manifest.json is not valid JSON");
    }
  }
  if (readmeBytes) readme = new TextDecoder().decode(readmeBytes);

  if (manifest) {
    if (manifest.schemaVersion !== 1) problems.push("manifest schemaVersion is not 1");
    if (!manifest.app?.name) problems.push("manifest has no app name");
    const pngs = names.filter((n) => n.endsWith(".png")).length;
    const described = manifest.assets.length + manifest.extras.length;
    if (described !== pngs) {
      problems.push(`manifest describes ${described} files, archive has ${pngs} PNGs`);
    }
    for (const asset of manifest.assets) {
      if (!entries[asset.file]) problems.push(`manifest points at missing file ${asset.file}`);
    }
    for (const extra of manifest.extras) {
      if (!entries[extra.file]) problems.push(`manifest points at missing file ${extra.file}`);
    }
  }

  for (const needle of extraChecks) {
    if (!readme.includes(needle)) problems.push(`README is missing "${needle}"`);
  }

  if (problems.length > 0) {
    console.error(`${label} FAILED with ${problems.length} problem(s)`);
    for (const problem of problems) console.error(`  - ${problem}`);
    process.exitCode = 1;
    return false;
  }
  console.log(`${label} PASS: exact tree, exact sizes, no alpha, manifest and README consistent`);
  return true;
}

rmSync(DOWNLOAD_DIR, { recursive: true, force: true });
mkdirSync(DOWNLOAD_DIR, { recursive: true });

const chrome = spawn(CHROME, [
  "--headless=new",
  "--disable-gpu",
  "--no-first-run",
  "--no-default-browser-check",
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${join(tmpdir(), `shotwright-zip-${Date.now()}`)}`,
  `--window-size=${VIEW.width},${VIEW.height}`,
  "about:blank",
]);

async function waitForZip(before, timeoutMs = 90_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    await sleep(500);
    const fresh = readdirSync(DOWNLOAD_DIR).filter((f) => f.endsWith(".zip") && !before.has(f));
    if (fresh.length > 0) return join(DOWNLOAD_DIR, fresh[0]);
  }
  throw new Error("no zip appeared within 90 s");
}

try {
  await waitForJson("/json/version");
  const page = await fetch(`http://127.0.0.1:${PORT}/json/new?${encodeURIComponent(URL)}`, {
    method: "PUT",
  }).then((r) => r.json());

  const cdp = connect(page.webSocketDebuggerUrl);
  await cdp.ready;
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");
  await cdp.send("Page.setDownloadBehavior", {
    behavior: "allow",
    downloadPath: DOWNLOAD_DIR,
  });
  await cdp.send("Page.navigate", { url: URL + "#/build" });
  await sleep(2500);

  const started = await cdp.send("Runtime.evaluate", {
    awaitPromise: true,
    returnByValue: true,
    expression: `(async () => {
      const sample = [...document.querySelectorAll("button")].find((b) => /sample/i.test(b.textContent || ""));
      if (!sample) return "no sample button";
      sample.click();
      const start = performance.now();
      while (performance.now() - start < 8000) {
        await new Promise((r) => setTimeout(r, 100));
        const imgs = [...document.querySelectorAll(".tiles img")];
        if (imgs.length >= 3 && imgs.every((i) => i.complete && i.naturalWidth > 0)) break;
      }
      await new Promise((r) => setTimeout(r, 300));
      const download = [...document.querySelectorAll("button")].find((b) => /^Download/.test((b.textContent || "").trim()));
      if (!download) return "no download button";
      download.click();
      return "clicked";
    })()`,
  });
  if (started.result?.value !== "clicked") throw new Error(String(started.result?.value));

  const appleZip = await waitForZip(new Set());
  const appleEntries = unzipSync(new Uint8Array(readFileSync(appleZip)));
  const appleOk = checkArchive(
    "APPLE",
    appleEntries,
    [
      "README.txt",
      "manifest.json",
      "apple/1179x2556/01-hero.png",
      "apple/1179x2556/02.png",
      "apple/1179x2556/03.png",
      "apple/1179x2556/04.png",
      "apple/1179x2556/05.png",
      "apple/1179x2556/06.png",
      "apple/1320x2868/01-hero.png",
      "apple/1320x2868/02.png",
      "apple/1320x2868/03.png",
      "apple/1320x2868/04.png",
      "apple/1320x2868/05.png",
      "apple/1320x2868/06.png",
    ],
    ["APP STORE CONNECT", "Media Manager", 'iPhone 6.9" Display'],
  );

  // ---------------------------------------------------------------- Play pass
  const before = new Set(readdirSync(DOWNLOAD_DIR));

  const playStarted = await cdp.send("Runtime.evaluate", {
    awaitPromise: true,
    returnByValue: true,
    expression: `(async () => {
      const store = document.querySelectorAll("select")[0];
      if (!store) return "no store select";
      const before = [...document.querySelectorAll(".tiles img")].map((i) => i.src).join(",");
      const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value").set;
      setter.call(store, "play");
      store.dispatchEvent(new Event("change", { bubbles: true }));

      const start = performance.now();
      while (performance.now() - start < 10000) {
        await new Promise((r) => setTimeout(r, 100));
        const imgs = [...document.querySelectorAll(".tiles img")];
        const srcs = imgs.map((i) => i.src).join(",");
        if (imgs.length >= 3 && imgs.every((i) => i.complete && i.naturalWidth > 0) && srcs !== before) {
          await new Promise((r) => setTimeout(r, 400));
          const download = [...document.querySelectorAll("button")].find((b) => /^Download/.test((b.textContent || "").trim()));
          if (!download) return "no download button";
          download.click();
          return "clicked";
        }
      }
      return "play previews timed out";
    })()`,
  });
  if (playStarted.result?.value !== "clicked") throw new Error(String(playStarted.result?.value));

  const playZip = await waitForZip(before);
  const playEntries = unzipSync(new Uint8Array(readFileSync(playZip)));
  const playOk = checkArchive(
    "PLAY",
    playEntries,
    [
      "README.txt",
      "manifest.json",
      "play/1080x1920/01-hero.png",
      "play/1080x1920/02.png",
      "play/1080x1920/03.png",
      "play/1080x1920/04.png",
      "play/1080x1920/05.png",
      "play/1080x1920/06.png",
      "play/feature-graphic.png",
    ],
    ["GOOGLE PLAY", "Main store listing", "Feature graphic", "1024x500"],
  );

  if (!appleOk || !playOk) process.exitCode = 1;

  cdp.close();
} finally {
  chrome.kill();
}
