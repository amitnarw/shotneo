/**
 * Renders the five hero-fan 3D characters with three.js in headless Chrome.
 *
 *   node scripts/render-hero-art.mjs
 *
 * Writes transparent 1100x1100 PNGs to out/hero-art/<id>.png, which
 * scripts/make-landing-assets.ts --hero-art composites into the final
 * poster WebPs under public/landing/fan/. Dev tool only; three.js never
 * enters the app bundle.
 */
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { extname, join, normalize, resolve } from "node:path";
import { tmpdir } from "node:os";

const ROOT = resolve(".");
const OUT = join(ROOT, "out", "hero-art");
const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const PORT = 9345;
const CARD_IDS = ["cloud", "robot", "blob", "square", "laptop"];

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".webp": "image/webp",
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForJson(path, attempts = 100) {
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}${path}`);
      if (res.ok) return await res.json();
    } catch {
      /* not up yet */
    }
    await sleep(200);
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
      const { resolve: ok, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message));
      else ok(msg.result);
    }
  });
  const ready = new Promise((ok, reject) => {
    ws.addEventListener("open", ok, { once: true });
    ws.addEventListener("error", reject, { once: true });
  });
  const send = (method, params = {}) => {
    const id = nextId++;
    const promise = new Promise((ok, reject) => pending.set(id, { resolve: ok, reject }));
    ws.send(JSON.stringify({ id, method, params }));
    return promise;
  };
  return { ready, send, close: () => ws.close() };
}

const server = createServer((req, res) => {
  try {
    const urlPath = decodeURIComponent((req.url ?? "/").split("?")[0]);
    const filePath = resolve(ROOT, "." + normalize("/" + urlPath));
    if (!filePath.startsWith(ROOT)) {
      res.writeHead(403).end();
      return;
    }
    const body = readFileSync(filePath);
    res.writeHead(200, {
      "content-type": MIME[extname(filePath).toLowerCase()] ?? "application/octet-stream",
      "cache-control": "no-store",
    });
    res.end(body);
  } catch {
    res.writeHead(404).end("not found");
  }
});

await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const webPort = server.address().port;
mkdirSync(OUT, { recursive: true });

const chrome = spawn(CHROME, [
  "--headless=new",
  "--hide-scrollbars",
  "--no-first-run",
  "--no-default-browser-check",
  "--enable-unsafe-swiftshader",
  "--use-angle=swiftshader",
  "--ignore-gpu-blocklist",
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${join(tmpdir(), `shotneo-hero-art-${Date.now()}`)}`,
  "--window-size=1100,1100",
  "about:blank",
]);

try {
  await waitForJson("/json/version");
  const pageUrl = `http://127.0.0.1:${webPort}/scripts/hero-art/scene.html`;
  const page = await fetch(
    `http://127.0.0.1:${PORT}/json/new?${encodeURIComponent(pageUrl)}`,
    { method: "PUT" },
  ).then((r) => r.json());

  const cdp = connect(page.webSocketDebuggerUrl);
  await cdp.ready;
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");

  const evalPage = (expression) =>
    cdp.send("Runtime.evaluate", { awaitPromise: true, returnByValue: true, expression });

  // Wait for module load + shader warm-up.
  const started = Date.now();
  let ready = false;
  while (Date.now() - started < 30000) {
    const state = await evalPage(
      "JSON.stringify({ ready: !!window.__heroArtReady, error: window.__heroArtError || null })",
    );
    const value = JSON.parse(state.result?.value ?? "{}");
    if (value.error) throw new Error(`scene.js error: ${value.error}`);
    if (value.ready) {
      ready = true;
      break;
    }
    await sleep(250);
  }
  if (!ready) throw new Error("Timed out waiting for hero art scene");

  for (const id of CARD_IDS) {
    const res = await evalPage(`window.__renderCard(${JSON.stringify(id)})`);
    if (res.exceptionDetails) {
      throw new Error(`render ${id}: ${JSON.stringify(res.exceptionDetails)}`);
    }
    const dataUrl = res.result?.value;
    if (typeof dataUrl !== "string" || !dataUrl.startsWith("data:image/png;base64,")) {
      throw new Error(`render ${id}: unexpected result ${JSON.stringify(res.result)}`);
    }
    const buf = Buffer.from(dataUrl.slice("data:image/png;base64,".length), "base64");
    const file = join(OUT, `${id}.png`);
    writeFileSync(file, buf);
    console.log(`out/hero-art/${id}.png ${(buf.length / 1024).toFixed(0)} KB`);
  }
} finally {
  chrome.kill();
  server.close();
}
