/**
 * End-to-end performance pass (T19).
 *
 *   npm run dev
 *   node scripts/perf-check.mjs
 *
 * Measures, in headless Chrome on this machine:
 *   - cold first result (sample set: click -> first preview)
 *   - 8-screen first result (upload -> all previews)
 *   - full export for 8 screens x 2 iOS sizes
 *   - JS heap across three create/export/remove cycles
 *
 * Analyzer CPU is measured separately by scripts/perf-analyze.ts, because the browser
 * path also includes decode and preview rendering.
 */
import { spawn } from "node:child_process";
import { mkdirSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const PORT = 9340;
const URL = process.env.APP_URL ?? "http://localhost:5173/";
const DOWNLOAD_DIR = resolve("out/perf-downloads");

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

async function evaluate(cdp, expression) {
  const result = await cdp.send("Runtime.evaluate", {
    expression,
    awaitPromise: true,
    returnByValue: true,
  });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.text ?? "evaluate failed");
  return result.result?.value;
}

async function heapAfterGc(cdp) {
  await cdp.send("HeapProfiler.collectGarbage");
  const usage = await cdp.send("Runtime.getHeapUsage");
  return usage.usedSize;
}

function assert(condition, message) {
  if (!condition) {
    console.error(`FAIL: ${message}`);
    process.exitCode = 1;
    return false;
  }
  console.log(`ok   ${message}`);
  return true;
}

function zipsIn(dir) {
  try {
    return readdirSync(dir).filter((file) => file.endsWith(".zip"));
  } catch {
    return [];
  }
}

async function waitForNewZip(dir, before, timeoutMs = 120000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const fresh = zipsIn(dir).filter((file) => !before.has(file));
    if (fresh.length > 0) return join(dir, fresh[0]);
    await sleep(300);
  }
  return null;
}

const makeDiverseFiles = `(async () => {
  const files = [];
  const titles = ["Today", "Insights", "Plan", "Profile", "Search", "Library", "Stats", "Settings"];
  const accents = ["#7c6cf0", "#48b48a", "#d9a13a", "#4f8fe0"];
  const darks = [true, false, false, true, false, false, true, false];
  let seed = 12345;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (let i = 0; i < 8; i++) {
    const w = 1290;
    const h = 2796;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d", { alpha: false });
    const dark = darks[i];
    const accent = i === 3 ? "#4f8fe0" : accents[i % accents.length];

    ctx.fillStyle = dark ? "#101014" : "#f6f5f1";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = dark ? "#f2f2ee" : "#17171a";
    ctx.font = "700 62px Segoe UI, sans-serif";
    ctx.fillText(titles[i], 80, 170);

    if (i === 0) {
      // A single dominant ring.
      ctx.strokeStyle = accent;
      ctx.lineWidth = 90;
      ctx.beginPath();
      ctx.arc(w / 2, 1250, 430, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = dark ? "#1d1d24" : "#ffffff";
      ctx.fillRect(140, 1950, w - 280, 250);
      ctx.fillRect(140, 2280, w - 280, 250);
    } else if (i === 1) {
      // Three stacked progress cards.
      for (let row = 0; row < 3; row++) {
        ctx.fillStyle = dark ? "#1d1d24" : "#ffffff";
        ctx.fillRect(90, 360 + row * 620, w - 180, 520);
        ctx.fillStyle = accent;
        ctx.fillRect(150, 560 + row * 620, 300 + row * 180, 60);
        ctx.fillStyle = dark ? "#2a2a34" : "#e6e4de";
        ctx.fillRect(150, 660 + row * 620, w - 300, 26);
      }
    } else if (i === 2) {
      // A 2x3 grid of tiles.
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 2; col++) {
          ctx.fillStyle = (row + col) % 2 === 0 ? accent : dark ? "#1d1d24" : "#ffffff";
          ctx.fillRect(90 + col * 580, 340 + row * 780, 520, 700);
        }
      }
    } else if (i === 3) {
      // Vertical stripes.
      for (let stripe = 0; stripe < 9; stripe++) {
        ctx.fillStyle = stripe % 2 === 0 ? accent : "#23232c";
        ctx.fillRect(60 + stripe * 136, 300, 118, 2100);
      }
    } else if (i === 4) {
      // Diagonal photo-like gradient with a caption card.
      const gradient = ctx.createLinearGradient(0, 260, w, 2400);
      gradient.addColorStop(0, accent);
      gradient.addColorStop(0.55, "#1f1f2a");
      gradient.addColorStop(1, "#0b0b10");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 260, w, 2200);
      ctx.fillStyle = "rgba(255,255,255,0.92)";
      ctx.fillRect(110, 1900, w - 220, 300);
    } else if (i === 5) {
      // A map: roads and blocks.
      ctx.fillStyle = dark ? "#18211c" : "#e7efe8";
      ctx.fillRect(0, 260, w, 2300);
      for (let block = 0; block < 26; block++) {
        ctx.fillStyle = block % 3 === 0 ? accent : dark ? "#243028" : "#ffffff";
        ctx.fillRect(60 + rnd() * (w - 320), 320 + rnd() * 2100, 100 + rnd() * 300, 100 + rnd() * 300);
      }
      ctx.strokeStyle = dark ? "#3d4a41" : "#c9d6cc";
      ctx.lineWidth = 22;
      ctx.beginPath();
      ctx.moveTo(0, 900);
      ctx.lineTo(w, 1500);
      ctx.moveTo(400, 260);
      ctx.lineTo(700, 2560);
      ctx.stroke();
    } else if (i === 6) {
      // A tall bar chart with KPI cards.
      ctx.fillStyle = dark ? "#1d1d24" : "#ffffff";
      ctx.fillRect(80, 300, w - 160, 480);
      for (let bar = 0; bar < 9; bar++) {
        const barH = 300 + ((bar * 271) % 1200);
        ctx.fillStyle = bar === 7 ? accent : dark ? "#33333f" : "#dcdad2";
        ctx.fillRect(120 + bar * 135, 2500 - barH, 90, barH);
      }
    } else {
      // A month calendar: enough small structure that it cannot read as a splash.
      ctx.fillStyle = dark ? "#1d1d24" : "#ffffff";
      ctx.fillRect(60, 280, w - 120, 2280);
      for (let day = 0; day < 7; day++) {
        ctx.fillStyle = "#7c6cf0";
        ctx.fillRect(105 + day * 160, 330, 120, 14);
      }
      for (let week = 0; week < 6; week++) {
        for (let day = 0; day < 7; day++) {
          const active = (week * 7 + day) % 5 === 0;
          ctx.fillStyle = active ? accent : dark ? "#2a2a34" : "#eceae3";
          ctx.fillRect(105 + day * 160, 400 + week * 330, 120, 250);
        }
      }
    }

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    files.push(new File([blob], "perf-" + (i + 1) + ".png", { type: "image/png" }));
  }

  globalThis.__PERF_FILES__ = files;
  return files.length;
})()`;

const upload = `(async () => {
  const files = globalThis.__PERF_FILES__;
  if (!files || files.length === 0) return "no files";
  const input = [...document.querySelectorAll('input[type="file"]')].find((i) => (i.accept || "").includes("image/png"));
  if (!input) return "no input";
  const data = new DataTransfer();
  for (const file of files) data.items.add(file);
  input.files = data.files;

  const start = performance.now();
  input.dispatchEvent(new Event("change", { bubbles: true }));

  while (performance.now() - start < 60000) {
    await new Promise((r) => setTimeout(r, 100));
    const images = [...document.querySelectorAll(".tiles img")];
    if (images.length === 8 && images.every((i) => i.complete && i.naturalWidth > 0)) {
      return performance.now() - start;
    }
  }
  return JSON.stringify({
    tiles: document.querySelectorAll(".tiles img").length,
    summaries: [...document.querySelectorAll(".tile-head .muted")].map((n) => n.textContent),
    skipped: document.querySelector(".skipped")?.innerText ?? null,
    error: document.querySelector("p.error")?.textContent ?? null,
  });
})()`;

const clickExport = `(async () => {
  const button = [...document.querySelectorAll("button")].find((b) => /^Download/.test((b.textContent || "").trim()));
  if (!button) return "no download button";
  const start = performance.now();
  button.click();
  while (performance.now() - start < 120000) {
    await new Promise((r) => setTimeout(r, 100));
    const notice = [...document.querySelectorAll("p.notice")].find((p) => /Exported/.test(p.textContent || ""));
    if (notice) return performance.now() - start;
  }
  return "timed out";
})()`;

const removeAll = `(async () => {
  const start = performance.now();
  while (performance.now() - start < 30000) {
    const buttons = [...document.querySelectorAll(".tile .link")];
    if (buttons.length === 0) {
      if (document.querySelectorAll(".tiles img").length === 0) return "cleared";
    } else {
      for (const button of buttons) button.click();
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  return "did not clear";
})()`;

rmSync(DOWNLOAD_DIR, { recursive: true, force: true });
mkdirSync(DOWNLOAD_DIR, { recursive: true });

const chrome = spawn(CHROME, [
  "--headless=new",
  "--disable-gpu",
  "--no-first-run",
  "--no-default-browser-check",
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${join(tmpdir(), `shotwright-perf-${Date.now()}`)}`,
  "--window-size=1440,1280",
  "about:blank",
]);

try {
  await waitForJson("/json/version");
  const page = await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" }).then(
    (r) => r.json(),
  );
  const cdp = connect(page.webSocketDebuggerUrl);
  await cdp.ready;
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");
  await cdp.send("HeapProfiler.enable");
  await cdp.send("Page.setDownloadBehavior", { behavior: "allow", downloadPath: DOWNLOAD_DIR });
  await cdp.send("Page.navigate", { url: URL });
  await sleep(3000);

  // ------------------------------------------------------------- cold first result
  const firstResult = await evaluate(
    cdp,
    `(async () => {
      const sample = [...document.querySelectorAll("button")].find((b) => /sample/i.test(b.textContent || ""));
      if (!sample) return "no sample button";
      const start = performance.now();
      sample.click();
      while (performance.now() - start < 20000) {
        await new Promise((r) => setTimeout(r, 50));
        const images = [...document.querySelectorAll(".tiles img")];
        if (images.length >= 3 && images.every((i) => i.complete && i.naturalWidth > 0)) {
          return performance.now() - start;
        }
      }
      return "timed out";
    })()`,
  );
  assert(typeof firstResult === "number", "sample produces a first result");
  console.log(`     first result (3 screens): ${Number(firstResult).toFixed(0)} ms`);

  await evaluate(cdp, removeAll);

  // ------------------------------------------------------------- 8-screen upload
  const made = await evaluate(cdp, makeDiverseFiles);
  assert(made === 8, "eight test screenshots generated");
  const uploadMs = await evaluate(cdp, upload);
  assert(typeof uploadMs === "number", `eight screenshots reach previews (${uploadMs})`);
  console.log(`     first result (8 screens): ${Number(uploadMs).toFixed(0)} ms`);

  // ------------------------------------------------------------- export
  const before = new Set(zipsIn(DOWNLOAD_DIR));
  const exportMs = await evaluate(cdp, clickExport);
  assert(typeof exportMs === "number", `export completes (${exportMs})`);
  const zip = await waitForNewZip(DOWNLOAD_DIR, before, 30000);
  assert(zip !== null, "export produced a ZIP");
  console.log(`     export (16 assets): ${Number(exportMs).toFixed(0)} ms`);

  // ------------------------------------------------------------- memory cycles
  await evaluate(cdp, removeAll);
  const heapOne = await heapAfterGc(cdp);
  const heaps = [heapOne];

  for (let cycle = 2; cycle <= 3; cycle++) {
    // Only one automatic download is allowed per page without a user gesture, so the
    // memory cycles exercise upload -> preview -> remove, which is where the canvases
    // and decoded screenshots accumulate.
    const uploaded = await evaluate(cdp, upload);
    if (typeof uploaded !== "number") {
      console.error(`FAIL: cycle ${cycle} could not upload (${uploaded})`);
      process.exitCode = 1;
      break;
    }
    await evaluate(cdp, removeAll);
    heaps.push(await heapAfterGc(cdp));
  }

  // A mid-range phone proxy: the same work at a quarter of this machine's CPU.
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  const throttled = await evaluate(cdp, upload);
  await evaluate(cdp, removeAll);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
  assert(typeof throttled === "number", `8 screens at 4x CPU throttle (${throttled})`);
  console.log(`     first result (8 screens, 4x CPU): ${Number(throttled).toFixed(0)} ms`);

  const mb = (bytes) => bytes / (1024 * 1024);
  console.log(
    `     heap after each cycle: ${heaps.map((h) => `${mb(h).toFixed(1)} MB`).join(" -> ")}`,
  );

  // ------------------------------------------------------------- verdicts
  assert(Number(firstResult) < 4000, "first result is under 4 s");
  assert(Number(uploadMs) < 8000, "8-screen first result is under 8 s");
  assert(Number(exportMs) < 25000, "16-asset export is under 25 s");
  assert(Number(throttled) < 4000, "8-screen first result is under 4 s at 4x CPU throttle");

  if (heaps.length === 3) {
    const growth = mb(heaps[2] - heaps[0]);
    console.log(`     heap growth across two extra cycles: ${growth.toFixed(1)} MB`);
    assert(growth < 40, "heap growth stays under 40 MB after GC");
  }

  cdp.close();
} finally {
  chrome.kill();
}

if (process.exitCode) {
  console.error("FAIL: performance check");
} else {
  console.log("PASS: performance targets met on this machine");
}
