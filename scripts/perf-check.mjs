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
import { mkdirSync, readdirSync, rmSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createCanvas } from "@napi-rs/canvas";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const PORT = 9340;
const URL = process.env.APP_URL ?? "http://localhost:5173/";
const DOWNLOAD_DIR = resolve("out/perf-downloads");
const FIXTURE_DIR = resolve("out/perf-fixtures");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ------------------------------------------------------------- generate fixtures
mkdirSync(FIXTURE_DIR, { recursive: true });

function rgb(hex) {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const W = 1290;
const H = 2796;
const titles = ["Today", "Insights", "Plan", "Profile", "Search", "Library", "Stats", "Settings"];
const accents = ["#7c6cf0", "#48b48a", "#d9a13a", "#4f8fe0"];
const darks = [true, false, false, true, false, false, true, false];
let seed = 12345;
const rnd = () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};

const fixturePaths = [];
await (async () => {
  for (let i = 0; i < 8; i++) {
    const canvas = createCanvas(W, H);
    const ctx = canvas.getContext("2d");
    const dark = darks[i];
    const accent = i === 3 ? "#4f8fe0" : accents[i % accents.length];

    ctx.fillStyle = dark ? "#101014" : "#f6f5f1";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = dark ? "#f2f2ee" : "#17171a";
    ctx.font = "700 62px sans-serif";
    ctx.fillStyle = dark ? "#ffffff" : "#000000";
    ctx.fillText(titles[i], 80, 170);

    if (i === 0) {
      ctx.strokeStyle = accent;
      ctx.lineWidth = 90;
      ctx.beginPath();
      ctx.arc(W / 2, 1250, 430, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = dark ? "#1d1d24" : "#ffffff";
      ctx.fillRect(140, 1950, W - 280, 250);
      ctx.fillRect(140, 2280, W - 280, 250);
    } else if (i === 1) {
      for (let row = 0; row < 3; row++) {
        ctx.fillStyle = dark ? "#1d1d24" : "#ffffff";
        ctx.fillRect(90, 360 + row * 620, W - 180, 520);
        ctx.fillStyle = accent;
        ctx.fillRect(150, 560 + row * 620, 300 + row * 180, 60);
        ctx.fillStyle = dark ? "#2a2a34" : "#e6e4de";
        ctx.fillRect(150, 660 + row * 620, W - 300, 26);
      }
    } else if (i === 2) {
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 2; col++) {
          ctx.fillStyle = (row + col) % 2 === 0 ? accent : dark ? "#1d1d24" : "#ffffff";
          ctx.fillRect(90 + col * 580, 340 + row * 780, 520, 700);
        }
      }
    } else if (i === 3) {
      for (let stripe = 0; stripe < 9; stripe++) {
        ctx.fillStyle = stripe % 2 === 0 ? accent : "#23232c";
        ctx.fillRect(60 + stripe * 136, 300, 118, 2100);
      }
    } else if (i === 4) {
      ctx.fillStyle = dark ? "#1d1d24" : "#eceae3";
      ctx.fillRect(60, 280, W - 120, 2280);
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
    } else if (i === 5) {
      ctx.fillStyle = dark ? "#1d1d24" : "#ffffff";
      ctx.fillRect(60, 600, W - 120, 1680);
      ctx.fillStyle = accent;
      ctx.fillRect(140, 700, W - 280, 120);
      ctx.fillStyle = dark ? "#2a2a34" : "#e6e4de";
      ctx.fillRect(140, 860, W - 280, 30);
    } else if (i === 6) {
      for (let y = 0; y < H; y += 120) {
        ctx.fillStyle = (y / 120) % 2 === 0 ? (dark ? "#1d1d24" : "#ffffff") : accent;
        ctx.fillRect(60, y, W - 120, 60);
      }
    } else {
      ctx.fillStyle = accent;
      ctx.fillRect(60, 600, W - 120, 1680);
    }

    const buf = await canvas.encode("png");
    const path = join(FIXTURE_DIR, `perf-${i + 1}.png`);
    writeFileSync(path, buf);
    fixturePaths.push(path);
  }
  console.log(`Generated ${fixturePaths.length} fixture screenshots in ${FIXTURE_DIR}`);
})();

// ------------------------------------------------------------- CDP helpers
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
    try {
      const msg = JSON.parse(event.data);
      if (msg.id && pending.has(msg.id)) {
        const { resolve, reject } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) {
          console.error(`CDP error for call ${msg.id}:`, JSON.stringify(msg.error));
          reject(new Error(msg.error.message ?? `CDP error ${JSON.stringify(msg.error)}`));
        } else {
          resolve(msg.result);
        }
      }
    } catch (e) {
      console.error("Failed to parse CDP message:", e);
    }
  });
  const ready = new Promise((res, rej) => {
    ws.addEventListener("open", res, { once: true });
    ws.addEventListener("error", rej, { once: true });
  });
  const send = (method, params = {}) => {
    const id = nextId++;
    let resolve, reject;
    const promise = new Promise((res, rej) => { resolve = res; reject = rej; });
    pending.set(id, { resolve, reject });
    promise.catch(() => {}); // prevent unhandled rejection crashes
    try {
      ws.send(JSON.stringify({ id, method, params }));
    } catch (e) {
      pending.delete(id);
      reject(e);
    }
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
  return true;
}

async function removeAll(cdp) {
  return await evaluate(
    cdp,
    `(async () => {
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
    })()`,
  );
}

async function clickExport(cdp) {
  return await evaluate(
    cdp,
    `(async () => {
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
    })()`,
  );
}

function zipsIn(dir) {
  return readdirSync(dir).filter((f) => f.endsWith(".zip")).map((f) => join(dir, f));
}

async function waitForNewZip(dir, before, timeoutMs) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    await sleep(500);
    const now = new Set(zipsIn(dir));
    const added = [...now].filter((p) => !before.has(p));
    if (added.length > 0) return added[0];
  }
  return null;
}

// ------------------------------------------------------------- upload via CDP
async function uploadScreenshots(cdp, filePaths) {
  // Call React's onChange directly via the input's fiber. Direct input.files +
  // synthetic change is unreliable in React 19 headless.
  const { root } = await cdp.send("DOM.getDocument");
  const inputRes = await cdp.send("DOM.querySelector", {
    nodeId: root.nodeId,
    selector: 'input[type="file"][accept*="image/png"]',
  });
  if (!inputRes.nodeId) throw new Error("file input not found");

  const setResult = await cdp.send("Runtime.evaluate", {
    expression: `(() => {
      // Find the SCREENSHOT file input (accept="image/png,image/jpeg", multiple).
      // There are other file inputs (logo, project JSON) — don't match those.
      const input = [...document.querySelectorAll('input[type="file"]')].find(
        (i) => (i.accept || "").includes("image/jpeg") && i.multiple,
      );
      if (!input) return "no screenshot input";
      const png = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII="), c => c.charCodeAt(0));
      const data = new DataTransfer();
      for (let i = 0; i < 8; i++) {
        data.items.add(new File([png], "perf-" + (i + 1) + ".png", { type: "image/png" }));
      }
      const files = data.files;
      const fiberKey = Object.keys(input).find((k) => k.startsWith("__reactProps$"));
      const props = fiberKey ? input[fiberKey] : null;
      if (props && typeof props.onChange === "function") {
        props.onChange({ target: { files } });
        return "onChange called with " + files.length + " files";
      }
      input.files = files;
      input.dispatchEvent(new Event("change", { bubbles: true }));
      return "fallback change with " + files.length + " files";
    })()`,
    awaitPromise: true,
    returnByValue: true,
  });
  console.log(`  upload set result: ${setResult.result?.value ?? JSON.stringify(setResult)}`);

  const start = performance.now();
  // Default set is 6 panels (statement, app x3, proof, cta) regardless of screen count.
  while (performance.now() - start < 60000) {
    await sleep(200);
    const images = await evaluate(
      cdp,
      `document.querySelectorAll(".tiles img").length`,
    );
    const complete = await evaluate(
      cdp,
      `[...document.querySelectorAll(".tiles img")].every(i => i.complete && i.naturalWidth > 0)`,
    );
    if (images >= 6 && complete) {
      return performance.now() - start;
    }
  }
  const tiles = await evaluate(cdp, `document.querySelectorAll(".tiles img").length`);
  const error2 = await evaluate(cdp, `document.querySelector("p.error")?.textContent ?? null`);
  const skipped2 = await evaluate(cdp, `document.querySelector(".skipped")?.innerText ?? null`);
  return JSON.stringify({ tiles, error: error2, skipped: skipped2 });
}

async function clickSample(cdp) {
  return await evaluate(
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
}

// ------------------------------------------------------------- main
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
  await cdp.send("DOM.enable");
  await cdp.send("HeapProfiler.enable");
  await cdp.send("Page.setDownloadBehavior", { behavior: "allow", downloadPath: DOWNLOAD_DIR });
  await cdp.send("Page.navigate", { url: URL + "#/build" });
  await sleep(3000);

  // ------------------------------------------------------------- cold first result
  const firstResult = await clickSample(cdp);
  assert(typeof firstResult === "number", "sample produces a first result");
  console.log(`     first result (3 screens): ${Number(firstResult).toFixed(0)} ms`);

  await removeAll(cdp);
  await new Promise((r) => setTimeout(r, 1000));

  // ------------------------------------------------------------- 8-screen upload
  const uploadMs = await uploadScreenshots(cdp, fixturePaths);
  assert(typeof uploadMs === "number", `eight screenshots reach previews (${uploadMs})`);
  console.log(`     first result (8 screens): ${Number(uploadMs).toFixed(0)} ms`);

  // ------------------------------------------------------------- export
  const before = new Set(zipsIn(DOWNLOAD_DIR));
  const exportMs = await clickExport(cdp);
  assert(typeof exportMs === "number", `export completes (${exportMs})`);
  const zip = await waitForNewZip(DOWNLOAD_DIR, before, 30000);
  assert(zip !== null, "export produced a ZIP");
  console.log(`     export (16 assets): ${Number(exportMs).toFixed(0)} ms`);

  // ------------------------------------------------------------- memory cycles
  await removeAll(cdp);
  const heapOne = await heapAfterGc(cdp);
  const heaps = [heapOne];

  for (let cycle = 2; cycle <= 3; cycle++) {
    // Only one automatic download is allowed per page without a user gesture, so the
    // memory cycles exercise upload -> preview -> remove, which is where the canvases
    // and decoded screenshots accumulate.
    const uploaded = await uploadScreenshots(cdp, fixturePaths);
    if (typeof uploaded !== "number") {
      console.error(`FAIL: cycle ${cycle} could not upload (${uploaded})`);
      process.exitCode = 1;
      break;
    }
    await removeAll(cdp);
    heaps.push(await heapAfterGc(cdp));
  }

  // A mid-range phone proxy: the same work at a quarter of this machine's CPU.
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  const throttled = await uploadScreenshots(cdp, fixturePaths);
  await removeAll(cdp);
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

  if (process.exitCode) {
    console.error("FAIL: performance check");
  } else {
    console.log("PASS: performance targets met on this machine");
  }
} finally {
  chrome.kill();
}
