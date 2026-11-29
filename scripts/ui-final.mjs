/**
 * P11 final review screenshots for the build route.
 *
 *   npm run dev
 *   node scripts/ui-final.mjs
 *
 * Four viewports x two colour schemes. For each combination it writes:
 *   out/ui-final-<view>-<theme>-top.png    the studio as first opened
 *   out/ui-final-<view>-<theme>-media.png  Style open, rail scrolled to Media
 *
 * Storage is cleared first, so the shots show a first visit rather than a
 * previous run's section state. Dev tool only: not part of the app.
 */
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const PORT = 9345;
const URL = process.env.APP_URL ?? "http://localhost:5173/";
const VIEWS = [
  { width: 1440, height: 900, name: "1440x900" },
  { width: 1280, height: 720, name: "1280x720" },
  { width: 768, height: 1024, name: "768x1024" },
  { width: 390, height: 844, name: "390x844" },
];
const THEMES = ["dark", "light"];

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
      await new Promise((r) => setTimeout(r, 500));
      return "ready";
    }
  }
  return "previews timed out";
})()`;

const openStyle = `(async () => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const disclosure = document.querySelector("details.rail-disclosure");
  if (disclosure && !disclosure.open) {
    disclosure.querySelector("summary")?.click();
    await wait(350);
  }
  const style = [...document.querySelectorAll("details.section")].find(
    (d) => /Style/.test(d.querySelector("summary")?.textContent || ""),
  );
  if (!style) return "no style section";
  if (!style.open) {
    style.querySelector("summary")?.click();
    await wait(800);
  }
  return "open";
})()`;

const scrollToMedia = `(async () => {
  const panel = document.querySelector('section[aria-label="Media layers"]');
  if (!panel) return "no media panel";
  const scroller = window.innerWidth <= 900
    ? document.querySelector(".studio-body")
    : document.querySelector(".controls");
  if (!scroller) return "no scroller";
  const top = panel.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
  scroller.scrollTop += top - 12;
  window.scrollTo(0, 0);
  await new Promise((r) => setTimeout(r, 350));
  return "scrolled";
})()`;

/**
 * Upload a synthetic photo and cutout through the real file inputs, apply both,
 * then add a sticker and fill a badge. This is the only way to review the
 * expanded MediaPanel, which is hidden until an asset exists.
 */
const buildFullMedia = `(async () => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const until = async (fn, ms = 12000) => {
    const start = performance.now();
    while (performance.now() - start < ms) {
      if (fn()) return true;
      await wait(100);
    }
    return false;
  };
  const panel = () => document.querySelector('section[aria-label="Media layers"]');
  if (!panel()) return "no media panel";

  const upload = async (input, dataUrl, name) => {
    const blob = await (await fetch(dataUrl)).blob();
    const file = new File([blob], name, { type: blob.type });
    const dt = new DataTransfer();
    dt.items.add(file);
    input.files = dt.files;
    input.dispatchEvent(new Event("change", { bubbles: true }));
  };

  const photoCanvas = document.createElement("canvas");
  photoCanvas.width = 1200;
  photoCanvas.height = 1600;
  const pctx = photoCanvas.getContext("2d");
  const grad = pctx.createLinearGradient(0, 0, 1200, 1600);
  grad.addColorStop(0, "#2b2350");
  grad.addColorStop(1, "#c58b62");
  pctx.fillStyle = grad;
  pctx.fillRect(0, 0, 1200, 1600);
  pctx.fillStyle = "rgba(255,255,255,0.28)";
  for (let i = 0; i < 9; i++) {
    pctx.beginPath();
    pctx.arc(130 + i * 130, 420 + (i % 3) * 260, 90, 0, Math.PI * 2);
    pctx.fill();
  }

  const cutoutCanvas = document.createElement("canvas");
  cutoutCanvas.width = 600;
  cutoutCanvas.height = 900;
  const cctx = cutoutCanvas.getContext("2d");
  cctx.fillStyle = "#e8b48b";
  cctx.beginPath();
  cctx.arc(300, 260, 170, 0, Math.PI * 2);
  cctx.fill();
  cctx.fillStyle = "#2a2440";
  cctx.beginPath();
  cctx.roundRect(110, 430, 380, 470, 90);
  cctx.fill();

  const files = [...panel().querySelectorAll('input[type="file"]')];
  if (files.length !== 2) return "expected two file inputs";

  await upload(files[0], photoCanvas.toDataURL("image/jpeg", 0.9), "gradient-photo.jpg");
  const gotPhoto = await until(() => panel().querySelectorAll(".media-asset").length === 1);
  if (!gotPhoto) return "photo upload did not add an asset";
  panel().querySelector('.media-asset button[aria-label^="Use "]')?.click();
  const gotBackdrop = await until(() =>
    [...panel().querySelectorAll("legend")].some((l) => /^Backdrop/i.test(l.textContent || "")),
  );
  if (!gotBackdrop) return "backdrop controls did not appear";

  await upload(files[1], cutoutCanvas.toDataURL("image/png"), "portrait-cutout.png");
  const gotCutout = await until(() => panel().querySelectorAll(".media-asset").length === 2);
  if (!gotCutout) return "cutout upload did not add an asset";
  const uses = [...panel().querySelectorAll('.media-asset button[aria-label^="Use "]')];
  uses[1]?.click();
  const gotCutoutControls = await until(() =>
    [...panel().querySelectorAll("legend")].some((l) => /^Cutout:/i.test(l.textContent || "")),
  );
  if (!gotCutoutControls) return "cutout controls did not appear";

  const firstSticker = panel().querySelector(".sticker-choice");
  firstSticker?.click();
  await wait(250);
  const badgeOn = panel().querySelector('input[aria-label^="Show proof badge"]');
  if (badgeOn && !badgeOn.checked) badgeOn.click();
  await wait(300);
  const setText = (selector, value) => {
    const el = panel().querySelector(selector);
    if (!el) return false;
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
    setter.call(el, value);
    el.dispatchEvent(new Event("input", { bubbles: true }));
    return true;
  };
  const valueOk = setText('input[aria-label^="Badge value"]', "4.8");
  const labelOk = setText('input[aria-label^="Badge label"]', "Sample rating");
  await wait(600);
  return {
    assets: panel().querySelectorAll(".media-asset").length,
    hasBackdrop: [...panel().querySelectorAll("legend")].some((l) => /^Backdrop/i.test(l.textContent || "")),
    hasCutout: [...panel().querySelectorAll("legend")].some((l) => /^Cutout:/i.test(l.textContent || "")),
    stickers: panel().querySelectorAll('fieldset[aria-label^="Sticker 1"]').length,
    badge: Boolean(valueOk && labelOk),
    overflow: document.documentElement.scrollWidth - window.innerWidth,
  };
})()`;

mkdirSync("out", { recursive: true });

const chrome = spawn(CHROME, [
  "--headless=new",
  "--disable-gpu",
  "--hide-scrollbars",
  "--no-first-run",
  "--no-default-browser-check",
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${join(tmpdir(), `shotwright-final-${Date.now()}`)}`,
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

  for (const theme of THEMES) {
    await cdp.send("Emulation.setEmulatedMedia", {
      features: [{ name: "prefers-color-scheme", value: theme }],
    });
    for (const view of VIEWS) {
      await cdp.send("Emulation.setDeviceMetricsOverride", {
        width: view.width,
        height: view.height,
        deviceScaleFactor: 1,
        mobile: false,
      });
      await cdp.send("Page.navigate", { url: URL + "#/build" });
      await sleep(2000);
      await evaluate(cdp, `(() => { localStorage.clear(); location.reload(); return "ok"; })()`);
      await sleep(2000);
      await evaluate(cdp, `(() => { localStorage.setItem("shotwright.media.rights.v1", "accepted"); return "ok"; })()`);

      const sample = await evaluate(cdp, loadSample);
      if (sample !== "ready") throw new Error(`${view.name} ${theme}: ${sample}`);

      const top = await cdp.send("Page.captureScreenshot", { format: "png" });
      const topFile = `out/ui-final-${view.name}-${theme}-top.png`;
      writeFileSync(topFile, Buffer.from(top.data, "base64"));
      console.log(`wrote ${topFile}`);

      const opened = await evaluate(cdp, openStyle);
      if (opened !== "open") throw new Error(`${view.name} ${theme}: ${opened}`);
      const scrolled = await evaluate(cdp, scrollToMedia);
      if (scrolled !== "scrolled") throw new Error(`${view.name} ${theme}: ${scrolled}`);

      const media = await cdp.send("Page.captureScreenshot", { format: "png" });
      const mediaFile = `out/ui-final-${view.name}-${theme}-media.png`;
      writeFileSync(mediaFile, Buffer.from(media.data, "base64"));
      console.log(`wrote ${mediaFile}`);

      const full = await evaluate(cdp, buildFullMedia);
      if (typeof full !== "object" || full.overflow > 1 || !full.hasBackdrop || !full.hasCutout || full.stickers !== 1 || !full.badge) {
        throw new Error(`${view.name} ${theme}: media probe ${JSON.stringify(full)}`);
      }
      await evaluate(cdp, `(async () => {
        const panel = document.querySelector('section[aria-label="Media layers"]');
        if (!panel) return "no panel";
        const scroller = window.innerWidth <= 900
          ? document.querySelector(".studio-body")
          : document.querySelector(".controls");
        if (!scroller) return "no scroller";
        scroller.scrollTop += panel.getBoundingClientRect().top - scroller.getBoundingClientRect().top - 12;
        window.scrollTo(0, 0);
        await new Promise((r) => setTimeout(r, 350));
        return "ok";
      })()`);
      const fullShot = await cdp.send("Page.captureScreenshot", { format: "png" });
      const fullFile = `out/ui-final-${view.name}-${theme}-media-full.png`;
      writeFileSync(fullFile, Buffer.from(fullShot.data, "base64"));
      console.log(`wrote ${fullFile}`);

      await evaluate(cdp, `(async () => {
        const field = [...document.querySelectorAll('section[aria-label="Media layers"] fieldset')].find(
          (f) => /Proof badge/.test(f.querySelector("legend")?.textContent || ""),
        );
        if (!field) return "no badge fieldset";
        const scroller = window.innerWidth <= 900
          ? document.querySelector(".studio-body")
          : document.querySelector(".controls");
        if (!scroller) return "no scroller";
        scroller.scrollTop += field.getBoundingClientRect().top - scroller.getBoundingClientRect().top - 12;
        window.scrollTo(0, 0);
        await new Promise((r) => setTimeout(r, 350));
        return "ok";
      })()`);
      const decorShot = await cdp.send("Page.captureScreenshot", { format: "png" });
      const decorFile = `out/ui-final-${view.name}-${theme}-decor.png`;
      writeFileSync(decorFile, Buffer.from(decorShot.data, "base64"));
      console.log(`wrote ${decorFile}`);
    }
  }

  cdp.close();
} finally {
  chrome.kill();
}
