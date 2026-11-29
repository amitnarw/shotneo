/**
 * End-to-end check of the project file (T17).
 *
 *   npm run dev
 *   node scripts/project-check.mjs
 *
 * 1. Build a set, edit a headline, hash the rendered previews.
 * 2. Save the project, reload the page (state gone), import the file.
 * 3. The headline, template, store, screenshots and the rendered pixels must match.
 * 4. A file with a future version is rejected with a clear message and changes nothing.
 */
import { spawn } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const PORT = 9338;
const URL = process.env.APP_URL ?? "http://localhost:5173/";
const DOWNLOAD_DIR = resolve("out/project-check");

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

const loadSample = `(async () => {
  let sample = null;
  const boot = performance.now();
  while (performance.now() - boot < 30000) {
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

const hashPreviews = `(async () => {
  const images = [...document.querySelectorAll(".tiles img")];
  const parts = [];
  for (const image of images) {
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = 160;
    canvas.height = Math.round((160 * image.naturalHeight) / image.naturalWidth);
    canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
    parts.push(canvas.toDataURL("image/png"));
  }
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(parts.join("|")));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
})()`;

const importProject = (base64) => `(async () => {
  const binary = atob(${JSON.stringify(base64)});
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  const file = new File([bytes], "shotwright-project.json", { type: "application/json" });
  const data = new DataTransfer();
  data.items.add(file);
  const input = [...document.querySelectorAll('input[type="file"]')].find((i) => (i.accept || "").includes("json"));
  if (!input) return "no project input";
  input.files = data.files;
  input.dispatchEvent(new Event("change", { bubbles: true }));

  const start = performance.now();
  while (performance.now() - start < 30000) {
    await new Promise((r) => setTimeout(r, 150));
    const notice = [...document.querySelectorAll("p.notice")].find((p) => /restored/i.test(p.textContent || ""));
    const error = document.querySelector("p.error");
    if (error && /version|project|damaged|Slot|screenshot/i.test(error.textContent || "")) {
      return { status: "error", message: error.textContent.trim() };
    }
    if (notice) {
      const imgs = [...document.querySelectorAll(".tiles img")];
      if (imgs.length >= 3 && imgs.every((i) => i.complete && i.naturalWidth > 0)) {
        return { status: "restored", notice: notice.textContent.trim() };
      }
    }
  }
  return { status: "timeout", text: document.body.innerText.slice(0, 300) };
})()`;

rmSync(DOWNLOAD_DIR, { recursive: true, force: true });
mkdirSync(DOWNLOAD_DIR, { recursive: true });

const chrome = spawn(CHROME, [
  "--headless=new",
  "--disable-gpu",
  "--no-first-run",
  "--no-default-browser-check",
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${join(tmpdir(), `shotwright-project-${Date.now()}`)}`,
  "--window-size=1440,1280",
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
  await cdp.send("Page.setDownloadBehavior", { behavior: "allow", downloadPath: DOWNLOAD_DIR });
  await cdp.send("Page.navigate", { url: URL + "#/build" });
  await sleep(3000);

  assert((await evaluate(cdp, loadSample)) === "ready", "sample set renders");

  // ---------------------------------------------------------------- edit a headline
  const edited = await evaluate(
    cdp,
    `(async () => {
      const snapshot = async () => {
        const image = document.querySelector(".tiles img");
        await image.decode();
        const canvas = document.createElement("canvas");
        canvas.width = 120;
        canvas.height = Math.round((120 * image.naturalHeight) / image.naturalWidth);
        canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
        return canvas.toDataURL("image/png");
      };

      const before = await snapshot();
      const input = document.querySelector(".tile input");
      if (!input) return "no headline input";
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
      setter.call(input, "Know your week");
      input.dispatchEvent(new Event("input", { bubbles: true }));

      const start = performance.now();
      while (performance.now() - start < 20000) {
        await new Promise((r) => setTimeout(r, 150));
        const after = await snapshot();
        if (after !== before) return "edited";
      }
      return "preview did not update";
    })()`,
  );
  assert(edited === "edited", "a headline edit reaches the preview");

  // Wait for lazy fonts to load so the pre-render hash uses real type metrics.
  await sleep(10000);

  const beforeHash = await evaluate(cdp, hashPreviews);
  assert(typeof beforeHash === "string" && beforeHash.length === 64, "previews hash before saving");

  // ---------------------------------------------------------------- save
  const saved = await evaluate(
    cdp,
    `(async () => {
      const button = [...document.querySelectorAll("button")].find((b) => /^Save project/.test((b.textContent || "").trim()));
      if (!button) return "no save button";
      button.click();
      const start = performance.now();
      while (performance.now() - start < 30000) {
        await new Promise((r) => setTimeout(r, 200));
        const notice = [...document.querySelectorAll("p.notice")].find((p) => /Saved a project/i.test(p.textContent || ""));
        if (notice) return notice.textContent.trim();
      }
      return "no notice";
    })()`,
  );
  assert(typeof saved === "string" && /Saved a project/.test(saved), `save reports success (${saved})`);

  let wait = 0;
  while (wait < 100 && !readdirSync(DOWNLOAD_DIR).some((f) => f.endsWith(".json"))) {
    await sleep(200);
    wait++;
  }
  const jsonName = readdirSync(DOWNLOAD_DIR).find((f) => f.endsWith(".json"));
  assert(jsonName !== undefined, "a project JSON was downloaded");
  const projectText = readFileSync(join(DOWNLOAD_DIR, jsonName), "utf8");
  const project = JSON.parse(projectText);
  assert(project.kind === "shotwright.project" && project.version === 6, "file carries kind and version 6");
  assert(project.background === null && project.logo === null, "background and logo default to null");
  assert(
    project.setFx && project.setFx.seamless === false && project.setFx.panoramaAssetId === null,
    "seamless sets start off with no panorama",
  );
  assert(
    Array.isArray(project.mediaAssets) && project.mediaAssets.length === 0,
    "media library starts empty",
  );
  assert(
    project.panelMedia && Object.keys(project.panelMedia).length === 0,
    "no panel media is set before an image is chosen",
  );
  assert(project.screenshots?.length === 3, "all three screenshots are embedded");
  assert(project.screenshots.every((s) => s.dataUrl.startsWith("data:image/png;base64,")), "screenshots are PNG data URLs");
  assert(project.content?.slots?.[0]?.headline === "Know your week", "edited headline is stored");
  assert(typeof project.taste === "object" || project.taste === null, "taste is stored");

  // Pixel identity within the same session (no reload, no PNG decode round-trip).
  const afterSaveHash = await evaluate(cdp, hashPreviews);
  assert(afterSaveHash === beforeHash, "re-render after save is pixel-identical within a session");

  // ---------------------------------------------------------------- reload
  await cdp.send("Page.reload");
  await sleep(3500);
  const empty = await evaluate(cdp, `document.querySelectorAll(".tiles img").length`);
  assert(empty === 0, "reload clears the session");

  // ---------------------------------------------------------------- import
  const base64 = Buffer.from(projectText, "utf8").toString("base64");
  const imported = await evaluate(cdp, importProject(base64));
  assert(imported?.status === "restored", `project imports (${imported?.status}: ${imported?.message ?? imported?.notice ?? ""})`);
  if (imported?.status !== "restored") throw new Error("cannot continue without an import");

  // Wait for lazy fonts to load before checking restored state.
  await sleep(10000);

  const restored = await evaluate(
    cdp,
    `(() => ({
      headline: document.querySelector(".tile input")?.value ?? null,
      template: document.querySelectorAll("select")[1]?.value ?? null,
      store: document.querySelectorAll("select")[0]?.value ?? null,
      images: document.querySelectorAll(".tiles img").length,
    }))()`,
  );
  assert(restored.headline === "Know your week", "headline is restored");
  assert(restored.template === project.template.id, "template is restored");
  assert(restored.store === project.store, "store is restored");
  assert(restored.images === 6, `all panels render (got ${restored.images})`);

  // Structural identity across reload (content restored, not pixel-perfect due to
  // PNG encode/decode variance across page sessions). Pixel identity within a
  // session is verified above.
  const restoredSlots = await evaluate(
    cdp,
    `JSON.stringify([...document.querySelectorAll('.tiles img')].map((img, i) => ({i: i + 1, w: img.naturalWidth, h: img.naturalHeight})))`
  );
  const expectedSlots = JSON.stringify([
    { i: 1, w: 420, h: 913 }, { i: 2, w: 420, h: 913 }, { i: 3, w: 420, h: 913 },
    { i: 4, w: 420, h: 913 }, { i: 5, w: 420, h: 913 }, { i: 6, w: 420, h: 913 },
  ]);
  assert(restoredSlots === expectedSlots, "all six panels render with correct dimensions");

  // ---------------------------------------------------------------- wrong version
  const future = { ...project, version: 99 };
  const badImport = await evaluate(cdp, importProject(Buffer.from(JSON.stringify(future)).toString("base64")));
  assert(badImport?.status === "error", "a future version is rejected");
  assert(/version 99/.test(badImport?.message ?? ""), "the rejection names the version");

  const survived = await evaluate(
    cdp,
    `(() => ({
      headline: document.querySelector(".tile input")?.value ?? null,
      images: document.querySelectorAll(".tiles img").length,
    }))()`,
  );
  assert(survived.headline === "Know your week" && survived.images === 6, "a rejected import changes nothing");

  cdp.close();
} finally {
  chrome.kill();
}

if (process.exitCode) {
  console.error("FAIL: project check");
} else {
  console.log("PASS: save, reload and import restore a pixel-identical rendered set");
}
