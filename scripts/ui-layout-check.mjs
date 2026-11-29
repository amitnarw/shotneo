/**
 * Layout and accessibility assertions for the build route, driven through CDP
 * on headless Chrome.
 *
 *   npm run dev
 *   node scripts/ui-layout-check.mjs
 *
 * A1  no horizontal overflow
 * A2  Download reachable inside the viewport without page scrolling
 * A3  the controls rail owns its scroll contract
 * A4  equal tile heights per row (grid mode)
 * A5  fixed caption space on every tile
 * A6  exactly one selected tile with a visible outline
 * A7  no overlapping interactive controls
 * A8  tab order: every visible control is focused once, in DOM order, with a ring
 * A9  the whole suite runs under emulated light and dark colour schemes
 * A10 sampled text contrast for h1, h2, .muted, button and summary
 * A11 no dead controls: ranges are styled and no stray Icon picker is visible
 *
 * The older structural checks (selector contract, section defaults, panel-row
 * grid, stale copy, empty artboards, arrow keys and strip mode) are kept as
 * labelled assertions so the U1-U4 contract is still verified every run.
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
const ALL_VIEWS = [
  { w: 1440, h: 900, name: "1440x900" },
  { w: 1280, h: 720, name: "1280x720" },
  { w: 768, h: 1024, name: "768x1024" },
  { w: 390, h: 844, name: "390x844" },
];
const ALL_THEMES = [
  { value: "dark", name: "dark" },
  { value: "light", name: "light" },
];
// Optional local filters: ONLY_VIEW=390x844 ONLY_THEME=dark node scripts/ui-layout-check.mjs
const VIEWS = ALL_VIEWS.filter((v) => !process.env.ONLY_VIEW || v.name === process.env.ONLY_VIEW);
const THEMES = ALL_THEMES.filter((t) => !process.env.ONLY_THEME || t.name === process.env.ONLY_THEME);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failures = 0;
const results = [];

function assert(context, ok, label, detail = "") {
  const full = `${context} ${label}`;
  results.push({ context, label, ok });
  if (ok) {
    console.log(`PASS  ${full}`);
  } else {
    failures++;
    console.error(`FAIL  ${full}${detail ? ` — ${detail}` : ""}`);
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

/** A8: tag the expected focusables, send real Tab key events, then compare. */
const tagFocusables = `(() => {
  // Reset Chrome's sequential-navigation starting point: a previous .focus()
  // (the arrow-key test) otherwise makes Tab resume in the middle of the list.
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  document.body.setAttribute("tabindex", "-1");
  document.body.focus({ preventScroll: true });
  document.body.removeAttribute("tabindex");
  const visible = (e) => {
    const r = e.getBoundingClientRect();
    const cs = getComputedStyle(e);
    return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && cs.display !== "none";
  };
  // A closed <details> hides its contents but its own <summary> stays tabbable;
  // a summary nested inside another closed <details> does not.
  const open = (e) => {
    let p = e.parentElement;
    if (e.tagName === "SUMMARY" && p?.tagName === "DETAILS") p = p.parentElement;
    for (; p; p = p.parentElement) {
      if (p.tagName === "DETAILS" && !p.open) return false;
    }
    return true;
  };
  const all = [...document.querySelectorAll(
    'button, input, select, textarea, a[href], summary, [tabindex="0"]',
  )];
  const list = all.filter(
    (e) => !e.disabled && e.tabIndex >= 0 && open(e) && visible(e),
  );
  for (const e of document.querySelectorAll("[data-tab-check]")) e.removeAttribute("data-tab-check");
  list.forEach((e, i) => { e.dataset.tabCheck = String(i); });
  return { count: list.length, tags: list.map((e) => (e.getAttribute("aria-label") || e.textContent || e.tagName).trim().slice(0, 28)) };
})()`;

const activeFocus = `(() => {
  const a = document.activeElement;
  return {
    id: a && a.dataset ? (a.dataset.tabCheck ?? null) : null,
    tag: a ? a.tagName : "",
    outline: a && getComputedStyle(a).outlineStyle !== "none",
  };
})()`;

/** A10: compute WCAG contrast against the effective (composited) background. */
const contrastSample = `(() => {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const rgb = (a) => "rgb(" + a[0] + "," + a[1] + "," + a[2] + ")";
  const flatten = (fg, bg) => {
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = rgb(bg);
    ctx.fillRect(0, 0, 1, 1);
    ctx.fillStyle = fg;
    ctx.fillRect(0, 0, 1, 1);
    const d = ctx.getImageData(0, 0, 1, 1).data;
    return [d[0], d[1], d[2]];
  };
  const lum = (c) => {
    const v = c.map((n) => {
      const s = n / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
  };
  const effectiveBg = (el) => {
    const chain = [];
    for (let p = el; p; p = p.parentElement) chain.push(p);
    chain.reverse();
    let bg = [255, 255, 255];
    for (const p of chain) {
      const c = getComputedStyle(p).backgroundColor;
      if (c && c !== "transparent" && !/^rgba\\(0, 0, 0, 0\\)$/.test(c)) bg = flatten(c, bg);
    }
    return bg;
  };
  const els = [...document.querySelectorAll("h1, h2, .muted, button, summary")].filter((e) => {
    const r = e.getBoundingClientRect();
    const cs = getComputedStyle(e);
    return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" &&
      cs.display !== "none";
  });
  const bad = [];
  for (const e of els) {
    const cs = getComputedStyle(e);
    const bg = effectiveBg(e);
    const fg = flatten(cs.color, bg);
    const l1 = lum(fg);
    const l2 = lum(bg);
    const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    const size = parseFloat(cs.fontSize);
    const weight = Number(cs.fontWeight) || 400;
    const min = size >= 24 || (size >= 18.66 && weight >= 700) ? 3 : 4.5;
    if (ratio < min) {
      bad.push({
        text: (e.textContent || e.tagName).trim().slice(0, 26),
        ratio: Math.round(ratio * 100) / 100,
        min,
        size,
      });
    }
  }
  return { sampled: els.length, bad: bad.slice(0, 8) };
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

  for (const theme of THEMES) {
    // A9: the complete suite runs once per emulated colour scheme.
    await cdp.send("Emulation.setEmulatedMedia", {
      features: [{ name: "prefers-color-scheme", value: theme.value }],
    });

    for (const view of VIEWS) {
      const ctx = `${theme.name} ${view.name}`;
      console.log(`\n# ${ctx}`);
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
      assert(ctx, sample === "ready", "sample renders six previews", sample);

      const overflow = await evaluate(
        cdp,
        `({ scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth })`,
      );
      assert(
        ctx,
        overflow.scrollWidth <= overflow.innerWidth + 1,
        "A1 no horizontal overflow",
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
        ctx,
        download.error === undefined &&
          download.top >= 0 &&
          download.bottom <= download.innerHeight &&
          download.left >= 0 &&
          download.right <= download.innerWidth &&
          download.scrollY === 0,
        "A2 Download inside the viewport with no page scroll",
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
      assert(ctx, scrollable && revealsLast, "A3 rail scrolls to its last child", JSON.stringify(rail));
      await evaluate(cdp, `(() => { const r = document.querySelector(".controls"); if (r) r.scrollTop = 0; return "ok"; })()`);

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
      assert(ctx, tiles.error === undefined && tiles.mode === "grid", "grid mode is the default", JSON.stringify(tiles));
      assert(
        ctx,
        tiles.items === 6 && tiles.images === 6 && tiles.inputs === 6,
        "selector contract holds (one img + input per panel)",
        JSON.stringify(tiles),
      );
      assert(ctx, tiles.maxRowDelta <= 2 && tiles.rows >= 1, "A4 equal tile heights per row", JSON.stringify(tiles));
      assert(
        ctx,
        tiles.captionMinHeight !== null && parseFloat(tiles.captionMinHeight) > 0,
        "A5 fixed caption space",
        JSON.stringify(tiles),
      );
      assert(
        ctx,
        tiles.selectedCount === 1 && tiles.outline !== "none",
        "A6 one selected tile with a visible outline",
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
        ctx,
        sections.count === 4 && sections.open.length === 1 && /Set/.test(sections.open[0] ?? ""),
        "only Set is open on fresh localStorage",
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
          await new Promise((r) => setTimeout(r, 180));
          const row = document.querySelector(".panel-row");
          return {
            display: row ? getComputedStyle(row).display : null,
            rows: document.querySelectorAll(".panel-row").length,
          };
        })()`,
      );
      assert(
        ctx,
        panelRow.display === "grid" && panelRow.rows === 6,
        "panel rows use the grid layout",
        JSON.stringify(panelRow),
      );

      const dead = await evaluate(
        cdp,
        `(() => {
          const ranges = [...document.querySelectorAll('input[type="range"]')];
          const unstyled = ranges.filter((r) => getComputedStyle(r).appearance !== "none").length;
          const pickers = [...document.querySelectorAll('section[aria-label="Icon picker"]')].filter((s) => {
            const r = s.getBoundingClientRect();
            return r.width > 0 && r.height > 0;
          }).length;
          return { ranges: ranges.length, unstyled, pickers };
        })()`,
      );
      assert(
        ctx,
        dead.error === undefined && dead.ranges > 0 && dead.unstyled === 0 && dead.pickers === 0,
        "A11 no dead controls (styled ranges, no stray picker)",
        JSON.stringify(dead),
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
      const panelsFile = `out/ui-layout-${view.name}-${theme.name}-panels.png`;
      writeFileSync(panelsFile, Buffer.from(panelsShot.data, "base64"));
      console.log(`wrote ${panelsFile}`);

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

      const stale = await evaluate(
        cdp,
        `[...document.querySelectorAll(".tile")].filter((t) => /not analysed/i.test(t.textContent || "")).length`,
      );
      assert(ctx, stale === 0, "no tile says \"not analysed\"", `${stale} stale tiles`);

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
        ctx,
        Array.isArray(emptyBands) && emptyBands.length === 6 &&
          emptyBands.every((n) => typeof n === "number" && n < 4),
        "no tile has a contiguous empty region",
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
      assert(ctx, Array.isArray(overlaps) && overlaps.length === 0, "A7 no overlapping interactive controls", JSON.stringify(overlaps));

      const contrast = await evaluate(cdp, contrastSample);
      assert(
        ctx,
        contrast && Array.isArray(contrast.bad) && contrast.bad.length === 0,
        "A10 sampled text contrast >= 4.5:1 (3:1 for large text)",
        JSON.stringify(contrast),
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
      assert(ctx, arrows === "moved", "ArrowRight moves the selection", arrows);

      // Focusing a tile scrolls the stage; return to the top for review shots.
      await evaluate(cdp, `(() => {
        const body = document.querySelector(".studio-body");
        const stage = document.querySelector(".studio-stage");
        if (body) body.scrollTop = 0;
        if (stage) stage.scrollTop = 0;
        return "ok";
      })()`);

      let shot = await cdp.send("Page.captureScreenshot", { format: "png" });
      let file = `out/ui-layout-${view.name}-${theme.name}-grid.png`;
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
        ctx,
        strip.error === undefined && strip.mode === "strip" && strip.items === 6 &&
          strip.images === 6 && strip.inputs === 6 && strip.selected === 1 &&
          strip.widths.every((w) => w >= 90 && w <= 100) && strip.overflow <= 1,
        "strip mode keeps every panel and input mounted",
        JSON.stringify(strip),
      );
      shot = await cdp.send("Page.captureScreenshot", { format: "png" });
      file = `out/ui-layout-${view.name}-${theme.name}-strip.png`;
      writeFileSync(file, Buffer.from(shot.data, "base64"));
      console.log(`wrote ${file}`);

      await evaluate(cdp, `(async () => {
        const toggle = [...document.querySelectorAll("button")].find((b) => /^(Strip view|Grid view)$/.test((b.textContent || "").trim()));
        if (toggle) toggle.click();
        await new Promise((r) => setTimeout(r, 200));
        return "ok";
      })()`);

      // A8 runs last: real Tab events can scroll to the footer, which would
      // invalidate A2 if it ran earlier.
      const tagged = await evaluate(cdp, tagFocusables);
      const visited = [];
      const rings = [];
      for (let i = 0; i <= tagged.count + 2; i++) {
        await cdp.send("Input.dispatchKeyEvent", {
          type: "keyDown",
          key: "Tab",
          code: "Tab",
          windowsVirtualKeyCode: 9,
          nativeVirtualKeyCode: 9,
        });
        await cdp.send("Input.dispatchKeyEvent", {
          type: "keyUp",
          key: "Tab",
          code: "Tab",
          windowsVirtualKeyCode: 9,
          nativeVirtualKeyCode: 9,
        });
        const active = await evaluate(cdp, activeFocus);
        if (visited.length > 0 && active.id === "0") break; // wrapped around
        visited.push(active.id === null ? -1 : Number(active.id));
        if (!active.outline) rings.push(active.id);
        if (visited.length === tagged.count) break; // every control visited once
      }
      const inOrder = visited.length === tagged.count &&
        visited.every((id, index) => id === index) &&
        new Set(visited).size === visited.length;
      assert(
        ctx,
        inOrder && rings.length === 0,
        "A8 Tab visits every control once in DOM order with a focus ring",
        JSON.stringify({ expected: tagged.count, visited, missingRings: rings, tags: tagged.tags }),
      );

      // P8: the media panel opens, a no-file change event is a no-op, and the two
      // media templates are selectable from the existing Template dropdown.
      const media = await evaluate(
        cdp,
        `(async () => {
          const railDisclosure = document.querySelector("details.rail-disclosure");
          if (railDisclosure && !railDisclosure.open) {
            railDisclosure.querySelector("summary")?.click();
            await new Promise((r) => setTimeout(r, 300));
          }
          const summary = [...document.querySelectorAll("details.section summary")].find(
            (s) => /Style/.test(s.textContent || ""),
          );
          if (!summary) return { error: "no Style section" };
          summary.click();
          await new Promise((r) => setTimeout(r, 700));
          const panel = document.querySelector('section[aria-label="Media layers"]');
          if (!panel) return { error: "no media panel" };
          const inputs = [...panel.querySelectorAll('input[type="file"]')];
          const before = document.querySelector(".stage-preview")?.getAttribute("src") ?? null;
          const assetsBefore = panel.querySelectorAll(".media-asset").length;
          // No file chosen: the handler must change nothing at all.
          for (const input of inputs) input.dispatchEvent(new Event("change", { bubbles: true }));
          await new Promise((r) => setTimeout(r, 350));
          const after = document.querySelector(".stage-preview")?.getAttribute("src") ?? null;
          return {
            inputs: inputs.length,
            labels: inputs.map((i) => i.getAttribute("aria-label") || ""),
            assetsBefore,
            assetsAfter: panel.querySelectorAll(".media-asset").length,
            previewUnchanged: Boolean(before) && before === after,
            emptyCopy: /No images yet/i.test(panel.textContent || ""),
          };
        })()`,
      );
      assert(
        ctx,
        media.error === undefined &&
          media.inputs === 2 &&
          media.labels.every((label) => label.length > 0) &&
          media.assetsBefore === 0 &&
          media.assetsAfter === 0 &&
          media.previewUnchanged &&
          media.emptyCopy,
        "media panel opens; no file chosen changes nothing",
        JSON.stringify(media),
      );

      const templatePick = await evaluate(
        cdp,
        `(async () => {
          const selects = [...document.querySelectorAll(".controls select")];
          const store = selects[0];
          const template = selects[1];
          if (!template) return { error: "no template select" };
          const options = [...template.options].map((o) => o.value);
          const setValue = (value) => {
            const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value").set;
            setter.call(template, value);
            template.dispatchEvent(new Event("change", { bubbles: true }));
          };
          const before = document.querySelector(".stage-preview")?.getAttribute("src") ?? null;
          setValue("photo-01");
          const start = performance.now();
          let after = before;
          while (performance.now() - start < 10000) {
            await new Promise((r) => setTimeout(r, 100));
            after = document.querySelector(".stage-preview")?.getAttribute("src") ?? before;
            if (template.value === "photo-01" && after !== before) break;
          }
          const photoOk = template.value === "photo-01" && after !== before;
          setValue("cutout-01");
          await new Promise((r) => setTimeout(r, 900));
          const cutoutOk = template.value === "cutout-01";
          const panel = document.querySelector('section[aria-label="Media layers"]');
          const rail = document.querySelector(".controls");
          if (rail && panel) rail.scrollTop = Math.max(0, panel.offsetTop - 24);
          if (panel) {
            panel.scrollIntoView({ block: "start", inline: "nearest" });
            await new Promise((r) => setTimeout(r, 300));
          }
          const list = document.querySelector(".tiles");
          return {
            options,
            templateIndex: selects.indexOf(template),
            storeValue: store ? store.value : null,
            tiles: list ? list.querySelectorAll(".tile").length : 0,
            tileImages: list ? list.querySelectorAll("img").length : 0,
            tileInputs: list ? list.querySelectorAll("input").length : 0,
            tileLinks: list ? list.querySelectorAll(".tile .link").length : 0,
            tileBadges: list ? list.querySelectorAll(".tile .badge").length : 0,
            hasPhoto: options.includes("photo-01"),
            hasCutout: options.includes("cutout-01"),
            photoOk,
            cutoutOk,
            order: options.indexOf("photo-01") > 11 && options.indexOf("cutout-01") > 11,
          };
        })()`,
      );
      assert(
        ctx,
        templatePick.error === undefined &&
          templatePick.options.length === 22 &&
          templatePick.templateIndex === 1 &&
          (templatePick.storeValue === "apple" || templatePick.storeValue === "play") &&
          templatePick.tiles === 6 &&
          templatePick.tileImages === 6 &&
          templatePick.tileInputs === 6 &&
          templatePick.tileLinks === 3 &&
          templatePick.tileBadges === 6 &&
          templatePick.hasPhoto &&
          templatePick.hasCutout &&
          templatePick.photoOk &&
          templatePick.cutoutOk &&
          templatePick.order,
        "template dropdown has 22 options; selector contract holds",
        JSON.stringify(templatePick),
      );

      // P9: type treatment, sticker and badge controls render, expose accessible
      // names, and are keyboard reachable (focusable, tabIndex >= 0). Adding a
      // sticker reveals its list controls; both are removed again afterwards.
      const decoration = await evaluate(
        cdp,
        `(async () => {
          const wait = (ms) => new Promise((r) => setTimeout(r, ms));
          const panel = document.querySelector('section[aria-label="Media layers"]');
          if (!panel) return { error: "no media panel" };
          const field = (name) =>
            [...panel.querySelectorAll("fieldset")].find((f) =>
              new RegExp(name, "i").test(f.querySelector("legend")?.textContent || ""),
            );
          const fx = field("Type treatment");
          const stickers = field("Stickers");
          const badge = field("Proof badge");
          if (!fx || !stickers || !badge) return { error: "missing P9 fieldset" };

          const named = (el) =>
            Boolean(el.getAttribute("aria-label") || el.labels?.length || (el.textContent || "").trim());
          const controls = (root) => [...root.querySelectorAll("input, select, button")];

          const fxControls = controls(fx);
          const picker = [...stickers.querySelectorAll(".sticker-choice")];
          const badgeControls = controls(badge);
          const allNamed =
            [...fxControls, ...picker, ...badgeControls].every(named) &&
            fxControls.length > 0 &&
            badgeControls.length > 0;

          // Reveal the full control set: highlight, one sticker, badge. Waits
          // between clicks let React commit, so each control sees the previous.
          const highlight = fx.querySelector('input[aria-label^="Highlight headline"]');
          if (highlight && !highlight.checked) highlight.click();
          await wait(180);
          const add = stickers.querySelector('.sticker-choice');
          add?.click();
          await wait(180);
          const badgeOn = badge.querySelector('input[aria-label^="Show proof badge"]');
          if (badgeOn && !badgeOn.checked) badgeOn.click();
          await wait(350);

          const reveal = {
            highlightColour: Boolean(fx.querySelector('input[aria-label^="Highlight colour"]')),
            roundness: Boolean(fx.querySelector('input[aria-label^="Highlight roundness"]')),
            stickerList: stickers.querySelectorAll('fieldset[aria-label^="Sticker 1"]').length,
            stickerControls: stickers.querySelectorAll('fieldset[aria-label^="Sticker 1"] input').length,
            badgeValue: Boolean(badge.querySelector('input[aria-label^="Badge value"]')),
            badgeLabel: Boolean(badge.querySelector('input[aria-label^="Badge label"]')),
            badgePosition: Boolean(badge.querySelector('select[aria-label^="Badge position"]')),
          };

          const revealControls = [...stickerListControls(stickers), ...controls(fx), ...controls(badge)];
          function stickerListControls(root) {
            return [...root.querySelectorAll('fieldset[aria-label^="Sticker 1"] input, fieldset[aria-label^="Sticker 1"] button')];
          }
          const focusable = revealControls.every((el) => {
            if (el.disabled || el.tabIndex < 0) return false;
            el.focus();
            return document.activeElement === el;
          });
          const tabbable = revealControls.every((el) => el.tabIndex >= 0);

          // Restore: remove the sticker, clear the treatment, hide the badge.
          const remove = stickers.querySelector('button[aria-label^="Remove sticker 1"]');
          if (remove) remove.click();
          await wait(180);
          const clear = fx.querySelector('button[aria-label^="Clear type treatment"]');
          if (clear) clear.click();
          await wait(180);
          if (badgeOn && badgeOn.checked) badgeOn.click();
          await wait(350);

          return {
            fxControls: fxControls.length,
            picker: picker.length,
            badgeControls: badgeControls.length,
            allNamed,
            ...reveal,
            focusable,
            tabbable,
            removed: stickers.querySelectorAll('fieldset[aria-label^="Sticker 1"]').length === 0,
          };
        })()`,
      );
      assert(
        ctx,
        decoration.error === undefined &&
          decoration.allNamed &&
          decoration.picker === 24 &&
          decoration.fxControls >= 6 &&
          decoration.badgeControls >= 1 &&
          decoration.highlightColour &&
          decoration.roundness &&
          decoration.stickerList === 1 &&
          decoration.stickerControls >= 6 &&
          decoration.badgeValue &&
          decoration.badgeLabel &&
          decoration.badgePosition &&
          decoration.focusable &&
          decoration.tabbable &&
          decoration.removed,
        "P9 decoration controls render, are named, focusable and tabbable",
        JSON.stringify(decoration),
      );

      const mediaShot = await cdp.send("Page.captureScreenshot", { format: "png" });
      const mediaFile = `out/ui-media-${view.name}-${theme.name}.png`;
      writeFileSync(mediaFile, Buffer.from(mediaShot.data, "base64"));
      console.log(`wrote ${mediaFile}`);

      // A12: the typography and colour panels must change the pixels of an app
      // panel immediately. This guards against the classic "emit the previous
      // state" bug, where the control moves but the preview lags one change.
      const reactive = await evaluate(
        cdp,
        `(async () => {
          const wait = (ms) => new Promise((r) => setTimeout(r, ms));
          const src = () => document.querySelector(".stage-preview")?.getAttribute("src") || "";
          const untilSrcChanges = async (previous, timeout = 12000) => {
            const start = performance.now();
            while (performance.now() - start < timeout) {
              await wait(120);
              const now = src();
              if (now && now !== previous) return now;
            }
            return src();
          };
          const tiles = [...document.querySelectorAll(".tile")];
          const slotOneSrc = src();
          tiles[1]?.click();
          await untilSrcChanges(slotOneSrc);
          await wait(400);
          const type = document.querySelector('section[aria-label="Typography"]');
          const colour = document.querySelector('section[aria-label="Colour"]');
          if (!type || !colour) return { error: "no type/colour panel" };
          const pairing = type.querySelector("select");
          const before = src();
          const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value").set;
          setter.call(pairing, "anton-anton");
          pairing.dispatchEvent(new Event("change", { bubbles: true }));
          const afterPairing = await untilSrcChanges(before);

          colour.querySelector('input[value="manual"]')?.click();
          await wait(700);
          const hex = colour.querySelector('input[aria-label="Headline colour hex"]');
          const textSetter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
          textSetter.call(hex, "#ff3b30");
          hex.dispatchEvent(new Event("input", { bubbles: true }));
          const afterHeadline = await untilSrcChanges(afterPairing);
          return {
            before,
            pairingValue: pairing.value,
            hexValue: hex.value,
            pairingChanged: before !== afterPairing,
            headlineChanged: afterPairing !== afterHeadline,
          };
        })()`,
      );
      assert(
        ctx,
        reactive.error === undefined &&
          reactive.pairingValue === "anton-anton" &&
          reactive.hexValue === "#ff3b30" &&
          reactive.pairingChanged &&
          reactive.headlineChanged,
        "A12 type and colour controls change an app panel preview",
        JSON.stringify(reactive),
      );

      await evaluate(cdp, `(() => {
        const style = [...document.querySelectorAll("details.section")].find(
          (d) => /Style/.test((d.querySelector("summary")?.textContent || "")),
        );
        if (style) style.open = false;
        const rail = document.querySelector(".controls");
        if (rail) rail.scrollTop = 0;
        return "ok";
      })()`);

      await evaluate(cdp, `(() => {
        window.scrollTo(0, 0);
        const body = document.querySelector(".studio-body");
        const rail = document.querySelector(".controls");
        const stage = document.querySelector(".studio-stage");
        if (body) body.scrollTop = 0;
        if (rail) rail.scrollTop = 0;
        if (stage) stage.scrollTop = 0;
        return "ok";
      })()`);
    }
  }

  cdp.close();
} finally {
  chrome.kill();
}

console.log("\nAssertion summary");
for (const theme of THEMES) {
  for (const view of VIEWS) {
    const ctx = `${theme.name} ${view.name}`;
    const rows = results.filter((r) => r.context === ctx);
    const passed = rows.filter((r) => r.ok).length;
    console.log(`  ${ctx.padEnd(14)} ${passed}/${rows.length} passed`);
  }
}

console.log(`\n${failures === 0 ? "ALL LAYOUT CHECKS PASSED" : `${failures} LAYOUT CHECK(S) FAILED`}`);
process.exitCode = failures === 0 ? 0 : 1;
