// Real-browser capture + measurement harness for the V3 three-arm experiment.
// Uses system Edge via playwright-core (no browser download).
// Usage: node capture.mjs --url http://localhost:7801 --out ../docs/benchmark/v3 --arm arm-a-normal

import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

function loadPlaywright() {
  const candidates = [
    process.env.AXIS_PLAYWRIGHT_DIR,
    "C:/Users/ASUS/.gemini/antigravity/brain/c16eb262-5ff8-4de3-ad6b-9b9ef4157981/scratch/eval-runner/node_modules/playwright-core",
    path.resolve(process.cwd(), "node_modules", "playwright-core"),
  ].filter(Boolean);
  for (const dir of candidates) {
    const entry = path.join(dir, "index.js");
    if (fs.existsSync(entry)) return require(entry);
  }
  try { return require("playwright-core"); } catch { return null; }
}

const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const pw = loadPlaywright();
if (!pw) { console.error("playwright-core not found"); process.exit(2); }

function arg(name, def) {
  const i = process.argv.indexOf("--" + name);
  return i > -1 ? process.argv[i + 1] : def;
}
const baseUrl = arg("url");
const outRoot = path.resolve(arg("out", "../docs/benchmark/v3"));
const arm = arg("arm", "arm");

const ROUTES = ["command", "projects", "tasks", "team"];
const VIEWPORTS = [
  { name: "desktop", width: 1440, height: 1000 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "mobile", width: 390, height: 844 },
];

const measureFn = () => {
  const parse = (c) => {
    const m = String(c).match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const p = m[1].split(",").map((x) => parseFloat(x));
    return { r: p[0], g: p[1], b: p[2], a: p[3] === undefined ? 1 : p[3] };
  };
  const lum = (r, g, b) => {
    const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const ratio = (a, b) => { const l1 = lum(a.r, a.g, a.b), l2 = lum(b.r, b.g, b.b); const hi = Math.max(l1, l2), lo = Math.min(l1, l2); return (hi + 0.05) / (lo + 0.05); };
  const bgOf = (el) => {
    let e = el;
    while (e) {
      const s = getComputedStyle(e);
      const c = parse(s.backgroundColor);
      if (c && c.a > 0.5) return c;
      // A gradient/image background on a transparent layer makes the effective
      // background unknowable here; report unknown instead of a false ratio.
      if (s.backgroundImage && s.backgroundImage !== "none") return null;
      e = e.parentElement;
    }
    return { r: 255, g: 255, b: 255, a: 1 };
  };
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none" && parseFloat(s.opacity) > 0.2;
  };
  const sel = "p,span,td,th,h1,h2,h3,h4,a,button,label,li,div";
  const nodes = Array.from(document.querySelectorAll(sel)).filter((el) => visible(el) && el.textContent.trim().length > 1 && el.children.length <= 2);
  let minRatio = 99, low = 0, checked = 0;
  for (const el of nodes.slice(0, 400)) {
    const fg = parse(getComputedStyle(el).color);
    if (!fg) continue;
    const bg = bgOf(el);
    if (!bg) continue; // gradient/unknown background
    const fs = parseFloat(getComputedStyle(el).fontSize);
    const r = ratio(fg, bg);
    checked++;
    if (r < minRatio) minRatio = r;
    const threshold = fs >= 24 || (fs >= 18.66) ? 3.0 : 4.5;
    if (r < threshold) low++;
  }
  const fonts = new Set();
  [document.body, document.querySelector("h1"), document.querySelector("p")].forEach((el) => {
    if (el) fonts.add(getComputedStyle(el).fontFamily.split(",")[0].trim());
  });
  const h1 = document.querySelector("h1");
  const p = document.querySelector("p");
  const h1size = h1 ? parseFloat(getComputedStyle(h1).fontSize) : 0;
  const psize = p ? parseFloat(getComputedStyle(p).fontSize) : 16;
  return {
    overflow: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth,
    fonts: Array.from(fonts),
    h1BodyRatio: psize ? +(h1size / psize).toFixed(2) : 0,
    svgCount: document.querySelectorAll("svg").length,
    interactive: document.querySelectorAll("button,a[href],input,select,[data-id]").length,
    lowContrast: low,
    minContrast: +minRatio.toFixed(2),
    contrastChecked: checked,
  };
};

const outDir = path.join(outRoot, arm);
fs.mkdirSync(outDir, { recursive: true });

const browser = await pw.chromium.launch({ executablePath: EDGE, headless: true, args: ["--no-sandbox"] });
const result = { arm, baseUrl, generatedAt: new Date().toISOString(), routes: {}, consoleErrors: [], requestFailures: [], functional: {} };

async function newPage(viewport) {
  const ctx = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.on("console", (m) => { if (m.type() === "error") result.consoleErrors.push(m.text().slice(0, 200)); });
  page.on("pageerror", (e) => result.consoleErrors.push("pageerror: " + String(e).slice(0, 200)));
  page.on("requestfailed", (r) => result.requestFailures.push(r.url().slice(0, 120)));
  return { ctx, page };
}

// Capture screenshots + metrics
for (const route of ROUTES) {
  result.routes[route] = {};
  for (const vp of VIEWPORTS) {
    const { ctx, page } = await newPage(vp);
    await page.goto(baseUrl + "/index.html#/" + route, { waitUntil: "networkidle" });
    await page.waitForTimeout(250);
    const m = await page.evaluate(measureFn);
    result.routes[route][vp.name] = m;
    const file = path.join(outDir, route + "-" + vp.name + ".png");
    await page.screenshot({ path: file, fullPage: true });
    await ctx.close();
  }
}

// Functional checks (tasks route, desktop)
try {
  const { ctx, page } = await newPage(VIEWPORTS[0]);
  await page.goto(baseUrl + "/index.html#/tasks", { waitUntil: "networkidle" });
  await page.waitForTimeout(200);
  const f = { create: false, search: false, statusChange: false, delete: false, persist: false };
  const title = "ZZTEST automated task";
  // create
  await page.click("#newTask");
  await page.fill('#taskForm [name="title"]', title);
  await page.click('#taskForm button[type="submit"]');
  await page.waitForTimeout(200);
  f.create = (await page.locator('text=' + title).count()) > 0;
  // search
  await page.fill("#taskSearch", "ZZTEST");
  await page.waitForTimeout(200);
  const rows = await page.locator("#view tbody tr, #view [data-id]").count();
  f.search = rows >= 1 && rows <= 3;
  // open + change status (view-agnostic: re-open the edited task and read its status)
  const editedId = await page.locator('[data-id]').first().getAttribute('data-id');
  await page.locator('[data-id]').first().click();
  await page.waitForTimeout(150);
  await page.selectOption('#taskForm [name="status"]', "done");
  await page.click('#taskForm button[type="submit"]');
  await page.waitForTimeout(200);
  await page.locator('[data-id="' + editedId + '"]').first().click();
  await page.waitForTimeout(150);
  f.statusChange = (await page.locator('#taskForm [name="status"]').inputValue()) === "done";
  await page.keyboard.press("Escape");
  // delete
  await page.fill("#taskSearch", "ZZTEST");
  await page.waitForTimeout(150);
  await page.locator('[data-id]').first().click();
  await page.waitForTimeout(150);
  await page.click("#deleteTask");
  await page.waitForTimeout(200);
  f.delete = (await page.locator('text=' + title).count()) === 0;
  // persistence: reload and check app still renders tasks
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForTimeout(200);
  f.persist = (await page.locator("#view").innerText()).length > 20;
  result.functional = f;
  await ctx.close();
} catch (e) {
  result.functional = { error: String(e).slice(0, 200) };
}

// Aggregate
const agg = { overflow: 0, lowContrast: 0, minContrast: 99, h1BodyRatio: 0, fonts: new Set(), svgMax: 0 };
Object.values(result.routes).forEach((rv) => Object.values(rv).forEach((m) => {
  agg.overflow = Math.max(agg.overflow, m.overflow);
  agg.lowContrast += m.lowContrast;
  agg.minContrast = Math.min(agg.minContrast, m.minContrast);
  agg.h1BodyRatio = Math.max(agg.h1BodyRatio, m.h1BodyRatio);
  m.fonts.forEach((x) => agg.fonts.add(x));
  agg.svgMax = Math.max(agg.svgMax, m.svgCount);
}));
result.summary = {
  maxOverflowPx: agg.overflow,
  totalLowContrastNodes: agg.lowContrast,
  lowestContrast: +agg.minContrast.toFixed(2),
  bestH1BodyRatio: +agg.h1BodyRatio.toFixed(2),
  fontFamilies: Array.from(agg.fonts),
  fontFamilyCount: agg.fonts.size,
  maxSvgPerView: agg.svgMax,
  consoleErrorCount: result.consoleErrors.length,
  requestFailureCount: result.requestFailures.length,
  functionalPasses: Object.values(result.functional).filter((v) => v === true).length,
};

fs.writeFileSync(path.join(outDir, "metrics.json"), JSON.stringify(result, null, 2));
console.log(JSON.stringify({ arm, summary: result.summary, functional: result.functional }, null, 2));
await browser.close();
