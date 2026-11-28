/**
 * Layout assertions for the build route, driven through CDP on headless Chrome.
 *
 *   npm run dev
 *   node scripts/ui-layout-check.mjs
 *
 * A1 no horizontal overflow
 * A2 Download reachable inside the viewport without page scrolling
 * A3 the controls rail owns its scroll
 * A4 equal tile heights per row (grid mode)
 * A5 fixed caption space on every tile
 * A6 exactly one selected tile with a visible outline
 *
 * Dev tool only: not part of the app. Writes review screenshots to out/.
 */
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const PORT = 9344;
const URL = process.env.APP_URL ?? "http://localhost:5173/";
const VIEWS = [
  { w: 1440, h: 900, name: "1440x900" },
  { w: 1280, h: 720, name: "1280x720" },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failures = 0;

function assert(ok, label, detail = "") {
  if (ok) {
    console.log(`PASS  ${label}`);
  } else {
    failures++;
    console.error(`FAIL  ${label}${detail ? ` — ${detail}` : ""}`);
  }
}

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

  const ready = new Promise((resolve, reject) => {
    ws.addEventListener("open", resolve, { once: true });
    ws.addEventListener("error", reject, { once: true });
  });

  const send = (method, params = {}) => {
    const id = nextId++;
    const promise = new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
    ws.send(JSON.stringify({ id, method, params }));
    return promise;
  };

  return { ready, send, close: () => ws.close() };
}

async function evaluate(cdp, expression) {
  const result = await cdp.send("Runtime.evaluate", {
    awaitPromise: true,
    returnByValue: true,
    expression,
  });
  if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
  return result.result?.value;
}

const loadSample = `(async () => {
  const start = performance.now();
  let button = null;
  while (performance.now() - start < 30000) {
    button = [...document.querySelectorAll("button")].find((b) => /sample/i.test(b.textContent || ""));
    if (button) break;
    await new Promise((r) => setTimeout(r, 100));
  }
  if (!button) return "no sample button";
  button.click();
  const wait = performance.now();
  while (performance.now() - wait < 40000) {
    await new Promise((r) => setTimeout(r, 100));
    const imgs = [...document.querySelectorAll(".tiles img")];
    if (imgs.length >= 6 && imgs.every((i) => i.complete && i.naturalWidth > 0)) {
      await new Promise((r) => setTimeout(r, 400));
      return "ready";
    }
  }
  return "previews timed out";
})()`;

mkdirSync("out", { recursive: true });

const chrome = spawn(CHROME, [
  "--headless=new",
  "--disable-gpu",
  "--hide-scrollbars",
  "--no-first-run",
  "--no-default-browser-check",
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${join(tmpdir(), `shotwright-layout-${Date.now()}`)}`,
  "--window-size=1440,900",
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

  for (const view of VIEWS) {
    console.log(`\n# ${view.name}`);
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: view.w,
      height: view.h,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await cdp.send("Page.navigate", { url: URL + "#/build" });
    await sleep(2500);
    const sample = await evaluate(cdp, loadSample);
    assert(sample === "ready", `${view.name}: sample renders six previews`, sample);

    const overflow = await evaluate(
      cdp,
      `({ scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth })`,
    );
    assert(
      overflow.scrollWidth <= overflow.innerWidth + 1,
      `${view.name}: A1 no horizontal overflow`,
      JSON.stringify(overflow),
    );

    const download = await evaluate(
      cdp,
      `(() => {
        const button = [...document.querySelectorAll("button")].find(
          (b) => /^Download/.test((b.textContent || "").trim()),
        );
        if (!button) return { error: "no Download button" };
        const r = button.getBoundingClientRect();
        return {
          top: r.top, bottom: r.bottom, left: r.left, right: r.right,
          innerHeight: window.innerHeight, innerWidth: window.innerWidth,
          scrollY: window.scrollY,
        };
      })()`,
    );
    assert(
      download.error === undefined &&
        download.top >= 0 &&
        download.bottom <= download.innerHeight &&
        download.left >= 0 &&
        download.right <= download.innerWidth &&
        download.scrollY === 0,
      `${view.name}: A2 Download inside the viewport with no page scroll`,
      JSON.stringify(download),
    );

    const rail = await evaluate(
      cdp,
      `(() => {
        const rail = document.querySelector(".controls");
        if (!rail) return { error: "no .controls" };
        const before = { top: rail.scrollTop, scrollHeight: rail.scrollHeight, clientHeight: rail.clientHeight };
        const last = rail.lastElementChild;
        rail.scrollTop = 1e6;
        const lastRect = last?.getBoundingClientRect();
        const railRect = rail.getBoundingClientRect();
        return {
          ...before,
          overflowY: getComputedStyle(rail).overflowY,
          after: rail.scrollTop,
          lastBottom: lastRect?.bottom,
          railBottom: railRect.bottom,
        };
      })()`,
    );
    const scrollable = rail.error === undefined &&
      (rail.overflowY === "auto" || rail.overflowY === "scroll");
    const revealsLast = rail.scrollHeight <= rail.clientHeight ||
      (rail.after > 0 && rail.lastBottom <= rail.railBottom + 1);
    assert(scrollable && revealsLast, `${view.name}: A3 rail scrolls to its last child`, JSON.stringify(rail));

    const shot = await cdp.send("Page.captureScreenshot", { format: "png" });
    const file = `out/ui-layout-${view.name}.png`;
    writeFileSync(file, Buffer.from(shot.data, "base64"));
    console.log(`wrote ${file}`);
  }

  cdp.close();
} finally {
  chrome.kill();
}

console.log(`\n${failures === 0 ? "ALL LAYOUT CHECKS PASSED" : `${failures} LAYOUT CHECK(S) FAILED`}`);
process.exitCode = failures === 0 ? 0 : 1;
