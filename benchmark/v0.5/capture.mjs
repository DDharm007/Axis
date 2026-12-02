// V0.5.0 multi-application capture + measurement harness.
// Uses system Edge via playwright-core; can serve a local app directory itself.
//
// Usage:
//   node capture.mjs --app developer-platform --arm arm-c --dir apps/developer-platform/arm-c --out ../../docs/benchmark/v0.5/screenshots
//   node capture.mjs --app marketplace --arm arm-a --url http://127.0.0.1:8123 --out <dir>
//
// Output: <out>/<app>/<arm>/{route}-{viewport}.png, narrow-{route}.png, interaction-*.png,
//         metrics.json (includes functional results). No metric is hand-written.

import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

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

const app = arg("app");
const arm = arg("arm", "arm");
const routes = (arg("routes", "overview,list,detail")).split(",").map((s) => s.trim());
const outRoot = path.resolve(arg("out", "../../docs/benchmark/v0.5/screenshots"));
const dir = arg("dir");
let baseUrl = arg("url");

if (!app) { console.error("--app is required"); process.exit(2); }

const VIEWPORTS = [
  { name: "desktop", width: 1440, height: 1000 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "mobile", width: 390, height: 844 },
];
const NARROW = { name: "narrow", width: 320, height: 640 };

const MIME = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".json": "application/json", ".ico": "image/x-icon" };

let server = null;
if (!baseUrl) {
  if (!dir) { console.error("--dir or --url is required"); process.exit(2); }
  const root = path.resolve(dir);
  server = http.createServer((req, res) => {
    const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
    const rel = urlPath === "/" ? "index.html" : urlPath.replace(/^\/+/, "");
    const file = path.join(root, rel);
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404); res.end("not found"); return;
    }
    res.writeHead(200, { "Content-Type": MIME[path.extname(file).toLowerCase()] || "application/octet-stream" });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
}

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
  const ratio = (a, b) => {
    const l1 = lum(a.r, a.g, a.b), l2 = lum(b.r, b.g, b.b);
    const hi = Math.max(l1, l2), lo = Math.min(l1, l2);
    return (hi + 0.05) / (lo + 0.05);
  };
  const bgOf = (el) => {
    let e = el;
    while (e) {
      const s = getComputedStyle(e);
      const c = parse(s.backgroundColor);
      if (c && c.a > 0.5) return c;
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
  const sel = "p,span,td,th,h1,h2,h3,h4,a,button,label,li,div,strong,em,small,time,dd,dt,figcaption";
  const nodes = Array.from(document.querySelectorAll(sel)).filter((el) => visible(el) && el.textContent.trim().length > 1 && el.children.length <= 2);
  let minRatio = 99, low = 0, checked = 0;
  for (const el of nodes.slice(0, 400)) {
    const fg = parse(getComputedStyle(el).color);
    if (!fg) continue;
    const bg = bgOf(el);
    if (!bg) continue;
    const fs = parseFloat(getComputedStyle(el).fontSize);
    const r = ratio(fg, bg);
    checked++;
    if (r < minRatio) minRatio = r;
    const threshold = fs >= 24 || fs >= 18.66 ? 3.0 : 4.5;
    if (r < threshold) low++;
  }
  const fonts = new Set();
  [document.body, document.querySelector("h1"), document.querySelector("p"), document.querySelector("time"), document.querySelector("code")].forEach((el) => {
    if (el) fonts.add(getComputedStyle(el).fontFamily.split(",")[0].replace(/["']/g, "").trim());
  });
  const h1 = document.querySelector("h1");
  const p = document.querySelector("p");
  const h1size = h1 ? parseFloat(getComputedStyle(h1).fontSize) : 0;
  const psize = p ? parseFloat(getComputedStyle(p).fontSize) : 16;

  const interactive = Array.from(document.querySelectorAll("button,a[href],input,select,textarea,[role='button']")).filter(visible);
  const smallTargets = interactive.filter((el) => {
    const r = el.getBoundingClientRect();
    return r.height < 44 || r.width < 44;
  }).length;

  const clipped = Array.from(document.querySelectorAll("h1,h2,h3,h4,p,span,button,label,a,time,td,th"))
    .filter(visible)
    .filter((el) => {
      if (el.classList.contains("sr")) return false;
      const r = el.getBoundingClientRect();
      if (r.width < 24 || r.height < 10) return false;
      const s = getComputedStyle(el);
      if (s.textOverflow === "ellipsis" && s.overflow === "hidden") return false;
      return el.scrollWidth > el.clientWidth + 2;
    }).length;

  const h1Text = h1 ? h1.textContent.trim().slice(0, 80) : "";
  const docTitle = document.title;
  const mainText = (document.querySelector("#appMain") || document.querySelector("main") || document.body).innerText.trim().length;
  return {
    overflow: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth,
    fonts: Array.from(fonts),
    h1BodyRatio: psize ? +(h1size / psize).toFixed(2) : 0,
    svgCount: document.querySelectorAll("svg").length,
    interactiveCount: interactive.length,
    smallTargets,
    clipped,
    lowContrast: low,
    minContrast: +minRatio.toFixed(2),
    contrastChecked: checked,
    h1Text,
    docTitle,
    mainText,
    searchTruncated: (() => {
      const el = document.querySelector("#globalSearch");
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return r.width < 80;
    })(),
  };
};

const outDir = path.join(outRoot, app, arm);
fs.mkdirSync(outDir, { recursive: true });

const browser = await pw.chromium.launch({ executablePath: EDGE, headless: true, args: ["--no-sandbox"] });
const result = {
  app, arm, baseUrl, generatedAt: new Date().toISOString(), routes, viewports: VIEWPORTS.map((v) => `${v.width}x${v.height}`).concat(`${NARROW.width}x${NARROW.height}`),
  measurements: {}, consoleErrors: [], requestFailures: [], functional: {}, interactions: {},
};

async function newPage(viewport) {
  const ctx = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.on("console", (m) => { if (m.type() === "error") result.consoleErrors.push(`${viewport.width}px: ${m.text().slice(0, 200)}`); });
  page.on("pageerror", (e) => result.consoleErrors.push(`${viewport.width}px pageerror: ${String(e).slice(0, 200)}`));
  page.on("requestfailed", (r) => result.requestFailures.push(r.url().slice(0, 120)));
  return { ctx, page };
}

const urlFor = (route) => `${baseUrl}/index.html#/${route}`;

// Measure + capture every route at every viewport.
for (const route of routes) {
  result.measurements[route] = {};
  for (const vp of VIEWPORTS) {
    const { ctx, page } = await newPage(vp);
    try {
      await page.goto(urlFor(route), { waitUntil: "networkidle" });
      await page.waitForTimeout(300);
      const m = await page.evaluate(measureFn);
      result.measurements[route][vp.name] = m;
      await page.screenshot({ path: path.join(outDir, `${route}-${vp.name}.png`), fullPage: true });
    } catch (e) {
      result.measurements[route][vp.name] = { error: String(e).slice(0, 200) };
    }
    await ctx.close();
  }
}

// Narrow mobile capture + measurement on the first route.
try {
  const { ctx, page } = await newPage(NARROW);
  await page.goto(urlFor(routes[0]), { waitUntil: "networkidle" });
  await page.waitForTimeout(250);
  result.measurements[routes[0]].narrow = await page.evaluate(measureFn);
  await page.screenshot({ path: path.join(outDir, `narrow-${routes[0]}.png`), fullPage: true });
  await ctx.close();
} catch (e) {
  result.measurements[routes[0]] = { ...(result.measurements[routes[0]] || {}), narrow: { error: String(e).slice(0, 200) } };
}

// Interaction evidence + functional checks (desktop unless noted).
const f = { nav: false, search: false, dialog: false, focusInDialog: false, escapeCloses: false, create: false, persist: false };
try {
  const { ctx, page } = await newPage(VIEWPORTS[0]);
  await page.goto(urlFor(routes[0]), { waitUntil: "networkidle" });
  await page.waitForTimeout(300);

  // 1) Navigation: every nav link renders a route with content and no crash.
  const navHrefs = await page.$$eval("a[data-nav]", (as) => as.map((a) => a.getAttribute("href")).filter(Boolean));
  let navOk = navHrefs.length > 0;
  for (const href of navHrefs) {
    try {
      await page.goto(baseUrl + "/index.html" + href, { waitUntil: "networkidle" });
      await page.waitForTimeout(180);
      const len = (await page.locator("#appMain, main").first().innerText()).trim().length;
      if (len < 20) navOk = false;
    } catch { navOk = false; }
  }
  f.nav = navOk;
  result.interactions.navLinks = navHrefs.length;
  await page.goto(urlFor(routes[0]), { waitUntil: "networkidle" });
  await page.waitForTimeout(250);

  // 2) Search: nonsense narrows results, a real term returns results.
  const search = page.locator("#globalSearch");
  if (await search.count()) {
    const items = page.locator("[data-item]");
    const before = await items.count();
    const firstText = before ? (await items.first().innerText()).trim().split(/\s+/).find((w) => w.length > 3) : "";
    await search.fill("zzqxv05");
    await page.waitForTimeout(220);
    const afterNoise = await items.count();
    let afterTerm = afterNoise;
    if (firstText) {
      await search.fill(firstText);
      await page.waitForTimeout(220);
      afterTerm = await items.count();
    }
    f.search = before > 0 && afterNoise < before && (firstText ? afterTerm > 0 : afterNoise === 0);
    if (firstText) {
      await search.fill(firstText);
      await page.waitForTimeout(220);
      await page.screenshot({ path: path.join(outDir, "interaction-search-desktop.png") });
    }
    result.interactions.search = { before, afterNoise, afterTerm, term: firstText };
    await search.fill("");
    await page.waitForTimeout(150);
  }

  // 3) Primary action opens a dialog; focus is inside; Escape closes.
  const primary = page.locator("#primaryAction");
  if (await primary.count()) {
    await primary.first().click();
    await page.waitForTimeout(250);
    const dialog = page.locator("#appDialog");
    f.dialog = await dialog.isVisible().catch(() => false);
    f.focusInDialog = await page.evaluate(() => {
      const d = document.querySelector("#appDialog");
      return !!d && d.contains(document.activeElement);
    });
    await page.screenshot({ path: path.join(outDir, "interaction-dialog-desktop.png") });
    await page.keyboard.press("Escape");
    await page.waitForTimeout(200);
    f.escapeCloses = !(await dialog.isVisible().catch(() => false));

    // 4) Create + persist via the shared test contract.
    const title = `ZZ V05 ${app}`;
    await primary.first().click();
    await page.waitForTimeout(200);
    const titleField = page.locator('#appForm [name="title"]');
    if (await titleField.count()) {
      await titleField.fill(title);
      await page.locator('#appForm button[type="submit"]').first().click();
      await page.waitForTimeout(300);
      f.create = (await page.locator(`text=${title}`).count()) > 0;
      await page.reload({ waitUntil: "networkidle" });
      await page.waitForTimeout(300);
      f.persist = (await page.locator(`text=${title}`).count()) > 0;
    }
  }
  result.functional = f;
  await ctx.close();
} catch (e) {
  result.functional = { ...f, error: String(e).slice(0, 240) };
}

// Mobile drawer evidence.
try {
  const { ctx, page } = await newPage(VIEWPORTS[2]);
  await page.goto(urlFor(routes[0]), { waitUntil: "networkidle" });
  await page.waitForTimeout(250);
  const toggle = page.locator("#navToggle");
  if (await toggle.count() && await toggle.isVisible()) {
    await toggle.click();
    await page.waitForTimeout(250);
    const drawerVisible = await page.evaluate(() => {
      const d = document.querySelector("#navDrawer, #appDialog, [role='dialog']");
      if (!d) return false;
      const s = getComputedStyle(d);
      return s.display !== "none" && s.visibility !== "hidden" && d.getBoundingClientRect().height > 40;
    });
    if (drawerVisible) {
      await page.screenshot({ path: path.join(outDir, "interaction-drawer-mobile.png") });
      result.interactions.drawer = true;
    }
    await page.keyboard.press("Escape");
  }
  await ctx.close();
} catch { /* drawer evidence optional */ }

// Aggregate.
const agg = { overflow: 0, narrowOverflow: 0, lowContrast: 0, minContrast: 99, h1BodyRatio: 0, fonts: new Set(), svgMax: 0, clipped: 0, smallTargets: 0, searchTruncatedMobile: 0 };
Object.values(result.measurements).forEach((rv) => Object.entries(rv).forEach(([vpName, m]) => {
  if (!m || m.error) return;
  agg.overflow = Math.max(agg.overflow, m.overflow);
  if (vpName === "narrow") agg.narrowOverflow = Math.max(agg.narrowOverflow, m.overflow);
  agg.lowContrast += m.lowContrast;
  agg.minContrast = Math.min(agg.minContrast, m.minContrast);
  agg.h1BodyRatio = Math.max(agg.h1BodyRatio, m.h1BodyRatio);
  m.fonts.forEach((x) => agg.fonts.add(x));
  agg.svgMax = Math.max(agg.svgMax, m.svgCount);
  agg.clipped += m.clipped;
  if (vpName === "mobile" || vpName === "narrow") {
    agg.smallTargets = Math.max(agg.smallTargets, m.smallTargets);
    if (m.searchTruncated) agg.searchTruncatedMobile++;
  }
}));
result.summary = {
  maxOverflowPx: agg.overflow,
  narrowOverflowPx: agg.narrowOverflow,
  lowestContrast: +agg.minContrast.toFixed(2),
  totalLowContrastNodes: agg.lowContrast,
  bestH1BodyRatio: +agg.h1BodyRatio.toFixed(2),
  fontFamilies: Array.from(agg.fonts),
  fontFamilyCount: agg.fonts.size,
  maxSvgPerView: agg.svgMax,
  clippedNodes: agg.clipped,
  maxSmallTouchTargets: agg.smallTargets,
  mobileSearchTruncatedViews: agg.searchTruncatedMobile,
  consoleErrorCount: result.consoleErrors.length,
  requestFailureCount: result.requestFailures.length,
  functionalPasses: Object.values(result.functional).filter((v) => v === true).length,
};

fs.writeFileSync(path.join(outDir, "metrics.json"), JSON.stringify(result, null, 2));
console.log(JSON.stringify({ app, arm, summary: result.summary, functional: result.functional }, null, 2));
await browser.close();
if (server) await new Promise((r) => server.close(r));
