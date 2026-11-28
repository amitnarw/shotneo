/**
 * End-to-end check of the export gate (T15).
 *
 *   npm run dev
 *   node scripts/validation-check.mjs
 *
 * Pass 1 injects a dev-only fault that marks one rendered asset transparent. The
 * download must stop, show the alpha error with the offending filename, and save
 * nothing until "Export anyway" is clicked.
 *
 * Pass 2 runs clean: the same download saves immediately and no panel appears.
 */
import { spawn } from "node:child_process";
import { mkdirSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { unzipSync } from "fflate";
import { readFileSync } from "node:fs";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const PORT = 9336;
const URL = process.env.APP_URL ?? "http://localhost:5173/";
const ROOT = resolve("out/validation-check");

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

async function openPage({ downloadDir, fault }) {
  const page = await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" }).then(
    (r) => r.json(),
  );
  const cdp = connect(page.webSocketDebuggerUrl);
  await cdp.ready;
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");
  await cdp.send("Page.setDownloadBehavior", { behavior: "allow", downloadPath: downloadDir });

  if (fault) {
    await cdp.send("Page.addScriptToEvaluateOnNewDocument", {
      source: `globalThis.__SHOTWRIGHT_FAULT__ = ${JSON.stringify(fault)};`,
    });
  }

  await cdp.send("Page.navigate", { url: URL + "#/build" });
  await sleep(2500);
  return cdp;
}

const loadSample = `(async () => {
  let sample = null;
  const boot = performance.now();
  while (performance.now() - boot < 30000) {
    sample = [...document.querySelectorAll("button")].find((b) => /sample/i.test(b.textContent || ""));
    if (sample) break;
    await new Promise((r) => setTimeout(r, 150));
  }
  if (!sample) return "no sample button";
  sample.click();
  const start = performance.now();
  while (performance.now() - start < 20000) {
    await new Promise((r) => setTimeout(r, 100));
    const imgs = [...document.querySelectorAll(".tiles img")];
    if (imgs.length >= 3 && imgs.every((i) => i.complete && i.naturalWidth > 0)) return "ready";
  }
  return "tiles timed out";
})()`;

const clickDownload = `(() => {
  const button = [...document.querySelectorAll("button")].find((b) => /^Download/.test((b.textContent || "").trim()));
  if (!button) return "no download button";
  button.click();
  return "clicked";
})()`;

const waitForPanel = `(async () => {
  const start = performance.now();
  while (performance.now() - start < 60000) {
    await new Promise((r) => setTimeout(r, 150));
    const panel = document.querySelector(".validation");
    if (panel) return panel.innerText;
  }
  return "no panel";
})()`;

const clickExportAnyway = `(async () => {
  const button = [...document.querySelectorAll(".validation button")].find((b) => /Export anyway/.test(b.textContent || ""));
  if (!button) return "no export button";
  const before = document.body.innerText;
  button.click();
  const start = performance.now();
  while (performance.now() - start < 5000) {
    await new Promise((r) => setTimeout(r, 100));
    if (!document.querySelector(".validation")) return "saved";
  }
  return before.slice(0, 200);
})()`;

function zipsIn(dir) {
  try {
    return readdirSync(dir).filter((file) => file.endsWith(".zip"));
  } catch {
    return [];
  }
}

async function waitForZip(dir, timeoutMs = 90000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const zips = zipsIn(dir);
    if (zips.length > 0) return join(dir, zips[0]);
    await sleep(300);
  }
  return null;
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

rmSync(ROOT, { recursive: true, force: true });
const faultDir = join(ROOT, "fault");
const cleanDir = join(ROOT, "clean");
mkdirSync(faultDir, { recursive: true });
mkdirSync(cleanDir, { recursive: true });

const chrome = spawn(CHROME, [
  "--headless=new",
  "--disable-gpu",
  "--no-first-run",
  "--no-default-browser-check",
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${join(tmpdir(), `shotwright-validation-${Date.now()}`)}`,
  "--window-size=1440,1280",
  "about:blank",
]);

try {
  await waitForJson("/json/version");

  // ------------------------------------------------------------- faulted pass
  const faulted = await openPage({ downloadDir: faultDir, fault: "alpha" });
  assert((await evaluate(faulted, loadSample)) === "ready", "sample set renders");
  assert((await evaluate(faulted, clickDownload)) === "clicked", "Download clicked");

  const panelText = await evaluate(faulted, waitForPanel);
  assert(panelText !== "no panel", "validation panel appears instead of a download");
  assert(/alpha channel/i.test(panelText), "panel names the transparency problem");
  assert(/01-iphone-6\.9-1320x2868\.png/.test(panelText), "panel names the offending asset");
  assert(/Export anyway/.test(panelText), "panel offers an explicit override");

  await sleep(1500);
  assert(zipsIn(faultDir).length === 0, "no file was saved before acknowledgement");

  const waiting = await evaluate(
    faulted,
    `[...document.querySelectorAll("button")].some((b) => /Waiting for your OK/.test(b.textContent || ""))`,
  );
  assert(waiting === true, "download button is held while the check is open");

  assert((await evaluate(faulted, clickExportAnyway)) === "saved", "Export anyway closes the panel");

  const faultZip = await waitForZip(faultDir, 30000);
  assert(faultZip !== null, "Export anyway saves the archive");
  if (faultZip) {
    const entries = unzipSync(new Uint8Array(readFileSync(faultZip)));
    const pngs = Object.keys(entries).filter((name) => name.endsWith(".png"));
    assert(pngs.length === 12, `archive still has the full set (${pngs.length} PNGs)`);
  }

  const notice = await evaluate(
    faulted,
    `(() => {
      const node = [...document.querySelectorAll("p.notice")].find((p) => /anyway/i.test(p.textContent || ""));
      return node ? node.textContent.trim() : null;
    })()`,
  );
  assert(/exported anyway/i.test(notice ?? ""), "the user is told the export was acknowledged");
  faulted.close();

  // ------------------------------------------------------------- clean pass
  const clean = await openPage({ downloadDir: cleanDir, fault: null });
  assert((await evaluate(clean, loadSample)) === "ready", "clean sample set renders");
  assert((await evaluate(clean, clickDownload)) === "clicked", "clean Download clicked");

  const cleanZip = await waitForZip(cleanDir);
  assert(cleanZip !== null, "a clean set downloads without a gate");

  const panelAfter = await evaluate(clean, `document.querySelector(".validation") ? "panel" : "none"`);
  assert(panelAfter === "none", "no validation panel for a clean set");
  clean.close();
} finally {
  chrome.kill();
}

if (process.exitCode) {
  console.error("FAIL: validation check");
} else {
  console.log("PASS: errors gate the download and require one explicit acknowledgement");
}
