/**
 * End-to-end check of the legal pages and ad placement (T18).
 *
 *   npm run dev
 *   node scripts/legal-check.mjs
 *
 * Ads are enabled through the dev-only global so the reserved slot is actually in the
 * DOM. It must sit below the preview grid and overlap no rendered screenshot. Then the
 * two legal routes must render and return to the builder.
 */
import { spawn } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const PORT = 9339;
const URL = process.env.APP_URL ?? "http://localhost:5173/";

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
  `--user-data-dir=${join(tmpdir(), `shotneo-legal-${Date.now()}`)}`,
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
  await cdp.send("Page.addScriptToEvaluateOnNewDocument", {
    source: "globalThis.__SHOTNEO_ADS__ = true;",
  });
  // The tool now lives at /build; "/" is the landing page.
  await cdp.send("Page.navigate", { url: URL + "build" });
  await sleep(3000);

  // ------------------------------------------------------------- ad placement
  const sample = await evaluate(
    cdp,
    `(async () => {
      let button = null;
      const start = performance.now();
      while (performance.now() - start < 30000) {
        button = [...document.querySelectorAll("button")].find((b) => /sample/i.test(b.textContent || ""));
        if (button) break;
        await new Promise((r) => setTimeout(r, 150));
      }
      if (!button) return "no sample button";
      button.click();
      const wait = performance.now();
      while (performance.now() - wait < 20000) {
        await new Promise((r) => setTimeout(r, 100));
        const imgs = [...document.querySelectorAll(".tiles img")];
        if (imgs.length >= 3 && imgs.every((i) => i.complete && i.naturalWidth > 0)) return "ready";
      }
      return "tiles timed out";
    })()`,
  );
  assert(sample === "ready", "preview set renders");

  const placement = await evaluate(
    cdp,
    `(() => {
      const ad = document.querySelector(".ad-slot");
      if (!ad) return { error: "no ad slot" };
      const adRect = ad.getBoundingClientRect();
      const previews = [...document.querySelectorAll(".tiles img")].map((img) => img.getBoundingClientRect());
      const overlaps = (a, b) => !(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top);
      return {
        overlap: previews.some((rect) => overlaps(adRect, rect)),
        below: adRect.top >= Math.min(...previews.map((rect) => rect.bottom)),
        label: /advertisement/i.test(ad.innerText),
        scripts: ad.querySelectorAll("script, iframe").length,
        sponsor: Boolean(document.querySelector(".sponsor-slot")),
      };
    })()`,
  );
  assert(placement?.error === undefined, "the reserved ad slot is present when enabled");
  assert(placement.label === true, "the slot is labelled Advertisement");
  assert(placement.scripts === 0, "no ad script or iframe is loaded");
  assert(placement.overlap === false, "the ad does not overlap any screenshot");
  assert(placement.below === true, "the ad sits below the preview grid");
  assert(placement.sponsor === false, "no unsold sponsor card is rendered");

  // ------------------------------------------------------------- privacy
  const privacy = await evaluate(
    cdp,
    `(async () => {
      const link = [...document.querySelectorAll(".footer-links a")].find((a) => a.getAttribute("href") === "/privacy");
      if (!link) return "no privacy link";
      link.click();
      const start = performance.now();
      while (performance.now() - start < 8000) {
        await new Promise((r) => setTimeout(r, 100));
        const heading = document.querySelector(".legal h2");
        if (heading && /Privacy/i.test(heading.textContent || "")) return document.querySelector(".legal").innerText;
      }
      return "no privacy page";
    })()`,
  );
  assert(typeof privacy === "string" && /never uploaded/i.test(privacy), "privacy page says images are never uploaded");
  assert(/\/ai\/copy/.test(privacy), "privacy page names the one endpoint");
  assert(/screen summaries/i.test(privacy) && /never contains images/i.test(privacy), "privacy page scopes the payload");
  assert(/No advertising network/i.test(privacy), "privacy page states the current ad position");

  // ------------------------------------------------------------- device frames
  const frames = await evaluate(
    cdp,
    `(async () => {
      const link = [...document.querySelectorAll(".footer-links a")].find((a) => a.getAttribute("href") === "/legal/device-frames");
      if (!link) return "no device-frames link";
      link.click();
      const start = performance.now();
      while (performance.now() - start < 8000) {
        await new Promise((r) => setTimeout(r, 100));
        const heading = document.querySelector(".legal h2");
        if (heading && /Device frames/i.test(heading.textContent || "")) return document.querySelector(".legal").innerText;
      }
      return "no frames page";
    })()`,
  );
  assert(/simple shape drawn in code/i.test(frames), "device-frames page explains the drawn shells");
  assert(/None of it is Apple artwork/i.test(frames), "device-frames page disclaims Apple artwork");
  assert(/not affiliated/i.test(frames), "device-frames page disclaims affiliation");

  const back = await evaluate(
    cdp,
    `(async () => {
      const link = [...document.querySelectorAll(".legal a")].find((b) => /Back to the tool/i.test(b.textContent || ""));
      if (!link) return "no back link";
      link.click();
      const start = performance.now();
      while (performance.now() - start < 5000) {
        await new Promise((r) => setTimeout(r, 100));
        if (document.querySelector(".controls")) return location.pathname;
      }
      return "did not return";
    })()`,
  );
  assert(back === "/build", "the legal page returns to the builder");

  const footer = await evaluate(
    cdp,
    `[...document.querySelectorAll(".footer-links a")].map((a) => a.getAttribute("href"))`,
  );
  assert(
    Array.isArray(footer) && footer.includes("/privacy") && footer.includes("/legal/device-frames"),
    "the footer links both pages",
  );

  cdp.close();
} finally {
  chrome.kill();
}

if (process.exitCode) {
  console.error("FAIL: legal check");
} else {
  console.log("PASS: legal pages render and the ad slot never covers a screenshot");
}
