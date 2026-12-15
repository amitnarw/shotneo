/**
 * Screenshots the running dev server in headless Chrome so output can be
 * reviewed without clicking:
 *
 *   npm run dev
 *   node scripts/ui-shots.mjs
 *
 * Writes out/ui-landing-<view>.png, out/ui-<template>.png and
 * out/ui-build-<view>-<theme>-<mode>.png for the build route in both grid
 * and strip modes. Dev tool only: not part of the app.
 */
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const PORT = 9333;
const URL = process.env.APP_URL ?? "http://localhost:5173/";
const TEMPLATES = ["minimal-01", "bold-01", "editorial-01", "dark-01"];
// Template ids are file names; the builder labels each `.tpl` button
// `${name} template` (SetBuilder renderTemplateThumb), so match on that
// aria-label first and fall back to the thumbnail src (`/landing/<id>.png`).
const TEMPLATE_NAMES = {
  "minimal-01": "Air",
  "bold-01": "Pulse",
  "editorial-01": "Masthead",
  "dark-01": "Afterglow",
};
// Landing page at two viewports: desktop and a small phone (iPhone 15-ish).
const LANDING_VIEWS = [
  { width: 1440, height: 1280, name: "landing-1440" },
  { width: 390, height: 844, name: "landing-390" },
];
const BUILD_VIEW = { width: 1440, height: 1280 };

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

/** Polls inside the page until at least `min` images matching `selector` have
 * loaded, and their srcs have changed since `previous`. */
function waitForImages(selector, min, previous) {
  const sel = JSON.stringify(selector);
  const prev = JSON.stringify(previous);
  return (
    "(async () => {" +
    "  const start = performance.now();" +
    "  while (performance.now() - start < 20000) {" +
    "    await new Promise((r) => setTimeout(r, 80));" +
    "    const imgs = [...document.querySelectorAll(" +
    sel +
    ")];" +
    "    const srcs = imgs.map((i) => i.src).join(',');" +
    "    if (imgs.length >= " +
    min +
    " && imgs.every((i) => i.complete && i.naturalWidth > 0) && srcs !== " +
    prev +
    ") {" +
    "      await new Promise((r) => setTimeout(r, 300));" +
    "      return 'ok';" +
    "    }" +
    "  }" +
    "  return 'timed out waiting for images';" +
    "})()"
  );
}

/** Polls inside the page until previews settle, then returns "ok". */
function waitForPreviews(previous) {
  return waitForImages(".tiles img", 3, previous);
}

mkdirSync("out", { recursive: true });

const chrome = spawn(CHROME, [
  "--headless=new",
  "--disable-gpu",
  "--hide-scrollbars",
  "--no-first-run",
  "--no-default-browser-check",
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${join(tmpdir(), `shotneo-ui-${Date.now()}`)}`,
  `--window-size=${BUILD_VIEW.width},${BUILD_VIEW.height}`,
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
  const evalPage = (expression) =>
    cdp.send("Runtime.evaluate", { awaitPromise: true, returnByValue: true, expression });

  // ------------------------------------------------------------- landing page
  await cdp.send("Page.navigate", { url: URL });
  await sleep(1500);

  for (const view of LANDING_VIEWS) {
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: view.width,
      height: view.height,
      deviceScaleFactor: 1,
      mobile: view.width < 600,
    });
    await sleep(1000);
    const settle = await cdp.send("Runtime.evaluate", {
      awaitPromise: true,
      returnByValue: true,
      // The showcase mosaic has no images; wait for the track itself.
      expression:
        "(async () => { const start = performance.now(); while (performance.now() - start < 20000) { if (document.querySelector('.showcase-track')) { await new Promise((r) => setTimeout(r, 300)); return 'ok'; } await new Promise((r) => setTimeout(r, 80)); } return 'timed out waiting for showcase'; })()",
    });
    if (settle.exceptionDetails) throw new Error(`landing ${view.name}: ${JSON.stringify(settle.exceptionDetails)}`);
    if (settle.result?.value !== "ok") throw new Error(`landing ${view.name}: ${JSON.stringify(settle.result)}`);
    const shot = await cdp.send("Page.captureScreenshot", { format: "png" });
    const file = `out/ui-${view.name}.png`;
    writeFileSync(file, Buffer.from(shot.data, "base64"));
    console.log(`wrote ${file}`);
  }

  // ------------------------------------------------------------- builder
  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width: BUILD_VIEW.width,
    height: BUILD_VIEW.height,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await cdp.send("Page.navigate", { url: URL + "build" });
  await sleep(6000);

  const clickSample = await cdp.send("Runtime.evaluate", {
    awaitPromise: true,
    returnByValue: true,
    expression: `(async () => {
      const buttons = [...document.querySelectorAll("button")];
      const sampleBtn = buttons.find((b) => /sample screens/i.test(b.textContent || ""))
        ?? buttons.find((b) => /sample/i.test(b.textContent || ""));
      if (!sampleBtn) return "no sample button";
      sampleBtn.click();
      const start = performance.now();
      while (performance.now() - start < 30000) {
        await new Promise((r) => setTimeout(r, 100));
        const imgs = [...document.querySelectorAll(".tiles img")];
        if (imgs.length >= 3 && imgs.every((i) => i.complete && i.naturalWidth > 0)) {
          await new Promise((r) => setTimeout(r, 400));
          return "ok";
        }
      }
      return "sample previews timed out";
    })()`,
  });
  if (clickSample.result?.value !== "ok") console.warn("builder sample: " + String(clickSample.result?.value));

  let previous = "";
  for (const template of TEMPLATES) {
    const result = await cdp.send("Runtime.evaluate", {
      awaitPromise: true,
      returnByValue: true,
      expression: `(async () => {
        const id = ${JSON.stringify(template)};
        const name = ${JSON.stringify(TEMPLATE_NAMES[template] ?? template)};
        const findTpl = () => {
          const buttons = [...document.querySelectorAll("button.tpl")];
          return (
            buttons.find((b) => (b.getAttribute("aria-label") || "").startsWith(name + " template")) ??
            buttons.find((b) => (b.textContent || "").includes(name)) ??
            buttons.find((b) => b.querySelector('img[src*="' + id + '.png"]'))
          );
        };
        let button = findTpl();
        if (!button) {
          // The strip only shows the top 5 (plus the selected one); a template
          // outside it is in the expanded gallery behind "See all templates".
          const toggle = [...document.querySelectorAll("button")].find(
            (b) => /see all templates/i.test(b.textContent || "") && b.getAttribute("aria-expanded") !== "true",
          );
          toggle?.click();
          const start = performance.now();
          while (!button && performance.now() - start < 3000) {
            await new Promise((r) => setTimeout(r, 100));
            button = findTpl();
          }
        }
        if (!button) {
          const available = [...document.querySelectorAll("button.tpl")]
            .map((b) => b.getAttribute("aria-label") || (b.textContent || "").trim())
            .join(" | ");
          return "no tpl button for " + id + ": " + available;
        }
        button.click();
        return "switched:" + (button.getAttribute("aria-label") || name);
      })()`,
    });
    const switchedLabel = String(result.result?.value ?? "");
    if (!switchedLabel.startsWith("switched")) throw new Error(switchedLabel || String(result.result?.value));

    const settle = await cdp.send("Runtime.evaluate", {
      awaitPromise: true,
      returnByValue: true,
      expression: waitForPreviews(previous),
    });
    const value = settle.result?.value;
    if (value !== "ok") {
      console.warn(`${template}: ${value}`);
      continue;
    }

    const srcs = await cdp.send("Runtime.evaluate", {
      returnByValue: true,
      expression: `[...document.querySelectorAll(".tiles img")].map((i) => i.src).join(",")`,
    });
    previous = String(srcs.result?.value ?? "");

    const selected = await cdp.send("Runtime.evaluate", {
      returnByValue: true,
      expression: `document.querySelector("button.tpl.selected")?.getAttribute("aria-label") ?? ""`,
    });
    const selectedLabel = String(selected.result?.value ?? "");

    // The studio stage now fills the first viewport and the template strip
    // sits below it, so bring the selected thumb into frame or every
    // template shot looks identical (slot 1 is a template-free statement).
    await cdp.send("Runtime.evaluate", {
      returnByValue: true,
      expression: `document.querySelector("button.tpl.selected")?.scrollIntoView({ block: "center" }) ?? ""`,
    });
    await sleep(500);

    const shot = await cdp.send("Page.captureScreenshot", { format: "png" });
    const file = `out/ui-${template}.png`;
    writeFileSync(file, Buffer.from(shot.data, "base64"));
    console.log(`wrote ${file} (clicked: ${switchedLabel}, selected: ${selectedLabel || "none"})`);
  }

  // ---------------------------------------------- builder: both themes/modes
  const BUILD_SHOTS = [
    { width: 1440, height: 900, name: "1440x900" },
    { width: 390, height: 844, name: "390x844" },
  ];
  const THEMES = ["dark", "light"];

  for (const theme of THEMES) {
    await cdp.send("Emulation.setEmulatedMedia", {
      features: [{ name: "prefers-color-scheme", value: theme }],
    });

    for (const view of BUILD_SHOTS) {
      await cdp.send("Emulation.setDeviceMetricsOverride", {
        width: view.width,
        height: view.height,
        deviceScaleFactor: 1,
        mobile: false,
      });
      await cdp.send("Page.navigate", { url: URL + "build" });
      await sleep(2000);
      await evalPage(`(() => { localStorage.clear(); location.reload(); return "ok"; })()`);
      await sleep(2000);

      const sample = await evalPage(`(async () => {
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
      })()`);
      if (sample.result?.value !== "ready") console.warn(`build ${view.name} ${theme}: ${String(sample.result?.value)}`);

      for (const mode of ["grid", "strip"]) {
        if (mode === "strip") {
          const switched = await evalPage(`(async () => {
            const toggle = [...document.querySelectorAll("button")].find((b) => /^(Strip view|Grid view)$/.test((b.textContent || "").trim()));
            if (toggle && /Strip view/.test(toggle.textContent)) toggle.click();
            await new Promise((r) => setTimeout(r, 250));
            return document.querySelector(".tiles")?.dataset.mode;
          })()`);
          if (switched.result?.value !== "strip") console.warn(`build ${view.name} ${theme}: strip toggle failed`);
        }
        const shot = await cdp.send("Page.captureScreenshot", { format: "png" });
        const file = `out/ui-build-${view.name}-${theme}-${mode}.png`;
        writeFileSync(file, Buffer.from(shot.data, "base64"));
        console.log(`wrote ${file}`);
      }
    }
  }

  cdp.close();
} finally {
  chrome.kill();
}
