/**
 * End-to-end check of the export path: clicks Download in headless Chrome, then
 * inspects the resulting ZIP and every PNG header.
 *
 *   npm run dev
 *   node scripts/zip-check.mjs
 *
 * Asserts: expected file count, exact pixel sizes, and PNG colour type 2 (no alpha).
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
  await cdp.send("Page.navigate", { url: URL });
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

  let zipPath = null;
  const deadline = Date.now() + 90_000;
  while (Date.now() < deadline) {
    await sleep(500);
    const files = readdirSync(DOWNLOAD_DIR).filter((f) => f.endsWith(".zip"));
    if (files.length > 0) {
      zipPath = join(DOWNLOAD_DIR, files[0]);
      break;
    }
  }
  if (!zipPath) throw new Error("no zip appeared within 90 s");

  const entries = unzipSync(new Uint8Array(readFileSync(zipPath)));
  const names = Object.keys(entries).sort();
  console.log(`zip: ${names.length} files`);

  const expected = new Map([
    ["1320x2868", [1320, 2868]],
    ["1179x2556", [1179, 2556]],
  ]);

  let failures = 0;
  for (const name of names) {
    const bytes = entries[name];
    if (!bytes) continue;
    const width = Buffer.from(bytes.slice(16, 20)).readUInt32BE(0);
    const height = Buffer.from(bytes.slice(20, 24)).readUInt32BE(0);
    const colourType = bytes[25];
    const intended = [...expected.entries()].find(([key]) => name.includes(key))?.[1];
    const sizeOk = !intended || (width === intended[0] && height === intended[1]);
    const alphaOk = colourType === 2;
    if (!sizeOk || !alphaOk) failures++;
    console.log(
      `  ${name}  ${width}x${height}  colourType=${colourType}  ${(bytes.length / 1024).toFixed(0)} KB  ${sizeOk ? "size ok" : "SIZE WRONG"}  ${alphaOk ? "no alpha" : "HAS ALPHA"}`,
    );
  }

  if (names.length !== 6) {
    console.error(`expected 6 files, got ${names.length}`);
    failures++;
  }
  if (failures > 0) {
    console.error(`FAILED with ${failures} problem(s)`);
    process.exitCode = 1;
  } else {
    console.log("PASS: exact sizes, no alpha, expected count");
  }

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

  let playZip = null;
  const playDeadline = Date.now() + 90_000;
  while (Date.now() < playDeadline) {
    await sleep(500);
    const fresh = readdirSync(DOWNLOAD_DIR).filter((f) => f.endsWith(".zip") && !before.has(f));
    if (fresh.length > 0) {
      playZip = join(DOWNLOAD_DIR, fresh[0]);
      break;
    }
  }
  if (!playZip) throw new Error("no Play zip appeared within 90 s");

  const playEntries = unzipSync(new Uint8Array(readFileSync(playZip)));
  const playNames = Object.keys(playEntries).sort();
  console.log(`play zip: ${playNames.length} files`);
  let playFailures = 0;
  for (const name of playNames) {
    const bytes = playEntries[name];
    if (!bytes) continue;
    const width = Buffer.from(bytes.slice(16, 20)).readUInt32BE(0);
    const height = Buffer.from(bytes.slice(20, 24)).readUInt32BE(0);
    const ok = width === 1080 && height === 1920 && bytes[25] === 2;
    if (!ok) playFailures++;
    console.log(`  ${name}  ${width}x${height}  colourType=${bytes[25]}  ${ok ? "ok" : "WRONG"}`);
  }
  if (playNames.length !== 3) {
    console.error(`expected 3 Play files, got ${playNames.length}`);
    playFailures++;
  }
  if (playFailures > 0) {
    console.error(`PLAY FAILED with ${playFailures} problem(s)`);
    process.exitCode = 1;
  } else {
    console.log("PLAY PASS: 1080x1920, no alpha, expected count");
  }

  cdp.close();
} finally {
  chrome.kill();
}
