/**
 * Sample screens, drawn in-browser.
 *
 * Their only job is to let someone see the product working before they trust it
 * with their own screenshots. Deliberately generic: no branding, no real app.
 */

const W = 952;
const H = 2064;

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
  ctx.lineTo(x, y + radius);
  ctx.arcTo(x, y, x + radius, y, radius);
  ctx.closePath();
}

function base(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = "#101016";
  ctx.fillRect(0, 0, W, H);
}

function header(ctx: CanvasRenderingContext2D, title: string, sub: string): void {
  ctx.fillStyle = "#f3f3f0";
  ctx.font = "700 74px Inter, Segoe UI, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(title, 64, 196);
  ctx.fillStyle = "#8b8b96";
  ctx.font = "400 38px Inter, Segoe UI, sans-serif";
  ctx.fillText(sub, 64, 252);
}

function tabBar(ctx: CanvasRenderingContext2D, active: number): void {
  ctx.fillStyle = "#0b0b10";
  ctx.fillRect(0, H - 150, W, 150);
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i === active ? "#7c6cf0" : "#3a3a46";
    ctx.beginPath();
    ctx.arc(150 + i * 217, H - 84, 15, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function sampleToday(): HTMLCanvasElement {
  const { canvas, ctx } = surface();
  base(ctx);
  header(ctx, "Today", "3 of 5 habits done");

  ctx.fillStyle = "#1a1a22";
  roundRect(ctx, 48, 320, W - 96, 460, 40);
  ctx.fill();

  ctx.strokeStyle = "#26262f";
  ctx.lineWidth = 26;
  ctx.beginPath();
  ctx.arc(W / 2, 510, 128, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = "#7c6cf0";
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(W / 2, 510, 128, -Math.PI / 2, -Math.PI / 2 + Math.PI * 1.24);
  ctx.stroke();

  ctx.fillStyle = "#f3f3f0";
  ctx.font = "800 82px Inter, Segoe UI, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("62%", W / 2, 536);
  ctx.fillStyle = "#8b8b96";
  ctx.font = "400 34px Inter, Segoe UI, sans-serif";
  ctx.fillText("this week", W / 2, 580);
  ctx.textAlign = "left";

  const rows: Array<[string, string, boolean]> = [
    ["Morning run", "5 day streak", true],
    ["Read 20 pages", "12 day streak", true],
    ["Meditate", "3 day streak", false],
    ["No sugar", "1 day streak", false],
  ];

  let y = 850;
  for (const [title, sub, done] of rows) {
    ctx.fillStyle = "#17171d";
    roundRect(ctx, 48, y, W - 96, 168, 32);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(120, y + 84, 32, 0, Math.PI * 2);
    ctx.fillStyle = done ? "#7c6cf0" : "#2a2a34";
    ctx.fill();

    ctx.fillStyle = "#f3f3f0";
    ctx.font = "600 40px Inter, Segoe UI, sans-serif";
    ctx.fillText(title, 184, y + 72);
    ctx.fillStyle = "#8b8b96";
    ctx.font = "400 32px Inter, Segoe UI, sans-serif";
    ctx.fillText(sub, 184, y + 122);
    y += 196;
  }

  tabBar(ctx, 0);
  return canvas;
}

export function sampleInsights(): HTMLCanvasElement {
  const { canvas, ctx } = surface();
  base(ctx);
  header(ctx, "Insights", "Last 8 weeks");

  const bars = [0.42, 0.55, 0.38, 0.7, 0.62, 0.85, 0.74, 0.95];
  const baseY = 1180;
  const maxH = 520;
  const barW = 74;

  bars.forEach((value, i) => {
    const h = value * maxH;
    const x = 88 + i * 100;
    ctx.fillStyle = i === bars.length - 1 ? "#7c6cf0" : "#2b2b36";
    roundRect(ctx, x, baseY - h, barW, h, 22);
    ctx.fill();
  });

  ctx.fillStyle = "#3a3a46";
  ctx.fillRect(64, baseY + 18, W - 128, 2);

  ctx.fillStyle = "#f3f3f0";
  ctx.font = "800 96px Inter, Segoe UI, sans-serif";
  ctx.fillText("Completion", 64, 1420);
  ctx.fillStyle = "#8b8b96";
  ctx.font = "400 36px Inter, Segoe UI, sans-serif";
  ctx.fillText("over the last eight weeks", 64, 1472);

  const cards: Array<[string, string]> = [
    ["Best day", "Tuesday"],
    ["Longest streak", "12 days"],
  ];
  cards.forEach(([label, value], i) => {
    const x = 48 + i * ((W - 96) / 2 + 12);
    ctx.fillStyle = "#17171d";
    roundRect(ctx, x, 1560, (W - 120) / 2, 200, 30);
    ctx.fill();
    ctx.fillStyle = "#8b8b96";
    ctx.font = "400 30px Inter, Segoe UI, sans-serif";
    ctx.fillText(label, x + 32, 1622);
    ctx.fillStyle = "#f3f3f0";
    ctx.font = "700 44px Inter, Segoe UI, sans-serif";
    ctx.fillText(value, x + 32, 1692);
  });

  tabBar(ctx, 1);
  return canvas;
}

export function sampleProfile(): HTMLCanvasElement {
  const { canvas, ctx } = surface();
  base(ctx);
  header(ctx, "You", "Member since March");

  ctx.beginPath();
  ctx.arc(W / 2, 500, 96, 0, Math.PI * 2);
  ctx.fillStyle = "#7c6cf0";
  ctx.fill();

  ctx.fillStyle = "#101016";
  ctx.font = "800 84px Inter, Segoe UI, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("N", W / 2, 532);
  ctx.fillStyle = "#f3f3f0";
  ctx.font = "700 46px Inter, Segoe UI, sans-serif";
  ctx.fillText("Nina Patel", W / 2, 680);
  ctx.fillStyle = "#8b8b96";
  ctx.font = "400 34px Inter, Segoe UI, sans-serif";
  ctx.fillText("nina@example.com", W / 2, 730);
  ctx.textAlign = "left";

  const rows: Array<[string, string]> = [
    ["Notifications", "Daily at 8:00"],
    ["Appearance", "Dark"],
    ["Units", "Metric"],
    ["Export data", "CSV"],
  ];

  let y = 860;
  for (const [label, value] of rows) {
    ctx.fillStyle = "#17171d";
    roundRect(ctx, 48, y, W - 96, 140, 28);
    ctx.fill();
    ctx.fillStyle = "#f3f3f0";
    ctx.font = "500 38px Inter, Segoe UI, sans-serif";
    ctx.fillText(label, 88, y + 84);
    ctx.fillStyle = "#8b8b96";
    ctx.font = "400 34px Inter, Segoe UI, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(value, W - 88, y + 84);
    ctx.textAlign = "left";
    y += 168;
  }

  tabBar(ctx, 3);
  return canvas;
}

export function sampleScreens(): HTMLCanvasElement[] {
  return [sampleToday(), sampleInsights(), sampleProfile()];
}
