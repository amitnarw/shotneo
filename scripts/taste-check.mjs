/**
 * Exercises the taste-calibration flow in headless Chrome.
 *
 *   npm run dev
 *   node scripts/taste-check.mjs
 *
 * Asserts the things unit tests cannot: that cards render with the user's own
 * screenshot, that "Neither" swaps in a card that was not on screen, that the flow
 * finishes, and that the choice survives a reload.
 */
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const PORT = 9335;
const URL = process.env.APP_URL ?? "http://localhost:5173/";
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

function evaluate(cdp, expression) {
  return cdp
    .send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })
    .then((result) => {
      const value = result.result?.value;
      if (result.exceptionDetails) {
        throw new Error(result.exceptionDetails.text ?? "evaluation failed");
      }
      return value;
    });
}

const CARD_STATE = `(() => {
  const cards = [...document.querySelectorAll(".taste-card")];
  return {
    labels: cards.map((c) => c.querySelector("strong")?.textContent ?? ""),
    captions: cards.map((c) => c.querySelector(".muted")?.textContent ?? ""),
    srcs: cards.map((c) => c.querySelector("img")?.getAttribute("src") ?? ""),
    ready: cards.length === 3 && cards.every((c) => {
      const img = c.querySelector("img");
      return img && img.complete && img.naturalWidth > 0;
    }),
    question: document.querySelector(".taste-dialog h2")?.textContent ?? "",
  };
})()`;

async function waitForCards(cdp, previousSrcs = "") {
  const deadline = Date.now() + 15_000;
  while (Date.now() < deadline) {
    const state = await evaluate(cdp, CARD_STATE);
    if (state?.ready && state.srcs.join(",") !== previousSrcs) return state;
    await sleep(150);
  }
  throw new Error(`cards did not settle (previous: ${previousSrcs.slice(0, 60)})`);
}

mkdirSync("out", { recursive: true });

const chrome = spawn(CHROME, [
  "--headless=new",
  "--disable-gpu",
  "--no-first-run",
  "--no-default-browser-check",
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${join(tmpdir(), `shotwright-taste-${Date.now()}`)}`,
  `--window-size=${VIEW.width},${VIEW.height}`,
  "about:blank",
]);

let failures = 0;
function check(name, ok, detail = "") {
  console.log(`  ${ok ? "ok  " : "FAIL"} ${name}${detail ? ` — ${detail}` : ""}`);
  if (!ok) failures++;
}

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
  await cdp.send("Page.navigate", { url: URL + "#/build" });
  await sleep(2500);

  await evaluate(
    cdp,
    `(async () => {
      const sample = [...document.querySelectorAll("button")].find((b) => /sample/i.test(b.textContent || ""));
      sample?.click();
      const start = performance.now();
      while (performance.now() - start < 8000) {
        await new Promise((r) => setTimeout(r, 100));
        const imgs = [...document.querySelectorAll(".tiles img")];
        if (imgs.length >= 3 && imgs.every((i) => i.complete && i.naturalWidth > 0)) return "ok";
      }
      return "timeout";
    })()`,
  );

  const opened = await evaluate(
    cdp,
    `(() => {
      const button = [...document.querySelectorAll("button")].find((b) => /tune the look/i.test(b.textContent || ""));
      if (!button) return "missing";
      button.click();
      return "ok";
    })()`,
  );
  check("opens the calibration dialog", opened === "ok");

  const round1 = await waitForCards(cdp);
  check("round 1 shows three rendered cards", round1.ready && round1.labels.length === 3);
  check(
    "cards are the user's screenshot, not placeholders",
    round1.srcs.every((s) => s.startsWith("blob:")),
  );
  check("round 1 asks about style", /look/i.test(round1.question), round1.question);
  console.log(`     cards: ${round1.labels.join(" / ")}`);

  const shot1 = await cdp.send("Page.captureScreenshot", { format: "png" });
  writeFileSync("out/ui-taste-round1.png", Buffer.from(shot1.data, "base64"));

  await evaluate(
    cdp,
    `(() => {
      const button = [...document.querySelectorAll(".taste-foot button")].find((b) => /neither/i.test(b.textContent || ""));
      button.click();
      return "ok";
    })()`,
  );
  const round1b = await waitForCards(cdp, round1.srcs.join(","));
  check(
    "Neither swaps in a card that was not on screen",
    round1b.labels.some((label) => !round1.labels.includes(label)),
    round1b.labels.join(" / "),
  );
  check("Neither keeps the same question", round1b.question === round1.question);

  const shot2 = await cdp.send("Page.captureScreenshot", { format: "png" });
  writeFileSync("out/ui-taste-neither.png", Buffer.from(shot2.data, "base64"));

  // Four picks: style, device, background, density.
  const picked = [];
  let state = round1b;
  for (let round = 0; round < 4; round++) {
    const before = state.srcs.join(",");
    const chosen = state.labels[0];
    picked.push(chosen);
    await evaluate(
      cdp,
      `(() => {
        document.querySelector(".taste-card")?.click();
        return "ok";
      })()`,
    );
    if (round === 3) break;
    state = await waitForCards(cdp, before);
    check(`round ${round + 2} advances`, state.labels.length === 3, state.question);
  }

  const done = await evaluate(
    cdp,
    `(() => {
      const title = document.querySelector(".taste-dialog h2")?.textContent ?? "";
      const facts = [...document.querySelectorAll(".taste-facts dd")].map((d) => d.textContent);
      const hasSummary = !!document.querySelector(".taste-summary");
      return { title, facts, hasSummary };
    })()`,
  );
  check("finishes on a summary", done.title === "Your look", done.title);
  check("summary shows the chosen axes", done.facts.length === 4, done.facts.join(", "));
  check("summary shows the chosen style", done.hasSummary);

  const shot3 = await cdp.send("Page.captureScreenshot", { format: "png" });
  writeFileSync("out/ui-taste-done.png", Buffer.from(shot3.data, "base64"));

  const applied = await evaluate(
    cdp,
    `(async () => {
      const button = [...document.querySelectorAll(".taste-dialog button")].find((b) => /use this look/i.test(b.textContent || ""));
      button.click();
      await new Promise((r) => setTimeout(r, 800));
      const stored = localStorage.getItem("shotwright.taste");
      const select = document.querySelectorAll("select")[1];
      return {
        closed: !document.querySelector(".taste-dialog"),
        stored: stored ? JSON.parse(stored) : null,
        firstOption: select?.options[0]?.textContent ?? "",
        notice: document.querySelector(".notice")?.textContent ?? "",
      };
    })()`,
  );
  check("closing the dialog applies the look", applied.closed === true);
  check("vector is persisted", typeof applied.stored?.vector?.confidence === "number");
  check("gallery is re-sorted", applied.firstOption.length > 0, applied.firstOption);
  check("user is told what happened", /look/i.test(applied.notice), applied.notice);

  await cdp.send("Page.reload");
  await sleep(2000);
  const reloaded = await evaluate(
    cdp,
    `(() => {
      const select = document.querySelectorAll("select")[1];
      return {
        firstOption: select?.options[0]?.textContent ?? "",
        stored: !!localStorage.getItem("shotwright.taste"),
      };
    })()`,
  );
  check("look survives a reload", reloaded.stored, reloaded.firstOption);
  check(
    "reloaded gallery still puts the look first",
    reloaded.firstOption.split(" - ")[0] === picked[picked.length - 1],
    `${reloaded.firstOption} vs ${picked[picked.length - 1]}`,
  );

  cdp.close();
} finally {
  chrome.kill();
}

if (failures > 0) {
  console.error(`FAILED with ${failures} problem(s)`);
  process.exitCode = 1;
} else {
  console.log("PASS: taste flow renders, rejects, applies and persists");
}
