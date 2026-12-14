/**
 * Sample screens, drawn in-browser.
 *
 * Their only job is to let someone see the product working before they trust it
 * with their own screenshots. Deliberately generic: a plain money app (home,
 * insights, account) with no real branding, drawn at the same resolution and
 * with the same care as a real app's marketing screenshots.
 */

const W = 952;
const H = 2064;

const INK = "#f5f7fa";
const MUTED = "#9aa3b2";
const SURFACE = "#151923";
const SURFACE_2 = "#1c2230";
const LINE = "#262e40";
const ACCENT = "#ffc700";
const POSITIVE = "#34d399";

function surface(): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D is unavailable in this browser.");
  return { canvas, ctx };
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.arcTo(x + w, y, x + w, y + radius, radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.arcTo(x + w, y + h, x + w - radius, y + h, radius);
  ctx.lineTo(x + radius, y + h);
  ctx.arcTo(x, y + h, x, y + h - radius, radius);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + radius, y, radius);
  ctx.closePath();
}

function base(ctx: CanvasRenderingContext2D): void {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, "#0d1017");
  grad.addColorStop(1, "#090b0f");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
}

function statusBar(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = INK;
  ctx.font = "600 34px Inter, Segoe UI, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("9:41", 64, 78);
  // Signal bars
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(W - 216 + i * 18, 66 - i * 6, 10, 14 + i * 6);
  }
  // Battery
  ctx.strokeStyle = MUTED;
  ctx.lineWidth = 3;
  roundRect(ctx, W - 128, 52, 52, 26, 8);
  ctx.stroke();
  ctx.fillStyle = INK;
  roundRect(ctx, W - 122, 58, 36, 14, 4);
  ctx.fill();
}

function header(ctx: CanvasRenderingContext2D, title: string, sub: string): void {
  ctx.textAlign = "left";
  ctx.fillStyle = INK;
  ctx.font = "700 72px Inter, Segoe UI, sans-serif";
  ctx.fillText(title, 64, 216);
  ctx.fillStyle = MUTED;
  ctx.font = "400 38px Inter, Segoe UI, sans-serif";
  ctx.fillText(sub, 64, 272);
}

function tabBar(ctx: CanvasRenderingContext2D, active: number): void {
  const top = H - 168;
  ctx.fillStyle = "#0c0e13";
  ctx.fillRect(0, top, W, 168);
  ctx.fillStyle = LINE;
  ctx.fillRect(0, top, W, 2);
  const labels = ["Home", "Insights", "Card", "You"];
  const cx = (i: number) => 150 + i * 217;
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (let i = 0; i < 4; i++) {
    const x = cx(i);
    const y = top + 52;
    ctx.strokeStyle = i === active ? ACCENT : "#5b6474";
    ctx.beginPath();
    if (i === 0) {
      // House
      ctx.moveTo(x - 26, y + 6);
      ctx.lineTo(x, y - 24);
      ctx.lineTo(x + 26, y + 6);
      ctx.moveTo(x - 18, y - 2);
      ctx.lineTo(x - 18, y + 28);
      ctx.lineTo(x + 18, y + 28);
      ctx.lineTo(x + 18, y - 2);
    } else if (i === 1) {
      // Bars
      ctx.moveTo(x - 24, y + 26);
      ctx.lineTo(x - 24, y + 2);
      ctx.moveTo(x - 8, y + 26);
      ctx.lineTo(x - 8, y - 16);
      ctx.moveTo(x + 8, y + 26);
      ctx.lineTo(x + 8, y - 6);
      ctx.moveTo(x + 24, y + 26);
      ctx.lineTo(x + 24, y - 24);
    } else if (i === 2) {
      // Card
      roundRect(ctx, x - 28, y - 18, 56, 40, 8);
      ctx.moveTo(x - 28, y - 4);
      ctx.lineTo(x + 28, y - 4);
    } else {
      // Person
      ctx.arc(x, y - 8, 12, 0, Math.PI * 2);
      ctx.moveTo(x - 22, y + 28);
      ctx.arc(x, y + 22, 22, Math.PI * 1.08, Math.PI * 1.92);
    }
    ctx.stroke();
    ctx.fillStyle = i === active ? ACCENT : "#5b6474";
    ctx.font = "600 27px Inter, Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(labels[i] ?? "", x, top + 126);
    ctx.textAlign = "left";
  }
}

/** Smooth polyline through points (quadratic midpoints), then stroke it. */
function smoothLine(
  ctx: CanvasRenderingContext2D,
  points: Array<[number, number]>,
): void {
  ctx.beginPath();
  ctx.moveTo(points[0]?.[0] ?? 0, points[0]?.[1] ?? 0);
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i] ?? [0, 0];
    const [nx, ny] = points[i + 1] ?? [x, y];
    ctx.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2);
  }
  const last = points[points.length - 1] ?? [0, 0];
  ctx.lineTo(last[0], last[1]);
}

export function sampleToday(): HTMLCanvasElement {
  const { canvas, ctx } = surface();
  base(ctx);
  statusBar(ctx);

  // Header: avatar, greeting, notifications
  ctx.fillStyle = ACCENT;
  ctx.beginPath();
  ctx.arc(108, 196, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#141005";
  ctx.font = "800 46px Inter, Segoe UI, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("A", 108, 214);
  ctx.textAlign = "left";
  ctx.fillStyle = MUTED;
  ctx.font = "400 34px Inter, Segoe UI, sans-serif";
  ctx.fillText("Good morning", 180, 188);
  ctx.fillStyle = INK;
  ctx.font = "700 44px Inter, Segoe UI, sans-serif";
  ctx.fillText("Alex Morgan", 180, 240);

  ctx.fillStyle = SURFACE;
  ctx.beginPath();
  ctx.arc(W - 112, 196, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(W - 112, 190, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(W - 126, 198, 28, 7);
  ctx.fillStyle = ACCENT;
  ctx.beginPath();
  ctx.arc(W - 84, 168, 9, 0, Math.PI * 2);
  ctx.fill();

  // Balance card with chart
  const cardX = 48;
  const cardY = 316;
  const cardW = W - 96;
  const cardH = 560;
  const grad = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + cardH);
  grad.addColorStop(0, "#1d2436");
  grad.addColorStop(1, "#12161f");
  ctx.fillStyle = grad;
  roundRect(ctx, cardX, cardY, cardW, cardH, 40);
  ctx.fill();
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = MUTED;
  ctx.font = "400 34px Inter, Segoe UI, sans-serif";
  ctx.fillText("Total balance", cardX + 44, cardY + 84);
  ctx.fillStyle = INK;
  ctx.font = "800 94px Inter, Segoe UI, sans-serif";
  ctx.fillText("$48,290.12", cardX + 44, cardY + 196);

  ctx.fillStyle = "rgba(52, 211, 153, 0.16)";
  roundRect(ctx, cardX + 44, cardY + 230, 360, 60, 30);
  ctx.fill();
  ctx.fillStyle = POSITIVE;
  ctx.font = "600 31px Inter, Segoe UI, sans-serif";
  ctx.beginPath();
  ctx.moveTo(cardX + 76, cardY + 252);
  ctx.lineTo(cardX + 94, cardY + 252);
  ctx.lineTo(cardX + 85, cardY + 236);
  ctx.closePath();
  ctx.fill();
  ctx.fillText("+$1,240 this month", cardX + 108, cardY + 272);

  const points: Array<[number, number]> = [
    [cardX + 44, cardY + 430],
    [cardX + 190, cardY + 392],
    [cardX + 330, cardY + 414],
    [cardX + 470, cardY + 356],
    [cardX + 610, cardY + 376],
    [cardX + cardW - 44, cardY + 322],
  ];
  const baseline = cardY + 470;
  const areaGrad = ctx.createLinearGradient(0, cardY + 300, 0, baseline);
  areaGrad.addColorStop(0, "rgba(255, 199, 0, 0.30)");
  areaGrad.addColorStop(1, "rgba(255, 199, 0, 0)");
  ctx.fillStyle = areaGrad;
  ctx.beginPath();
  const first = points[0] ?? [0, 0];
  ctx.moveTo(first[0], first[1]);
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i] ?? [0, 0];
    const [nx, ny] = points[i + 1] ?? [x, y];
    ctx.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2);
  }
  const lastPt = points[points.length - 1] ?? [0, 0];
  ctx.lineTo(lastPt[0], lastPt[1]);
  ctx.lineTo(lastPt[0], baseline);
  ctx.lineTo(first[0], baseline);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = ACCENT;
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  smoothLine(ctx, points);
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(lastPt[0], lastPt[1], 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = ACCENT;
  ctx.lineWidth = 5;
  ctx.stroke();

  // Quick actions
  const actions: Array<[string, string]> = [
    ["Send", "up"],
    ["Request", "down"],
    ["Add", "plus"],
    ["More", "dots"],
  ];
  actions.forEach(([label, glyph], i) => {
    const x = 150 + i * 217;
    const y = 1006;
    ctx.fillStyle = SURFACE;
    ctx.beginPath();
    ctx.arc(x, y, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.beginPath();
    if (glyph === "up") {
      ctx.moveTo(x, y + 22);
      ctx.lineTo(x, y - 22);
      ctx.moveTo(x - 16, y - 8);
      ctx.lineTo(x, y - 24);
      ctx.lineTo(x + 16, y - 8);
    } else if (glyph === "down") {
      ctx.moveTo(x, y - 22);
      ctx.lineTo(x, y + 22);
      ctx.moveTo(x - 16, y + 8);
      ctx.lineTo(x, y + 24);
      ctx.lineTo(x + 16, y + 8);
    } else if (glyph === "plus") {
      ctx.moveTo(x - 20, y);
      ctx.lineTo(x + 20, y);
      ctx.moveTo(x, y - 20);
      ctx.lineTo(x, y + 20);
    } else {
      ctx.moveTo(x - 22, y);
      ctx.lineTo(x - 21, y);
      ctx.moveTo(x, y);
      ctx.lineTo(x + 1, y);
      ctx.moveTo(x + 22, y);
      ctx.lineTo(x + 23, y);
    }
    ctx.stroke();
    ctx.fillStyle = MUTED;
    ctx.font = "500 30px Inter, Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(label, x, y + 96);
    ctx.textAlign = "left";
  });

  // Recent activity
  ctx.fillStyle = INK;
  ctx.font = "700 42px Inter, Segoe UI, sans-serif";
  ctx.fillText("Recent activity", 48, 1248);
  ctx.fillStyle = ACCENT;
  ctx.font = "600 32px Inter, Segoe UI, sans-serif";
  ctx.textAlign = "right";
  ctx.fillText("See all", W - 48, 1248);
  ctx.textAlign = "left";

  const rows: Array<[string, string, string, boolean]> = [
    ["Blue Bottle Coffee", "Today · Card ••4821", "-$6.50", false],
    ["Salary — Acme Inc", "Monday · Transfer", "+$4,200.00", true],
    ["Whole Foods", "Sunday · Card ••4821", "-$82.14", false],
  ];
  let y = 1296;
  for (const [title, sub, amount, incoming] of rows) {
    ctx.fillStyle = SURFACE;
    roundRect(ctx, 48, y, W - 96, 150, 32);
    ctx.fill();
    ctx.fillStyle = SURFACE_2;
    ctx.beginPath();
    ctx.arc(124, y + 75, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.font = "700 38px Inter, Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(title.charAt(0), 124, y + 88);
    ctx.textAlign = "left";
    ctx.font = "600 39px Inter, Segoe UI, sans-serif";
    ctx.fillText(title, 188, y + 70);
    ctx.fillStyle = MUTED;
    ctx.font = "400 31px Inter, Segoe UI, sans-serif";
    ctx.fillText(sub, 188, y + 116);
    ctx.fillStyle = incoming ? POSITIVE : INK;
    ctx.font = "600 39px Inter, Segoe UI, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(amount, W - 88, y + 88);
    ctx.textAlign = "left";
    y += 174;
  }

  tabBar(ctx, 0);
  return canvas;
}

export function sampleInsights(): HTMLCanvasElement {
  const { canvas, ctx } = surface();
  base(ctx);
  statusBar(ctx);
  header(ctx, "Insights", "Where the money went in June");

  // Headline card
  ctx.fillStyle = SURFACE;
  roundRect(ctx, 48, 336, W - 96, 300, 40);
  ctx.fill();
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = MUTED;
  ctx.font = "400 34px Inter, Segoe UI, sans-serif";
  ctx.fillText("Spent in June", 92, 418);
  ctx.fillStyle = INK;
  ctx.font = "800 92px Inter, Segoe UI, sans-serif";
  ctx.fillText("$2,184", 92, 528);
  ctx.fillStyle = POSITIVE;
  ctx.font = "600 32px Inter, Segoe UI, sans-serif";
  ctx.fillText("12% less than May", 92, 588);

  // Category bars
  const cats: Array<[string, string, number, string]> = [
    ["Groceries", "$612", 0.82, ACCENT],
    ["Bills & utilities", "$510", 0.68, "#5b6474"],
    ["Dining out", "$348", 0.46, "#5b6474"],
    ["Transport", "$290", 0.38, "#5b6474"],
  ];
  let y = 756;
  for (const [label, amount, frac, color] of cats) {
    ctx.fillStyle = INK;
    ctx.font = "600 38px Inter, Segoe UI, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(label, 48, y);
    ctx.fillStyle = MUTED;
    ctx.font = "500 36px Inter, Segoe UI, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(amount, W - 48, y);
    ctx.textAlign = "left";
    ctx.fillStyle = SURFACE_2;
    roundRect(ctx, 48, y + 26, W - 96, 22, 11);
    ctx.fill();
    ctx.fillStyle = color;
    roundRect(ctx, 48, y + 26, (W - 96) * frac, 22, 11);
    ctx.fill();
    y += 150;
  }

  // Stat cards
  const cards: Array<[string, string, string]> = [
    ["Saved this month", "$940", "+18%"],
    ["Top category", "Groceries", "$612"],
  ];
  cards.forEach(([label, value, delta], i) => {
    const x = 48 + i * ((W - 96) / 2 + 24);
    const wCard = (W - 144) / 2;
    ctx.fillStyle = SURFACE;
    roundRect(ctx, x, y + 36, wCard, 220, 32);
    ctx.fill();
    ctx.fillStyle = MUTED;
    ctx.font = "400 31px Inter, Segoe UI, sans-serif";
    ctx.fillText(label, x + 36, y + 108);
    ctx.fillStyle = INK;
    ctx.font = "700 52px Inter, Segoe UI, sans-serif";
    ctx.fillText(value, x + 36, y + 176);
    ctx.fillStyle = i === 0 ? POSITIVE : MUTED;
    ctx.font = "600 30px Inter, Segoe UI, sans-serif";
    ctx.fillText(delta, x + 36, y + 222);
  });

  tabBar(ctx, 1);
  return canvas;
}

export function sampleProfile(): HTMLCanvasElement {
  const { canvas, ctx } = surface();
  base(ctx);
  statusBar(ctx);
  header(ctx, "Account", "Alex Morgan · since March 2024");

  ctx.fillStyle = ACCENT;
  ctx.beginPath();
  ctx.arc(W / 2, 520, 100, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#141005";
  ctx.font = "800 88px Inter, Segoe UI, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("A", W / 2, 552);
  ctx.fillStyle = INK;
  ctx.font = "700 48px Inter, Segoe UI, sans-serif";
  ctx.fillText("Alex Morgan", W / 2, 700);
  ctx.fillStyle = MUTED;
  ctx.font = "400 34px Inter, Segoe UI, sans-serif";
  ctx.fillText("alex@example.com", W / 2, 750);
  ctx.textAlign = "left";

  const rows: Array<[string, string]> = [
    ["Notifications", "Daily at 8:00"],
    ["Appearance", "Dark"],
    ["Card", "•• 4821"],
    ["Export data", "CSV"],
  ];
  let y = 856;
  ctx.fillStyle = SURFACE;
  roundRect(ctx, 48, y, W - 96, rows.length * 128, 32);
  ctx.fill();
  rows.forEach(([label, value], i) => {
    const rowY = y + i * 128;
    ctx.fillStyle = INK;
    ctx.font = "500 38px Inter, Segoe UI, sans-serif";
    ctx.fillText(label, 88, rowY + 80);
    ctx.fillStyle = MUTED;
    ctx.font = "400 34px Inter, Segoe UI, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(value, W - 150, rowY + 80);
    ctx.fillText("›", W - 92, rowY + 82);
    ctx.textAlign = "left";
    if (i < rows.length - 1) {
      ctx.fillStyle = LINE;
      ctx.fillRect(88, rowY + 127, W - 176, 2);
    }
  });

  const btnY = y + rows.length * 128 + 56;
  ctx.fillStyle = ACCENT;
  roundRect(ctx, 48, btnY, W - 96, 104, 28);
  ctx.fill();
  ctx.fillStyle = "#141005";
  ctx.font = "700 40px Inter, Segoe UI, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Add a card", W / 2, btnY + 68);
  ctx.textAlign = "left";

  tabBar(ctx, 3);
  return canvas;
}

export function sampleScreens(): HTMLCanvasElement[] {
  return [sampleToday(), sampleInsights(), sampleProfile()];
}
