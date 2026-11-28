/**
 * End-to-end check of the standalone validator (T16).
 *
 *   npm run dev
 *   node scripts/validator-check.mjs
 *
 * Opens /#/validate, drops three PNGs made in the page (one opaque, one with an alpha
 * channel, one absurdly wide), and asserts the report covers size, alpha, aspect,
 * bytes, count and both stores. No file leaves the browser.
 */
import { spawn } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const PORT = 9337;
const URL = (process.env.APP_URL ?? "http://localhost:5173/") + "#/validate";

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

function assert(condition, message) {
  if (!condition) {
    console.error(`FAIL: ${message}`);
    process.exitCode = 1;
    return false;
  }
  console.log(`ok   ${message}`);
  return true;
}

const chrome = spawn(CHROME, [
  "--headless=new",
  "--disable-gpu",
  "--no-first-run",
  "--no-default-browser-check",
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${join(tmpdir(), `shotwright-validator-${Date.now()}`)}`,
  "--window-size=1440,1400",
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
  await cdp.send("Page.navigate", { url: URL });
  await sleep(3000);

  const route = await evaluate(cdp, `location.hash`);
  assert(route === "#/validate", "the validator has a shareable URL");
  const active = await evaluate(
    cdp,
    `(() => {
      const tab = [...document.querySelectorAll("nav button")].find((b) => b.classList.contains("active"));
      return tab ? tab.textContent.trim() : null;
    })()`,
  );
  assert(active === "Check sizes", "the validator tab is selected from the hash");

  const drop = `(async () => {
    const make = async (width, height, opaque, corner) => {
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d", { alpha: !opaque });
      ctx.fillStyle = "#232338";
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = "#7c6cf0";
      ctx.fillRect(40, 40, width - 80, Math.min(400, height - 80));
      if (corner) ctx.clearRect(0, 0, 24, 24);
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
      const head = new Uint8Array(await blob.slice(0, 33).arrayBuffer());
      return { blob, colourType: head[25] };
    };

    const opaque = await make(1320, 2868, true, false);
    const alpha = await make(1320, 2868, false, true);
    const wide = await make(4096, 1000, true, false);

    const data = new DataTransfer();
    data.items.add(new File([opaque.blob], "opaque.png", { type: "image/png" }));
    data.items.add(new File([alpha.blob], "alpha.png", { type: "image/png" }));
    data.items.add(new File([wide.blob], "wide.png", { type: "image/png" }));

    const zone = document.querySelector(".dropzone");
    if (!zone) return { error: "no dropzone" };
    zone.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer: data }));

    const start = performance.now();
    while (performance.now() - start < 20000) {
      await new Promise((r) => setTimeout(r, 100));
      if (document.querySelectorAll("tbody tr").length === 3) {
        return {
          colourTypes: [opaque.colourType, alpha.colourType, wide.colourType],
          text: document.body.innerText,
        };
      }
    }
    return { error: "rows did not appear", text: document.body.innerText.slice(0, 400) };
  })()`;

  const report = await evaluate(cdp, drop);
  assert(!report.error, `drop is accepted (${report.error ?? "3 rows"})`);
  assert(
    Array.isArray(report.colourTypes) &&
      report.colourTypes[0] === 2 &&
      report.colourTypes[1] === 6,
    `test images have the expected PNG colour types (${report.colourTypes?.join(", ")})`,
  );

  const text = report.text ?? "";
  assert(text.includes("1320×2868"), "size is reported");
  assert(text.includes("2.17:1"), "aspect ratio is reported");
  assert(text.includes("4096×1000") && text.includes("4.10:1"), "wide image and its aspect are reported");
  assert(/yes/.test(text) && /alpha channel/i.test(text), "the alpha channel is reported as a problem");
  assert(/KB|MB/.test(text), "bytes are reported");

  const appleVerdict = await evaluate(
    cdp,
    `(() => {
      const panel = [...document.querySelectorAll(".panel")].find((p) => /checked for App Store/i.test(p.innerText));
      return panel ? panel.innerText : null;
    })()`,
  );
  assert(appleVerdict !== null, "an App Store verdict is shown");
  assert(/As Google Play: \d+ errors?/.test(appleVerdict ?? ""), "the other store is summarised before switching");

  const switchStore = await evaluate(
    cdp,
    `(async () => {
      const button = [...document.querySelectorAll("button")].find((b) => /Check as Google Play/.test(b.textContent || ""));
      if (!button) return "no button";
      button.click();
      const start = performance.now();
      while (performance.now() - start < 5000) {
        await new Promise((r) => setTimeout(r, 100));
        if (/checked for Google Play/.test(document.body.innerText)) return "switched";
      }
      return "did not switch";
    })()`,
  );
  assert(switchStore === "switched", "the report can be re-run for the other store");

  const playText = await evaluate(cdp, `document.body.innerText`);
  assert(/checked for Google Play/.test(playText), "Play verdict is shown");
  assert(/aspect ratio 4\.10:1/i.test(playText), "Play flags the wide aspect ratio");
  assert(!/alpha channel/i.test(playText), "Play allows an alpha channel on screenshots");

  cdp.close();
} finally {
  chrome.kill();
}

if (process.exitCode) {
  console.error("FAIL: validator check");
} else {
  console.log("PASS: validator reports size, alpha, aspect, count, bytes and both stores");
}
