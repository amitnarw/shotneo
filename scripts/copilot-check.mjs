/**
 * End-to-end check of the Copilot wiring in headless Chrome.
 *
 *   npm run dev
 *   node scripts/copilot-check.mjs
 *
 * Two passes:
 *
 *   1. no worker: the button is disabled, the tooltip says templates are used, and
 *      the sample set still renders. This is the shipping default.
 *   2. fake worker on :8790 (CORS enabled): clicking the button replaces the
 *      headlines and tells the user how many slots changed.
 *
 * The endpoint is injected before boot through
 * `globalThis.__SHOTWRIGHT_COPILOT_URL__`, so the app code is not modified for the
 * test and a real deployment uses the same path.
 */
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const PORT = 9335;
const FAKE_PORT = 8790;
const URL = process.env.APP_URL ?? "http://localhost:5173/";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, OPTIONS",
  "access-control-allow-headers": "content-type, x-turnstile-token",
};

const FAKE_COPY = {
  headlines: [
    { slot: 1, h: "Know your week", s: null },
    { slot: 2, h: "Watch it climb", s: null },
    { slot: 3, h: "Tune it once", s: null },
  ],
  source: "fake:test",
};

function startFakeWorker() {
  const server = createServer((req, res) => {
    if (req.method === "OPTIONS") {
      res.writeHead(204, CORS);
      res.end();
      return;
    }
    if (req.method === "GET") {
      res.writeHead(200, { ...CORS, "content-type": "application/json" });
      res.end(JSON.stringify({ ok: true, models: 1 }));
      return;
    }
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => {
      // Assert the client sent descriptors, not pixels.
      let parsed;
      try {
        parsed = JSON.parse(body);
      } catch {
        res.writeHead(400, CORS);
        res.end();
        return;
      }
      const text = JSON.stringify(parsed).toLowerCase();
      const forbidden = ["image", "png", "jpeg", "base64", "dataurl", "canvas"];
      const leak = forbidden.find((word) => text.includes(word));
      if (leak) {
        console.error(`LEAK: request body contains "${leak}"`);
        process.exitCode = 1;
        res.writeHead(500, CORS);
        res.end();
        return;
      }
      console.log(
        `fake worker: ${parsed.screens?.length ?? 0} descriptors, app name ${
          parsed.app?.name ? "sent" : "omitted"
        }`,
      );
      res.writeHead(200, { ...CORS, "content-type": "application/json" });
      res.end(JSON.stringify(FAKE_COPY));
    });
  });
  return new Promise((resolve) => server.listen(FAKE_PORT, "127.0.0.1", () => resolve(server)));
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

async function openPage({ injectEndpoint }) {
  const page = await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" }).then(
    (r) => r.json(),
  );
  const cdp = connect(page.webSocketDebuggerUrl);
  await cdp.ready;
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");

  if (injectEndpoint) {
    await cdp.send("Page.addScriptToEvaluateOnNewDocument", {
      source: `globalThis.__SHOTWRIGHT_COPILOT_URL__ = ${JSON.stringify(
        `http://127.0.0.1:${FAKE_PORT}/ai/copy`,
      )};`,
    });
  }

  await cdp.send("Page.navigate", { url: URL + "#/build" });
  await sleep(3000);
  return cdp;
}

async function evaluate(cdp, expression) {
  const result = await cdp.send("Runtime.evaluate", {
    expression,
    awaitPromise: true,
    returnByValue: true,
  });
  if (result.exceptionDetails) {
    throw new Error(result.exceptionDetails.text ?? "evaluate failed");
  }
  return result.result?.value;
}

const loadSample = `(async () => {
  // A cold dev server can take a while to transform the entry graph; wait for the
  // app to paint before looking for its buttons.
  let sample = null;
  const bootStart = performance.now();
  while (performance.now() - bootStart < 30000) {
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

function assert(condition, message) {
  if (!condition) {
    console.error(`FAIL: ${message}`);
    process.exitCode = 1;
    return false;
  }
  console.log(`ok   ${message}`);
  return true;
}

const fake = await startFakeWorker();

const chrome = spawn(CHROME, [
  "--headless=new",
  "--disable-gpu",
  "--no-first-run",
  "--no-default-browser-check",
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${join(tmpdir(), `shotwright-copilot-${Date.now()}`)}`,
  "--window-size=1440,1280",
  "about:blank",
]);

try {
  await waitForJson("/json/version");

  // ------------------------------------------------------------- no worker
  const offline = await openPage({ injectEndpoint: false });
  const offState = await evaluate(offline, loadSample);
  assert(offState === "ready", "sample set renders without a worker");

  const disabled = await evaluate(
    offline,
    `(() => {
      const button = [...document.querySelectorAll("button")].find((b) => /Write with AI/.test(b.textContent || ""));
      return button ? { disabled: button.disabled, title: button.title } : null;
    })()`,
  );
  assert(disabled !== null, "AI button exists");
  assert(disabled?.disabled === true, "AI button is disabled when the worker is absent");
  assert(
    /unavailable/i.test(disabled?.title ?? "") && /templates/i.test(disabled?.title ?? ""),
    "disabled tooltip points at templates",
  );

  const studioStillWorks = await evaluate(
    offline,
    `document.querySelectorAll(".tiles img").length`,
  );
  assert(studioStillWorks === 6, "Studio previews are unaffected");
  offline.close();

  // ------------------------------------------------------------- fake worker
  const online = await openPage({ injectEndpoint: true });
  const onState = await evaluate(online, loadSample);
  assert(onState === "ready", "sample set renders with a worker");

  const ready = await evaluate(
    online,
    `(() => {
      const button = [...document.querySelectorAll("button")].find((b) => /Write with AI/.test(b.textContent || ""));
      return button ? { disabled: button.disabled, title: button.title } : null;
    })()`,
  );
  assert(ready?.disabled === false, "AI button is enabled when the worker answers");

  const clicked = await evaluate(
    online,
    `(async () => {
      const button = [...document.querySelectorAll("button")].find((b) => /Write with AI/.test(b.textContent || ""));
      if (!button) return "no button";
      button.click();
      const start = performance.now();
      while (performance.now() - start < 9000) {
        await new Promise((r) => setTimeout(r, 100));
        const notice = [...document.querySelectorAll("p.notice")].find((p) => /AI wrote/.test(p.textContent || ""));
        if (notice) return notice.textContent.trim();
      }
      return "no notice";
    })()`,
  );
  assert(
    typeof clicked === "string" && /AI wrote 3 of 6/.test(clicked),
    `notice reports the accepted slots (${clicked})`,
  );

  const headlines = await evaluate(
    online,
    `[...document.querySelectorAll(".tile input")].map((input) => input.value)`,
  );
  assert(
    Array.isArray(headlines) &&
      headlines[0] === "Know your week" &&
      headlines[1] === "Watch it climb" &&
      headlines[2] === "Tune it once",
    `headlines were replaced (${(headlines ?? []).join(" | ")})`,
  );

  const rewritten = await evaluate(
    online,
    `[...document.querySelectorAll("button")].some((b) => /Rewrite with AI/.test(b.textContent || ""))`,
  );
  assert(rewritten === true, "button offer becomes Rewrite with AI");
  online.close();
} finally {
  chrome.kill();
  fake.close();
}

if (process.exitCode) {
  console.error("FAIL: copilot check");
} else {
  console.log("PASS: Copilot is optional, silent on failure, and replaces copy when available");
}
