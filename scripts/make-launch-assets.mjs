/**
 * Fetches CC-licensed stock photos for the launch band's floating cards and
 * writes 480x300 WebPs to public/launch/.
 *
 *   node scripts/make-launch-assets.mjs
 *
 * Source: Wikimedia Commons API (the earlier Openverse source now sits
 * behind a Cloudflare bot-challenge 403 for this network). Only CC0 /
 * Public Domain / CC BY / CC BY-SA landscape photographs are used.
 * Provenance (title, creator, license, source page) is written incrementally
 * to credits.json next to the images so attribution stays with the assets.
 * Re-running skips subjects that already have both file and credit entry.
 */
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const OUT = join("public", "launch");
mkdirSync(OUT, { recursive: true });

// [slug, primary query, fallback query] — subjects chosen from the
// owner-supplied reference screenshot's floating-card photos.
const SUBJECTS = [
  ["party-dance", "people dancing party night", "dance party people"],
  ["cocktails", "cocktails cheers bar drinks", "cocktail glasses toast"],
  ["concert", "concert crowd stage lights", "music concert crowd"],
  ["dinner-table", "friends dinner table sharing food", "pizza sharing dinner friends"],
  ["cake-sparkler", "birthday cake sparklers celebration", "sparkler celebration night"],
  ["rooftop-sunset", "rooftop sunset city skyline", "sunset rooftop people"],
  ["toast-friends", "friends toasting drinks laughing", "friends cheers drinks party"],
  ["chef-plating", "chef plating gourmet dish kitchen", "chef cooking plating food"],
  ["venue-lights", "fireworks festival", "christmas lights night"],
  ["restaurant", "restaurant interior people dining", "restaurant dinner warm light"],
  ["dj", "dj turntables party", "disc jockey turntables"],
  ["wedding-bokeh", "sparklers people", "holding sparkler"],
  ["neon-party", "party neon lights dancing crowd", "nightclub party lights people"],
  ["dessert", "dessert plate chocolate berries", "cake dessert plate"],
  ["live-band", "guitarist performing", "concert crowd"],
  ["food-spread", "dinner buffet", "catering food table"],
  // Extra uniques so the traced 26-slot scatter needs no repeated photo.
  ["wine-glasses", "wine glasses toast dinner table", "wine glasses cheers"],
  ["balloons-party", "hot air balloon festival", "party balloons decor"],
  ["festival-crowd", "festival", "carnival crowd"],
  ["singer-stage", "singer performing stage microphone", "performer singing stage lights"],
  ["picnic-spread", "picnic people park", "picnic outdoors food"],
  ["bar-night", "tavern", "pub"],
  ["rooftop-party", "rooftop bar", "rooftop party"],
  ["market-food", "street market", "market stalls"],
  ["wedding-dance", "couple dancing", "ballroom dance couple"],
  ["coffee-friends", "friends coffee shop laughing table", "friends cafe table talking"],
];

const W = 480;
const H = 300;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const UA = "shotneo-launch-assets/1.0 (local build script; contact: repo owner)";

function loadCredits() {
  try {
    return new Map(JSON.parse(readFileSync(join(OUT, "credits.json"), "utf8")).map((c) => [c.file, c]));
  } catch {
    return new Map();
  }
}
const credits = loadCredits();
function saveCredits() {
  writeFileSync(join(OUT, "credits.json"), JSON.stringify([...credits.values()], null, 2) + "\n");
}

// Commons LicenseShortName values we accept: CC0 / Public domain / CC BY /
// CC BY-SA (any version). NC and ND variants are excluded.
function allowedLicense(name) {
  if (!name || /-NC|-ND/.test(name)) return false;
  return /^(CC0|Public domain|CC BY-SA|CC BY)( |$)/.test(name.trim());
}

function stripHtml(s) {
  return (s ?? "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim() || null;
}

async function fetchJson(url) {
  // Commons rate-limits bursts (HTTP 429); back off progressively.
  for (let attempt = 0; attempt < 5; attempt++) {
    const res = await fetch(url, { headers: { "User-Agent": UA } });
    if (res.status === 429 || res.status === 403) {
      const wait = 15000 * (attempt + 1);
      console.log(`  throttled (${res.status}), backing off ${wait / 1000}s`);
      await sleep(wait);
      continue;
    }
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
    return res.json();
  }
  throw new Error(`rate limited: ${url}`);
}

async function fetchBytes(url) {
  const res = await fetch(url, { headers: { "User-Agent": UA }, redirect: "follow" });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return Buffer.from(await res.arrayBuffer());
}

async function toWebp(buf) {
  const img = await loadImage(buf);
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext("2d");
  // Cover-crop the centre to the 480x300 landscape frame.
  const scale = Math.max(W / img.width, H / img.height);
  const dw = img.width * scale;
  const dh = img.height * scale;
  ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
  return canvas.toBuffer("image/webp");
}

async function tryQuery(query) {
  const params = new URLSearchParams({
    action: "query",
    format: "json",
    generator: "search",
    // NOTE: no filetype: token — it zeroes several Commons searches.
    gsrsearch: query,
    gsrnamespace: "6",
    gsrlimit: "40",
    prop: "imageinfo",
    iiprop: "url|size|mime|extmetadata",
    iiurlwidth: "800",
  });
  let data;
  try {
    data = await fetchJson("https://commons.wikimedia.org/w/api.php?" + params);
  } catch (err) {
    console.log(`  query failed (${err.message}), continuing`);
    return null;
  }
  const pages = Object.values(data?.query?.pages ?? {});
  const candidates = pages
    .map((p) => ({ page: p, info: p.imageinfo?.[0] }))
    // Skip non-photographic uploads (paintings/illustrations) that search
    // surfaces for food/festival terms — reference cards are photographs.
    .filter(({ page }) => !/painting|illustration|drawing|engraving|tapestry|fresco|banqueting|century|poster|\bsign\b|StateLibQld|\b(18\d\d|19[0-2]\d)\b/i.test(page.title ?? ""))
    // Some paintings have innocuous titles (e.g. Dutch "bruiloft dans");
    // their Commons descriptions say so.
    .filter(({ info }) => !/painting|oil on canvas|illustration/i.test(info.extmetadata?.ImageDescription?.value ?? ""))
    .filter(({ info }) =>
      info &&
      info.thumburl &&
      (info.mime === "image/jpeg" || info.mime === "image/png") &&
      info.width >= 480 &&
      info.height > 0 &&
      info.width > info.height &&
      allowedLicense(info.extmetadata?.LicenseShortName?.value),
    );
  for (const { page, info } of candidates) {
    try {
      const webp = await toWebp(await fetchBytes(info.thumburl));
      return {
        webp,
        cand: {
          title: (page.title ?? "").replace(/^File:/, ""),
          creator: stripHtml(info.extmetadata?.Artist?.value) ?? "unknown",
          license: info.extmetadata.LicenseShortName.value,
          license_url: info.extmetadata?.LicenseUrl?.value ?? null,
          source: info.descriptionurl,
        },
      };
    } catch (err) {
      console.log(`  candidate failed (${err.message}), trying next`);
    }
  }
  return null;
}

for (const [slug, primary, fallback] of SUBJECTS) {
  const file = `${slug}.webp`;
  if (existsSync(join(OUT, file)) && credits.has(file)) {
    console.log(`${file} exists, skipping`);
    continue;
  }
  let hit = await tryQuery(primary);
  if (!hit) {
    console.log(`${slug}: primary query empty, trying fallback`);
    await sleep(3000);
    hit = await tryQuery(fallback);
  }
  if (!hit) {
    console.error(`FAIL ${slug}: no usable result`);
    continue;
  }
  writeFileSync(join(OUT, file), hit.webp);
  credits.set(file, {
    file,
    title: hit.cand.title,
    creator: hit.cand.creator,
    license: hit.cand.license,
    license_url: hit.cand.license_url,
    source: hit.cand.source,
  });
  saveCredits();
  console.log(`${file} ${(hit.webp.length / 1024).toFixed(0)} KB <- ${hit.cand.title} (${hit.cand.license})`);
  await sleep(6000);
}

console.log(`credits.json: ${credits.size}/${SUBJECTS.length} assets`);
