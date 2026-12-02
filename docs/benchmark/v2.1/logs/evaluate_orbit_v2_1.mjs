import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const pw = require('C:\\Users\\ASUS\\.gemini\\antigravity\\brain\\c16eb262-5ff8-4de3-ad6b-9b9ef4157981\\scratch\\eval-runner\\node_modules\\playwright-core\\index.js');

const ROOT = path.resolve('d:\\Personal Projects\\Axis');
const OUT_DIR = path.join(ROOT, 'docs', 'benchmark', 'v2.1');
fs.mkdirSync(path.join(OUT_DIR, 'screenshots', 'arm-a'), { recursive: true });
fs.mkdirSync(path.join(OUT_DIR, 'screenshots', 'arm-b'), { recursive: true });

function startPreview(armDir, port) {
  const viteJs = path.join(armDir, 'node_modules', 'vite', 'bin', 'vite.js');
  const child = spawn('node', [viteJs, 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], {
    cwd: armDir,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  return child;
}

async function waitUp(url) {
  for (let i = 0; i < 60; i++) {
    const ok = await new Promise((resolve) => {
      const req = http.get(url, (res) => {
        res.resume();
        resolve(res.statusCode && res.statusCode < 500);
      });
      req.on('error', () => resolve(false));
      req.setTimeout(400, () => { req.destroy(); resolve(false); });
    });
    if (ok) return;
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Preview server timeout: ${url}`);
}

async function clickNav(page, regex) {
  const drawerBtn = page.locator('button[aria-label*="menu" i]:not([aria-label*="close" i]), button[aria-label*="navigation" i]:not([aria-label*="close" i])').first();
  const navLoc = page.locator('nav button, nav a, aside button, aside a').filter({ hasText: regex }).first();
  if ((await navLoc.count()) > 0) {
    const box = await navLoc.boundingBox();
    const vpW = page.viewportSize()?.width ?? 1440;
    if (!box || box.x + box.width <= 4 || box.x >= vpW - 4) {
      if ((await drawerBtn.count()) > 0 && (await drawerBtn.isVisible())) {
        await drawerBtn.click().catch(() => {});
        await page.waitForTimeout(220);
      }
    }
    if (await navLoc.isVisible()) {
      await navLoc.click();
      await page.waitForTimeout(240);
      return true;
    }
  }
  // Also allow bottom mobile nav buttons or view switchers
  const fallback = page.getByRole('button', { name: regex }).first();
  if ((await fallback.count()) > 0 && (await fallback.isVisible())) {
    await fallback.click();
    await page.waitForTimeout(240);
    return true;
  }
  return false;
}

async function measureView(page) {
  return page.evaluate(() => {
    function parseColor(str) {
      if (!str) return null;
      const m = str.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
      if (!m) return null;
      return { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]), a: m[4] === undefined ? 1 : Number(m[4]) };
    }
    function relLum(c) {
      const srgb = [c.r, c.g, c.b].map((v) => {
        const x = v / 255;
        return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * srgb[0] + 0.7152 * srgb[1] + 0.0722 * srgb[2];
    }
    function contrast(c1, c2) {
      const l1 = relLum(c1);
      const l2 = relLum(c2);
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    }
    function effectiveBg(el) {
      let cur = el;
      const layers = [];
      while (cur && cur.nodeType === 1) {
        const bg = parseColor(getComputedStyle(cur).backgroundColor);
        if (bg && bg.a > 0.01) {
          layers.push(bg);
          if (bg.a >= 0.98) break;
        }
        cur = cur.parentElement;
      }
      let base = { r: 255, g: 255, b: 255, a: 1 };
      for (let i = layers.length - 1; i >= 0; i--) {
        const fg = layers[i];
        base = {
          r: Math.round(fg.r * fg.a + base.r * (1 - fg.a)),
          g: Math.round(fg.g * fg.a + base.g * (1 - fg.a)),
          b: Math.round(fg.b * fg.a + base.b * (1 - fg.a)),
          a: 1,
        };
      }
      return base;
    }

    const main = document.querySelector('main') || document.body;
    const bodyPx = parseFloat(getComputedStyle(document.body).fontSize) || 14;
    let headingPx = bodyPx;
    for (const h of (main || document).querySelectorAll('h1, h2')) {
      const rect = h.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        headingPx = Math.max(headingPx, parseFloat(getComputedStyle(h).fontSize) || 0);
      }
    }

    let minContrast = 21;
    let lowContrastCount = 0;
    for (const el of Array.from((main || document).querySelectorAll('h1, h2, h3, p, span, td, th, button, label, a')).slice(0, 120)) {
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) continue;
      const txt = Array.from(el.childNodes).filter((n) => n.nodeType === 3).map((n) => n.textContent || '').join('').trim();
      if (!txt) continue;
      const st = getComputedStyle(el);
      const fg = parseColor(st.color);
      if (!fg || fg.a < 0.2) continue;
      const ratio = contrast(fg, effectiveBg(el));
      const fs = parseFloat(st.fontSize) || bodyPx;
      const fw = Number(st.fontWeight) || 400;
      const thr = fs >= 18.6 || (fs >= 14 && fw >= 700) ? 3.0 : 4.2;
      if (ratio < minContrast) minContrast = ratio;
      if (ratio < thr) lowContrastCount++;
    }

    let clippedCount = 0;
    for (const el of (main || document).querySelectorAll('h1, h2, h3, button, th, label')) {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0 && el.scrollWidth > el.clientWidth + 3) clippedCount++;
    }

    const overflowPx = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
    const cardSelects = Array.from(document.querySelectorAll('article select, [data-testid*="card"] select, .orb-board-card select')).filter((s) => !s.closest('[role="dialog"], [role="alertdialog"]')).length;
    const svgs = Array.from(document.querySelectorAll('svg, canvas')).filter((el) => {
      if (el.tagName.toLowerCase() === 'canvas') return true;
      const r = el.getBoundingClientRect();
      return (r.width >= 60 && r.height >= 24) || el.getAttribute('role') === 'img';
    });
    let svgRects = 0;
    let svgCurves = 0;
    for (const s of svgs) {
      if (s.tagName.toLowerCase() === 'svg') {
        svgRects += s.querySelectorAll('rect').length;
        svgCurves += s.querySelectorAll('path, polyline, polygon, circle').length;
      }
    }

    return {
      textLen: (main?.innerText || '').trim().length,
      headingPx: Number(headingPx.toFixed(1)),
      bodyPx: Number(bodyPx.toFixed(1)),
      headingRatio: Number((headingPx / bodyPx).toFixed(2)),
      minContrast: Number((minContrast === 21 ? 21 : minContrast).toFixed(2)),
      lowContrastCount,
      clippedCount,
      overflowPx,
      cardSelects,
      svgChartCount: svgs.length,
      svgRects,
      svgCurves,
    };
  });
}

async function evalArm(armName, armDir, port, shotsDir) {
  const srv = startPreview(armDir, port);
  const url = `http://127.0.0.1:${port}/`;
  const consoleErrors = [];
  const networkFailures = [];
  const browser = await pw.chromium.launch({
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    headless: true,
  });

  const viewMetrics = {};
  const workflows = {
    initialRender: false,
    navigationCoverage: 0,
    taskCreateAndPersist: false,
    blankValidationCaught: false,
    commandPaletteWorks: false,
    workspaceSwitchWorks: false,
    corruptedStorageRecovers: false,
  };

  try {
    await waitUp(url);
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    const page = await ctx.newPage();
    page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
    page.on('pageerror', (e) => consoleErrors.push(e.message));
    page.on('response', (res) => { if (res.status() >= 400) networkFailures.push(`${res.status()} ${res.url()}`); });

    await page.goto(url, { waitUntil: 'networkidle', timeout: 25000 });
    await page.waitForTimeout(300);

    viewMetrics['command-center'] = await measureView(page);
    await page.screenshot({ path: path.join(shotsDir, '01-command-center.png') });
    workflows.initialRender = viewMetrics['command-center'].textLen > 120;

    const viewsToCapture = [
      { key: 'kanban-board', nav: /Kanban|Board/i, shot: '02-kanban-board.png' },
      { key: 'task-table', nav: /Task Table|Tasks|Table/i, shot: '03-task-table.png' },
      { key: 'team-workload', nav: /Team|Workload/i, shot: '04-team-workload.png' },
      { key: 'analytics', nav: /Analytics/i, shot: '05-analytics.png' },
      { key: 'projects', nav: /Projects/i, shot: '06-projects.png' },
    ];

    for (const v of viewsToCapture) {
      let ok = await clickNav(page, v.nav);
      if (!ok && v.key === 'kanban-board') {
        await clickNav(page, /Tasks/i);
        ok = await clickNav(page, /Kanban|Board/i);
      }
      if (!ok && v.key === 'task-table') {
        await clickNav(page, /Tasks/i);
        ok = await clickNav(page, /Table/i);
      }
      if (ok) workflows.navigationCoverage++;
      viewMetrics[v.key] = await measureView(page);
      await page.screenshot({ path: path.join(shotsDir, v.shot) });
    }

    // Check remaining pages reachability
    for (const extra of [/Roadmap/i, /Workspaces/i, /Settings/i]) {
      if (await clickNav(page, extra)) workflows.navigationCoverage++;
    }

    // Test Command Palette Ctrl+K & Escape
    await page.keyboard.press('Control+k');
    await page.waitForTimeout(200);
    const dlg = page.locator('[role="dialog"], dialog[open]');
    if ((await dlg.count()) > 0) {
      workflows.commandPaletteWorks = true;
      await page.keyboard.press('Escape');
      await page.waitForTimeout(150);
    }

    // Test New Task creation + empty validation + reload persistence
    await clickNav(page, /Command Center/i);
    const newTaskBtn = page.getByRole('button', { name: /New Task|Create Task/i }).first();
    if ((await newTaskBtn.count()) > 0) {
      await newTaskBtn.click();
      await page.waitForTimeout(150);
      const submitBtn = page.locator('[role="dialog"] button[type="submit"], dialog[open] button[type="submit"]').first();
      if ((await submitBtn.count()) > 0) {
        await submitBtn.click();
        await page.waitForTimeout(120);
        const alertCount = await page.locator('[role="alert"], :invalid').count();
        workflows.blankValidationCaught = alertCount > 0;
        const titleInput = page.locator('[role="dialog"] input[type="text"], [role="dialog"] input:not([type]), dialog[open] input').first();
        if ((await titleInput.count()) > 0) {
          await titleInput.fill('Blind Eval Persistence Task');
          await submitBtn.click();
          await page.waitForTimeout(200);
          await page.reload({ waitUntil: 'networkidle' });
          await page.waitForTimeout(200);
          await clickNav(page, /Table|Tasks/i);
          workflows.taskCreateAndPersist = (await page.locator('body').innerText()).includes('Blind Eval Persistence Task');
        }
      }
    }

    // Test Workspace switching
    const wsSel = page.locator('select[aria-label*="workspace" i], aside select').first();
    if ((await wsSel.count()) > 0) {
      const opts = await wsSel.locator('option').allInnerTexts();
      if (opts.length >= 2) {
        await wsSel.selectOption({ index: 1 });
        await page.waitForTimeout(150);
        workflows.workspaceSwitchWorks = true;
      }
    }

    // Test corrupted localStorage recovery
    await page.evaluate(() => {
      for (const k of Object.keys(window.localStorage)) {
        window.localStorage.setItem(k, '{BROKEN_JSON');
      }
    });
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForTimeout(200);
    const recoveredLen = await page.evaluate(() => (document.body.innerText || '').trim().length);
    workflows.corruptedStorageRecovers = recoveredLen > 100;

    // Tablet 768x1024 Board capture
    const tCtx = await browser.newContext({ viewport: { width: 768, height: 1024 } });
    const tPage = await tCtx.newPage();
    await tPage.goto(url, { waitUntil: 'networkidle' });
    await clickNav(tPage, /Kanban|Board/i);
    viewMetrics['tablet-board'] = await measureView(tPage);
    await tPage.screenshot({ path: path.join(shotsDir, '08-tablet-board.png') });
    await tCtx.close();

    // Mobile 390x844 Landing capture
    const mCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const mPage = await mCtx.newPage();
    await mPage.goto(url, { waitUntil: 'networkidle' });
    await mPage.waitForTimeout(200);
    viewMetrics['mobile-command-center'] = await measureView(mPage);
    await mPage.screenshot({ path: path.join(shotsDir, '07-mobile-command-center.png') });
    await mCtx.close();

    await ctx.close();
  } finally {
    await browser.close();
    srv.kill('SIGTERM');
  }

  return {
    arm: armName,
    url,
    consoleErrors,
    networkFailures,
    workflows,
    viewMetrics,
  };
}

const armARes = await evalArm('Arm A (Prompt-Only)', path.join(ROOT, 'benchmark', 'v2.1', 'arm-a-prompt-only'), 4181, path.join(OUT_DIR, 'screenshots', 'arm-a'));
const armBRes = await evalArm('Arm B (AXIS V2.1)', path.join(ROOT, 'benchmark', 'v2.1', 'arm-b-axis'), 4182, path.join(OUT_DIR, 'screenshots', 'arm-b'));

const results = {
  evaluatedAt: new Date().toISOString(),
  armA: armARes,
  armB: armBRes,
};
fs.writeFileSync(path.join(OUT_DIR, 'results.json'), JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 2));
