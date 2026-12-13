/**
 * Visual competitor audit: screenshots each rival's homepage (desktop + mobile,
 * viewport + full page), clicks its primary CTA toward the editor, and uploads a
 * sample screenshot where a file input is reachable. Dev tool only.
 *
 *   node scripts/competitor-shots.mjs
 *   node scripts/competitor-shots.mjs screenshots.pro   (filter by substring)
 */
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const PORT = 9344;
const SAMPLE = join(process.cwd(), "tests", "fixtures", "screens", "chart-light.png");
const filter = process.argv[2] ?? "";

const SITES = [
  { name: "shotneo", url: "https://shotneo.com/" },
  { name: "appscreens", url: "https://appscreens.com/" },
  { name: "screenshots-pro", url: "https://screenshots.pro/" },
  { name: "previewed", url: "https://previewed.app/" },
  { name: "draftscreens", url: "https://draftscreens.com/" },
  { name: "shotforge", url: "https://shotforge.studio/" },
  { name: "frameshot", url: "https://frameshot.app/" },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForJson(path, attempts = 80) {
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}${path}`);
      if (res.ok) return await res.json();
    } catch { /* not up yet */ }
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
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = nextId++;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
  return { ready, send, close: () => ws.close() };
}

mkdirSync("out/competitors", { recursive: true });

const chrome = spawn(CHROME, [
  "--headless=new", "--disable-gpu", "--hide-scrollbars", "--no-first-run",
  "--no-default-browser-check", `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${join(tmpdir(), `shotneo-comp-${Date.now()}`)}`,
  "--window-size=1440,900", "about:blank",
]);

try {
  await waitForJson("/json/version");
  const page = await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" }).then((r) => r.json());
  const cdp = connect(page.webSocketDebuggerUrl);
  await cdp.ready;
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");
  await cdp.send("DOM.enable");
  const evalPage = (expression) =>
    cdp.send("Runtime.evaluate", { awaitPromise: true, returnByValue: true, expression });
  const ev = async (expression) => {
    const r = await evalPage(expression);
    if (r.exceptionDetails) return undefined;
    return r.result?.value;
  };
  const shot = async (file, extra = {}) => {
    const s = await cdp.send("Page.captureScreenshot", { format: "png", ...extra });
    writeFileSync(file, Buffer.from(s.data, "base64"));
    console.log(`wrote ${file}`);
  };
  const dismissBanners = () =>
    ev(`(() => { const b=[...document.querySelectorAll('button,a')].find(x=>/accept|allow all|got it|同意/i.test(x.textContent||'')); if(b){b.click(); return 'clicked';} return 'none'; })()`);
  const scrollThrough = async () => {
    for (let i = 0; i < 6; i++) {
      await ev(`window.scrollBy(0, innerHeight*0.8)`);
      await sleep(450);
    }
    await ev(`window.scrollTo(0,0)`);
    await sleep(600);
  };

  for (const site of SITES.filter((s) => !filter || s.name.includes(filter))) {
    console.log(`\n=== ${site.name} ${site.url} ===`);
    try {
      await cdp.send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
      await cdp.send("Page.navigate", { url: site.url });
      await sleep(4500);
      await dismissBanners();
      await sleep(800);
      await shot(`out/competitors/${site.name}-desktop-top.png`);

      // Full-page desktop (capped height, half scale so files stay readable).
      const metrics = await cdp.send("Page.getLayoutMetrics");
      const h = Math.min(Math.ceil(metrics.cssContentSize.height), 10000);
      const w = Math.ceil(metrics.cssContentSize.width);
      await cdp.send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
      await shot(`out/competitors/${site.name}-desktop-full.png`, {
        captureBeyondViewport: true,
        clip: { x: 0, y: 0, width: w, height: h, scale: 0.5 },
      });

      // Mobile top.
      await cdp.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
      await cdp.send("Page.navigate", { url: site.url });
      await sleep(4000);
      await dismissBanners();
      await sleep(600);
      await shot(`out/competitors/${site.name}-mobile-top.png`);
      await cdp.send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

      // Try uploading the sample screenshot if a file input is on the page.
      await cdp.send("Page.navigate", { url: site.url });
      await sleep(4000);
      await dismissBanners();
      await scrollThrough();
      const doc = await cdp.send("DOM.getDocument", { depth: 4 });
      const input = await cdp.send("DOM.querySelector", { nodeId: doc.root.nodeId, selector: "input[type=file]" });
      if (input.nodeId) {
        await cdp.send("DOM.setFileInputFiles", { files: [SAMPLE], nodeId: input.nodeId });
        await sleep(3500);
        await shot(`out/competitors/${site.name}-after-upload.png`);
        console.log(`  uploaded sample on ${site.name}`);
      } else {
        // Click primary CTA toward editor.
        const clicked = await ev(`(() => { const els=[...document.querySelectorAll('a,button')]; const el=els.find(x=>/create|start|try|editor|get started|browse templates/i.test(x.textContent||'') && x.offsetParent!==null); if(el){el.click(); return el.textContent.trim().slice(0,60);} return null; })()`);
        await sleep(4000);
        await dismissBanners();
        await sleep(500);
        await shot(`out/competitors/${site.name}-editor.png`);
        console.log(`  CTA click: ${clicked ?? "none found"}`);
      }
    } catch (e) {
      console.log(`  FAILED ${site.name}: ${e.message}`);
    }
  }
  cdp.close();
} finally {
  chrome.kill();
}
console.log("done");
