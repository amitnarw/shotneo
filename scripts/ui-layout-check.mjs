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
 * A7 only the Set section is open on fresh localStorage, and .panel-row is a grid
 * A8 no tile says "not analysed" and no tile artboard has a large empty band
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
    // Every viewport starts from the same fresh-storage state as a first visit.
    await evaluate(cdp, `(() => { localStorage.clear(); location.reload(); return "reloading"; })()`);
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

    const tiles = await evaluate(
      cdp,
      `(() => {
        const list = document.querySelector(".tiles");
        if (!list) return { error: "no .tiles" };
        const items = [...list.querySelectorAll(".tile")];
        const rows = [];
        for (const item of [...items].sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)) {
          const top = item.getBoundingClientRect().top;
          let row = rows.find((r) => Math.abs(r.top - top) <= 2);
          if (!row) { row = { top, heights: [] }; rows.push(row); }
          row.heights.push(item.getBoundingClientRect().height);
        }
        const deltas = rows.map((r) => Math.max(...r.heights) - Math.min(...r.heights));
        const caption = items[0]?.querySelector(".tile-caption");
        const selected = [...list.querySelectorAll('[aria-selected="true"]')];
        return {
          mode: list.dataset.mode,
          items: items.length,
          images: list.querySelectorAll("img").length,
          inputs: list.querySelectorAll("input").length,
          rows: rows.length,
          maxRowDelta: Math.max(...deltas, 0),
          captionMinHeight: caption ? getComputedStyle(caption).minHeight : null,
          selectedCount: selected.length,
          outline: selected[0] ? getComputedStyle(selected[0]).outlineStyle : "none",
        };
      })()`,
    );
    assert(tiles.error === undefined && tiles.mode === "grid", `${view.name}: grid mode is the default`, JSON.stringify(tiles));
    assert(
      tiles.items === 6 && tiles.images === 6 && tiles.inputs === 6,
      `${view.name}: selector contract holds (one img + input per panel)`,
      JSON.stringify(tiles),
    );
    assert(
      tiles.maxRowDelta <= 2 && tiles.rows >= 1,
      `${view.name}: A4 equal tile heights per row`,
      JSON.stringify(tiles),
    );
    assert(
      tiles.captionMinHeight !== null && parseFloat(tiles.captionMinHeight) > 0,
      `${view.name}: A5 fixed caption space`,
      JSON.stringify(tiles),
    );
    assert(
      tiles.selectedCount === 1 && tiles.outline !== "none",
      `${view.name}: A6 one selected tile with a visible outline`,
      JSON.stringify(tiles),
    );

    const sections = await evaluate(
      cdp,
      `(() => {
        const all = [...document.querySelectorAll("details.section")];
        return {
          count: all.length,
          open: all.filter((d) => d.open).map((d) => (d.querySelector("summary")?.textContent || "").trim()),
          stored: localStorage.getItem("shotwright.ui.sections"),
        };
      })()`,
    );
    assert(
      sections.count === 4 &&
        sections.open.length === 1 &&
        /Set/.test(sections.open[0] ?? ""),
      `${view.name}: A7 only Set is open on fresh localStorage`,
      JSON.stringify(sections),
    );

    const panelRow = await evaluate(
      cdp,
      `(async () => {
        const summary = [...document.querySelectorAll("details.section summary")].find(
          (s) => /Panels/.test(s.textContent || ""),
        );
        if (!summary) return { error: "no Panels section" };
        summary.click();
        await new Promise((r) => setTimeout(r, 100));
        const row = document.querySelector(".panel-row");
        return {
          display: row ? getComputedStyle(row).display : null,
          rows: document.querySelectorAll(".panel-row").length,
        };
      })()`,
    );
    assert(
      panelRow.display === "grid" && panelRow.rows === 6,
      `${view.name}: A7 panel rows use the grid layout`,
      JSON.stringify(panelRow),
    );

    await evaluate(cdp, `(() => {
      const rail = document.querySelector(".controls");
      const row = document.querySelector(".panel-row");
      if (rail && row) {
        rail.scrollTop += row.getBoundingClientRect().top - rail.getBoundingClientRect().top - 24;
      }
      return "ok";
    })()`);
    const panelsShot = await cdp.send("Page.captureScreenshot", { format: "png" });
    writeFileSync(
      `out/ui-layout-${view.name}-panels.png`,
      Buffer.from(panelsShot.data, "base64"),
    );
    console.log(`wrote out/ui-layout-${view.name}-panels.png`);

    const stale = await evaluate(
      cdp,
      `[...document.querySelectorAll(".tile")].filter((t) => /not analysed/i.test(t.textContent || "")).length`,
    );
    assert(
      stale === 0,
      `${view.name}: A8 no tile says "not analysed"`,
      `${stale} stale tiles`,
    );

    // Sample the rendered pixels: a contiguous run of four near-uniform bands
    // out of eight is a visibly empty artboard, not a designed composition.
    const emptyBands = await evaluate(
      cdp,
      `(async () => {
        const out = [];
        for (const img of [...document.querySelectorAll(".tiles img")]) {
          try { await img.decode(); } catch { return [{ error: "decode failed" }]; }
          const canvas = document.createElement("canvas");
          canvas.width = 64;
          canvas.height = 128;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, 64, 128);
          const data = ctx.getImageData(0, 0, 64, 128).data;
          const avgs = [];
          const spreads = [];
          for (let by = 0; by < 128; by += 16) {
            let sum = 0, n = 0, min = 255, max = 0;
            for (let y = by; y < by + 16; y++) {
              for (let x = 0; x < 64; x += 2) {
                const i = (y * 64 + x) * 4;
                const lum = (data[i] + data[i + 1] + data[i + 2]) / 3;
                sum += lum; n++;
                min = Math.min(min, lum); max = Math.max(max, lum);
              }
            }
            avgs.push(sum / n);
            spreads.push(max - min);
          }
          const mean = avgs.reduce((a, b) => a + b, 0) / avgs.length;
          let run = 0, longest = 0;
          for (let i = 0; i < avgs.length; i++) {
            const quiet = Math.abs(avgs[i] - mean) < 6 && spreads[i] < 14;
            run = quiet ? run + 1 : 0;
            longest = Math.max(longest, run);
          }
          out.push(longest);
        }
        return out;
      })()`,
    );
    assert(
      Array.isArray(emptyBands) &&
        emptyBands.length === 6 &&
        emptyBands.every((n) => typeof n === "number" && n < 4),
      `${view.name}: A8 no tile has a contiguous empty region`,
      JSON.stringify(emptyBands),
    );

    const overlaps = await evaluate(
      cdp,
      `(() => {
        const intersect = (r, b) => ({
          left: Math.max(r.left, b.left), right: Math.min(r.right, b.right),
          top: Math.max(r.top, b.top), bottom: Math.min(r.bottom, b.bottom),
        });
        // Clip to the viewport and to every scrolling ancestor: a rail element
        // scrolled out of view is not "overlapping" the stage beside it.
        const visible = (e) => {
          let r = intersect(e.getBoundingClientRect(), {
            left: 0, right: innerWidth, top: 0, bottom: innerHeight,
          });
          let p = e.parentElement;
          while (p) {
            const st = getComputedStyle(p);
            if (/(auto|scroll|hidden)/.test(st.overflowY + st.overflowX)) {
              r = intersect(r, p.getBoundingClientRect());
            }
            p = p.parentElement;
          }
          return r;
        };
        const els = [...document.querySelectorAll('button, input, select, textarea, a[href]')]
          .map((e) => ({ e, r: visible(e) }))
          .filter(({ r }) => r.right - r.left > 1 && r.bottom - r.top > 1);
        const bad = [];
        for (let i = 0; i < els.length; i++) {
          for (let j = i + 1; j < els.length; j++) {
            const a = els[i].r;
            const b = els[j].r;
            const dx = Math.min(a.right, b.right) - Math.max(a.left, b.left);
            const dy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
            if (dx > 1 && dy > 1) {
              const name = (e) => e.tagName + "." + e.className + "#" + (e.getAttribute("aria-label") || (e.textContent || "").trim().slice(0, 20));
              bad.push({ a: name(els[i].e), b: name(els[j].e), dx: Math.round(dx), dy: Math.round(dy) });
            }
          }
        }
        return bad.slice(0, 5);
      })()`,
    );
    assert(
      Array.isArray(overlaps) && overlaps.length === 0,
      `${view.name}: A7 no overlapping interactive controls`,
      JSON.stringify(overlaps),
    );

    const arrows = await evaluate(
      cdp,
      `(async () => {
        const list = document.querySelector(".tiles");
        const selected = list.querySelector('[aria-selected="true"]');
        if (!selected) return "no selection";
        selected.focus();
        const before = selected.getAttribute("aria-selected") === "true" ? [...list.querySelectorAll('.tile')].indexOf(selected) : -1;
        selected.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
        await new Promise((r) => setTimeout(r, 80));
        const all = [...list.querySelectorAll('.tile')];
        const after = all.findIndex((t) => t.getAttribute("aria-selected") === "true");
        return before === 0 && after === 1 ? "moved" : \`before=\${before} after=\${after}\`;
      })()`,
    );
    assert(arrows === "moved", `${view.name}: ArrowRight moves the selection`, arrows);

    await evaluate(cdp, `(async () => {
      const panels = [...document.querySelectorAll("details.section")].find(
        (d) => /Panels/.test((d.querySelector("summary")?.textContent || "")),
      );
      if (panels?.open) panels.open = false;
      const rail = document.querySelector(".controls");
      if (rail) rail.scrollTop = 0;
      const stage = document.querySelector(".studio-stage");
      if (stage) stage.scrollTop = 0;
      return "ok";
    })()`);
    let shot = await cdp.send("Page.captureScreenshot", { format: "png" });
    let file = `out/ui-layout-${view.name}.png`;
    writeFileSync(file, Buffer.from(shot.data, "base64"));
    console.log(`wrote ${file}`);

    const strip = await evaluate(
      cdp,
      `(async () => {
        const toggle = [...document.querySelectorAll("button")].find((b) => /^(Strip view|Grid view)$/.test((b.textContent || "").trim()));
        if (!toggle) return { error: "no mode toggle" };
        toggle.click();
        await new Promise((r) => setTimeout(r, 250));
        const list = document.querySelector(".tiles");
        const items = [...list.querySelectorAll(".tile")];
        return {
          mode: list.dataset.mode,
          items: items.length,
          images: list.querySelectorAll("img").length,
          inputs: list.querySelectorAll("input").length,
          widths: items.map((t) => Math.round(t.getBoundingClientRect().width)),
          selected: list.querySelectorAll('[aria-selected="true"]').length,
          overflow: document.documentElement.scrollWidth - window.innerWidth,
        };
      })()`,
    );
    assert(
      strip.error === undefined &&
        strip.mode === "strip" &&
        strip.items === 6 &&
        strip.images === 6 &&
        strip.inputs === 6 &&
        strip.selected === 1 &&
        strip.widths.every((w) => w >= 90 && w <= 100) &&
        strip.overflow <= 1,
      `${view.name}: strip mode keeps every panel and input mounted`,
      JSON.stringify(strip),
    );
    shot = await cdp.send("Page.captureScreenshot", { format: "png" });
    file = `out/ui-layout-${view.name}-strip.png`;
    writeFileSync(file, Buffer.from(shot.data, "base64"));
    console.log(`wrote ${file}`);

    await evaluate(cdp, `(async () => {
      const toggle = [...document.querySelectorAll("button")].find((b) => /^(Strip view|Grid view)$/.test((b.textContent || "").trim()));
      if (toggle) toggle.click();
      await new Promise((r) => setTimeout(r, 200));
      return "ok";
    })()`);
  }

  cdp.close();
} finally {
  chrome.kill();
}

console.log(`\n${failures === 0 ? "ALL LAYOUT CHECKS PASSED" : `${failures} LAYOUT CHECK(S) FAILED`}`);
process.exitCode = failures === 0 ? 0 : 1;
