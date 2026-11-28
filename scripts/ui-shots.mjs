/**
 * Screenshots the running dev server in headless Chrome with the sample set loaded,
 * switching through every template so the output can be reviewed without clicking.
 *
 *   npm run dev
 *   node scripts/ui-shots.mjs
 *
 * Writes out/ui-<template>.png. Dev tool only: not part of the app.
 */
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const PORT = 9333;
const URL = process.env.APP_URL ?? "http://localhost:5173/";
const TEMPLATES = ["minimal-01", "bold-01", "editorial-01", "dark-01"];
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

/** Polls inside the page until previews settle, then returns "ok". */
function waitForPreviews(previous) {
  return `(async () => {
    const start = performance.now();
    while (performance.now() - start < 8000) {
      await new Promise((r) => setTimeout(r, 80));
      const imgs = [...document.querySelectorAll(".tiles img")];
      const srcs = imgs.map((i) => i.src).join(",");
      if (imgs.length >= 3 && imgs.every((i) => i.complete && i.naturalWidth > 0) && srcs !== ${JSON.stringify(previous)}) {
        await new Promise((r) => setTimeout(r, 350));
        return "ok";
      }
    }
    return "timed out waiting for previews";
  })()`;
}

mkdirSync("out", { recursive: true });

const chrome = spawn(CHROME, [
  "--headless=new",
  "--disable-gpu",
  "--hide-scrollbars",
  "--no-first-run",
  "--no-default-browser-check",
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${join(tmpdir(), `shotwright-ui-${Date.now()}`)}`,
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
  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width: VIEW.width,
    height: VIEW.height,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await cdp.send("Page.navigate", { url: URL });
  await sleep(2500);

  const clickSample = await cdp.send("Runtime.evaluate", {
    awaitPromise: true,
    returnByValue: true,
    expression: `(async () => {
      const button = [...document.querySelectorAll("button")].find((b) => /sample/i.test(b.textContent || ""));
      if (!button) return "no sample button";
      button.click();
      const start = performance.now();
      while (performance.now() - start < 8000) {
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
  if (clickSample.result?.value !== "ok") throw new Error(String(clickSample.result?.value));

  let previous = "";
  for (const template of TEMPLATES) {
    const result = await cdp.send("Runtime.evaluate", {
      awaitPromise: true,
      returnByValue: true,
      expression: `(async () => {
        const select = document.querySelectorAll("select")[1];
        if (!select) return "no template select";
        const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value").set;
        setter.call(select, ${JSON.stringify(template)});
        select.dispatchEvent(new Event("change", { bubbles: true }));
        return "switched";
      })()`,
    });
    if (result.result?.value !== "switched") throw new Error(String(result.result?.value));

    const settle = await cdp.send("Runtime.evaluate", {
      awaitPromise: true,
      returnByValue: true,
      expression: waitForPreviews(previous),
    });
    const value = settle.result?.value;
    if (value !== "ok") throw new Error(`${template}: ${value}`);

    const srcs = await cdp.send("Runtime.evaluate", {
      returnByValue: true,
      expression: `[...document.querySelectorAll(".tiles img")].map((i) => i.src).join(",")`,
    });
    previous = String(srcs.result?.value ?? "");

    const shot = await cdp.send("Page.captureScreenshot", { format: "png" });
    const file = `out/ui-${template}.png`;
    writeFileSync(file, Buffer.from(shot.data, "base64"));
    console.log(`wrote ${file}`);
  }

  cdp.close();
} finally {
  chrome.kill();
}
