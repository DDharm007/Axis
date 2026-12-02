import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

function loadPlaywright() {
  const candidates = [
    process.env.AXIS_PLAYWRIGHT_DIR,
    path.resolve(process.cwd(), 'node_modules', 'playwright-core'),
    path.resolve(process.cwd(), '..', 'node_modules', 'playwright-core'),
    'C:\\Users\\ASUS\\.gemini\\antigravity\\brain\\c16eb262-5ff8-4de3-ad6b-9b9ef4157981\\scratch\\eval-runner\\node_modules\\playwright-core',
  ].filter(Boolean);

  for (const dir of candidates) {
    const pkgEntry = path.join(dir, 'index.js');
    if (fs.existsSync(pkgEntry)) {
      return require(pkgEntry);
    }
  }
  try {
    return require('playwright-core');
  } catch {
    return null;
  }
}

function findBrowserExecutable() {
  const candidates = [
    process.env.AXIS_BROWSER_PATH,
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean);
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return undefined;
}

function slugify(input) {
  return String(input || 'route')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'home';
}

async function navigateToPageSpec(page, spec, baseUrl) {
  const isHome = spec.route === '/' || spec.route === '/command-center';
  if (isHome) {
    await page.goto(baseUrl, { waitUntil: 'networkidle', timeout: 25000 });
    await page.waitForTimeout(250);
    return true;
  }

  // Always start navigation discovery from clean landing shell if mobile drawer closed or detail closed
  const drawerToggle = page.locator(
    'button[aria-label*="open navigation" i], button[aria-label*="open menu" i], button[aria-label*="menu" i]:not([aria-label*="close" i])',
  );
  const ensureNavOpen = async () => {
    const firstNav = page.locator('nav button, nav a, aside button, aside a').first();
    if ((await firstNav.count()) > 0) {
      const box = await firstNav.boundingBox();
      const vpW = page.viewportSize()?.width ?? 1440;
      if (!box || box.x + box.width <= 4 || box.x >= vpW - 4) {
        if ((await drawerToggle.count()) > 0 && (await drawerToggle.first().isVisible())) {
          await drawerToggle.first().click().catch(() => {});
          await page.waitForTimeout(220);
        }
      }
    }
  };

  if (spec.route.includes(':id')) {
    const detailBtn = page.getByRole('button', { name: /Details|Detail|Open Project|View Project/i });
    if ((await detailBtn.count()) > 0 && (await detailBtn.first().isVisible())) {
      await detailBtn.first().click();
      await page.waitForTimeout(220);
      return true;
    }
    await ensureNavOpen();
    const projNav = page.locator('nav button, nav a, aside button, aside a').filter({
      hasText: /Projects/i,
    });
    if ((await projNav.count()) > 0) {
      await projNav.first().click();
      await page.waitForTimeout(200);
      const cardBtn = page.getByRole('button', { name: /Details|Open|View/i });
      if ((await cardBtn.count()) > 0) {
        await cardBtn.first().click();
        await page.waitForTimeout(220);
        return true;
      }
    }
  }

  const tokens = [
    ...spec.name
      .replace(/Overview/i, '')
      .trim()
      .split(/\s+/)
      .filter((w) => w.length >= 3),
    spec.route.replace(/^\/+/, '').split('/')[0],
  ].filter(Boolean);

  await ensureNavOpen();

  for (const tok of tokens) {
    const navMatch = page.locator('nav button, nav a, aside button, aside a').filter({
      hasText: new RegExp(tok, 'i'),
    });
    if ((await navMatch.count()) > 0) {
      const target = navMatch.first();
      const box = await target.boundingBox();
      const vpW = page.viewportSize()?.width ?? 1440;
      if (box && box.x + box.width > 4 && box.x < vpW - 4 && (await target.isVisible())) {
        await target.click();
        await page.waitForTimeout(220);
        return true;
      }
    }
  }

  // Fallback hash navigation if route doesn't appear as sidebar text
  const cleanRoute = spec.route.startsWith('/') ? spec.route : `/${spec.route}`;
  const hashUrl = baseUrl.includes('#') ? `${baseUrl.split('#')[0]}#${cleanRoute}` : `${baseUrl.replace(/\/$/, '')}/#${cleanRoute}`;
  await page.goto(hashUrl, { waitUntil: 'networkidle', timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(200);
  return false;
}

async function measureDomVisualTelemetry(page, route, vpLabel, widthPx, heightPx, screenshotPath, vpConsoleCount, vpNetCount) {
  const m = await page.evaluate(() => {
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
      const hi = Math.max(l1, l2);
      const lo = Math.min(l1, l2);
      return (hi + 0.05) / (lo + 0.05);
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
    const text = (main?.innerText || '').trim();
    const bodyPx = parseFloat(getComputedStyle(document.body).fontSize) || 14;

    let headingPx = bodyPx;
    const headings = Array.from((main || document).querySelectorAll('h1, h2')).filter((el) => {
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0 && (el.innerText || '').trim().length > 0;
    });
    for (const h of headings) {
      const px = parseFloat(getComputedStyle(h).fontSize) || 0;
      if (px > headingPx) headingPx = px;
    }

    let minContrast = 21.0;
    let lowContrastCount = 0;
    const textEls = Array.from((main || document).querySelectorAll('h1, h2, h3, p, span, td, th, button, label, a')).slice(0, 120);
    for (const el of textEls) {
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) continue;
      const directText = Array.from(el.childNodes)
        .filter((n) => n.nodeType === 3)
        .map((n) => n.textContent || '')
        .join('')
        .trim();
      if (!directText) continue;
      const st = getComputedStyle(el);
      if (parseFloat(st.opacity || '1') < 0.15) continue;
      const fg = parseColor(st.color);
      if (!fg || fg.a < 0.2) continue;
      const bg = effectiveBg(el);
      const ratio = contrast(fg, bg);
      const fs = parseFloat(st.fontSize) || bodyPx;
      const fw = Number(st.fontWeight) || 400;
      const threshold = fs >= 18.6 || (fs >= 14 && fw >= 700) ? 3.0 : 4.2;
      if (ratio < minContrast) minContrast = ratio;
      if (ratio < threshold) lowContrastCount++;
    }

    const clipCandidates = Array.from((main || document).querySelectorAll('h1, h2, h3, button, th, label'));
    let clippedCount = 0;
    for (const el of clipCandidates) {
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) continue;
      if (el.scrollWidth > el.clientWidth + 3) clippedCount++;
    }

    const overflowPx = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);

    // Detect raw <select> controls embedded directly inside card containers (outside toolbars & modals)
    const cardSelects = Array.from(document.querySelectorAll('article select, [data-testid*="card"] select, .orb-board-card select')).filter((sel) => {
      if (sel.closest('[role="dialog"], [role="alertdialog"]')) return false;
      const rect = sel.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    }).length;

    // Count distinct primary accent CTA buttons in main view
    const buttons = Array.from((main || document).querySelectorAll('button, a[role="button"]')).filter((b) => {
      const rect = b.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    });
    let primaryCtaCount = 0;
    for (const b of buttons) {
      const cls = String(b.className || '').toLowerCase();
      const bg = parseColor(getComputedStyle(b).backgroundColor);
      const hasAccentBg = bg && bg.a > 0.7 && (Math.max(bg.r, bg.g, bg.b) - Math.min(bg.r, bg.g, bg.b) >= 45);
      if (cls.includes('btn-primary') || cls.includes('bg-indigo') || cls.includes('bg-blue') || cls.includes('bg-violet') || hasAccentBg) {
        primaryCtaCount++;
      }
    }

    const chartEls = Array.from(document.querySelectorAll('svg, canvas')).filter((el) => {
      if (el.tagName.toLowerCase() === 'canvas') return true;
      const rect = el.getBoundingClientRect();
      const large = rect.width >= 80 && rect.height >= 40;
      const roleImg = el.getAttribute('role') === 'img' && rect.width >= 60 && rect.height >= 24;
      const sparkline = el.querySelectorAll('polyline, path').length > 0 && rect.width >= 60 && rect.height >= 20;
      return large || roleImg || sparkline;
    });

    let svgRects = 0;
    let svgCurvesCircles = 0;
    for (const c of chartEls) {
      if (c.tagName.toLowerCase() === 'svg') {
        svgRects += c.querySelectorAll('rect').length;
        svgCurvesCircles += c.querySelectorAll('path, polyline, polygon, circle').length;
      }
    }

    const controls = document.querySelectorAll('button, input, select, textarea, a[href]').length;
    const brokenImages = Array.from(document.querySelectorAll('img')).filter(
      (img) => !img.complete || img.naturalWidth === 0,
    ).length;

    return {
      textLength: text.length,
      controls,
      overflowPx,
      charts: chartEls.length,
      headingPx,
      bodyPx,
      minContrast: minContrast === 21.0 ? 21.0 : minContrast,
      lowContrastCount,
      clippedCount,
      cardSelects,
      primaryCtaCount,
      svgRects,
      svgCurvesCircles,
      brokenImages,
    };
  });

  return {
    route,
    viewport_label: vpLabel,
    width_px: widthPx,
    height_px: heightPx,
    screenshot_path: screenshotPath,
    heading_px_x10: Math.round(m.headingPx * 10),
    body_px_x10: Math.round(m.bodyPx * 10),
    heading_body_ratio_x100: Math.round((m.headingPx / Math.max(1, m.bodyPx)) * 100),
    min_text_contrast_x100: Math.round(m.minContrast * 100),
    low_contrast_element_count: m.lowContrastCount,
    clipped_text_element_count: m.clippedCount,
    horizontal_overflow_px: m.overflowPx,
    card_embedded_select_count: m.cardSelects,
    primary_cta_count: m.primaryCtaCount,
    svg_chart_count: m.charts,
    svg_rect_count: m.svgRects,
    svg_path_polyline_circle_count: m.svgCurvesCircles,
    interactive_control_count: m.controls,
    text_length: m.textLength,
    broken_image_count: m.brokenImages,
    console_error_count: vpConsoleCount,
    network_failure_count: vpNetCount,
  };
}

const contractPath = process.argv[2];
const outPath = process.argv[3];

if (!contractPath || !outPath) {
  console.error('Usage: node browser_probe.mjs <contract.json> <report_out.json>');
  process.exit(2);
}

const contract = JSON.parse(fs.readFileSync(contractPath, 'utf8'));
fs.mkdirSync(contract.screenshots_dir, { recursive: true });
fs.mkdirSync(path.dirname(outPath), { recursive: true });

const visualMetricsOut =
  contract.visual_metrics_out ||
  outPath.replace(/\.json$/i, '.visual.json');

const pw = loadPlaywright();
if (!pw) {
  const report = {
    url: contract.url,
    tree_snapshot_sha256: null,
    pages_checked: [],
    viewport_checks: [],
    console_errors: [],
    network_failures: [],
    defects: [
      {
        severity: 'critical',
        page_or_area: 'browser-runtime',
        description: 'playwright-core not found; install playwright-core or set AXIS_PLAYWRIGHT_DIR',
      },
    ],
    critical_defects: 1,
    major_defects: 0,
    passed: false,
  };
  fs.writeFileSync(outPath, JSON.stringify(report, null, 2));
  fs.writeFileSync(visualMetricsOut, JSON.stringify([], null, 2));
  process.exit(1);
}

const execPath = findBrowserExecutable();
const consoleErrors = [];
const networkFailures = [];
const defects = [];
const pagesChecked = [];
const viewportChecks = [];
const visualMetrics = [];

const browser = await pw.chromium.launch({
  ...(execPath ? { executablePath: execPath } : {}),
  headless: true,
});

try {
  const desktopCtx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await desktopCtx.newPage();
  let stepConsoleCount = 0;
  let stepNetCount = 0;

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
      stepConsoleCount++;
    }
  });
  page.on('pageerror', (err) => {
    consoleErrors.push(err.message);
    stepConsoleCount++;
  });
  page.on('response', (res) => {
    if (res.status() >= 400) {
      networkFailures.push(`${res.status()} ${res.url()}`);
      stepNetCount++;
    }
  });

  await page.goto(contract.url, { waitUntil: 'networkidle', timeout: 25000 });
  await page.waitForTimeout(300);

  const pageSpecs =
    Array.isArray(contract.pages) && contract.pages.length > 0
      ? contract.pages
      : [{ id: 'home', name: 'Home', route: '/' }];

  let pageIdx = 1;
  for (const spec of pageSpecs) {
    stepConsoleCount = 0;
    stepNetCount = 0;
    const notes = [];
    const navigated = await navigateToPageSpec(page, spec, contract.url);

    const routeSlug = slugify(spec.id || spec.route);
    const shotName = `${String(pageIdx).padStart(2, '0')}-desktop-${routeSlug}.png`;
    const shotPath = path.join(contract.screenshots_dir, shotName);
    await page.screenshot({ path: shotPath, fullPage: false });
    pageIdx++;

    const vm = await measureDomVisualTelemetry(
      page,
      spec.route,
      'desktop',
      1440,
      1000,
      shotPath,
      stepConsoleCount,
      stepNetCount,
    );
    visualMetrics.push(vm);

    const hasMeaningfulContent = vm.text_length >= 40;
    const passed =
      navigated &&
      hasMeaningfulContent &&
      vm.interactive_control_count >= 2 &&
      vm.horizontal_overflow_px <= 2;

    if (!navigated) {
      notes.push(`Navigation control for ${spec.name} (${spec.route}) not discovered`);
      defects.push({
        severity: 'major',
        page_or_area: spec.id,
        description: `Route/view '${spec.name}' (${spec.route}) could not be navigated via UI`,
      });
    }
    if (!hasMeaningfulContent) {
      notes.push('Page main content was empty or too short (<40 chars)');
      defects.push({
        severity: 'critical',
        page_or_area: spec.id,
        description: `Page '${spec.name}' rendered empty or placeholder content`,
      });
    }
    if (vm.horizontal_overflow_px > 2) {
      notes.push(`Horizontal overflow ${vm.horizontal_overflow_px}px at desktop width`);
      defects.push({
        severity: 'major',
        page_or_area: spec.id,
        description: `Horizontal overflow (${vm.horizontal_overflow_px}px) detected on '${spec.name}'`,
      });
    }

    pagesChecked.push({
      page_id: spec.id,
      route: spec.route,
      route_exists: navigated,
      has_meaningful_content: hasMeaningfulContent,
      text_length: vm.text_length,
      interactive_controls: vm.interactive_control_count,
      horizontal_overflow_px: vm.horizontal_overflow_px,
      chart_count: vm.svg_chart_count,
      passed,
      notes,
    });
  }
  await desktopCtx.close();

  const viewports =
    Array.isArray(contract.breakpoints) && contract.breakpoints.length > 0
      ? contract.breakpoints
      : [
          { label: 'desktop', width_px: 1440, height_px: 1000 },
          { label: 'tablet', width_px: 768, height_px: 1024 },
          { label: 'mobile', width_px: 390, height_px: 844 },
        ];

  const responsiveSpecs = pageSpecs.filter((p) =>
    ['/', '/board', '/analytics', '/tasks'].includes(p.route),
  );
  const secondaryTargets = responsiveSpecs.length > 0 ? responsiveSpecs.slice(0, 4) : [pageSpecs[0]];

  for (const vp of viewports) {
    const vpCtx = await browser.newContext({ viewport: { width: vp.width_px, height: vp.height_px } });
    const vpPage = await vpCtx.newPage();
    const vpConsole = [];
    const vpNet = [];
    vpPage.on('console', (m) => {
      if (m.type() === 'error') {
        vpConsole.push(m.text());
        consoleErrors.push(m.text());
      }
    });
    vpPage.on('response', (res) => {
      if (res.status() >= 400) {
        vpNet.push(`${res.status()} ${res.url()}`);
        networkFailures.push(`${res.status()} ${res.url()}`);
      }
    });

    await vpPage.goto(contract.url, { waitUntil: 'networkidle', timeout: 25000 });
    await vpPage.waitForTimeout(250);

    const vpStats = await vpPage.evaluate(() => {
      const overflowPx = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
      const brokenImages = Array.from(document.querySelectorAll('img')).filter(
        (img) => !img.complete || img.naturalWidth === 0,
      ).length;
      return { overflowPx, brokenImages };
    });

    const shotFile = path.join(contract.screenshots_dir, `verify-${vp.label}.png`);
    await vpPage.screenshot({ path: shotFile, fullPage: false });

    // On tablet & mobile, also capture & measure secondary key routes (Board/Tasks/Analytics)
    if (vp.label !== 'desktop') {
      for (const targetSpec of secondaryTargets) {
        await navigateToPageSpec(vpPage, targetSpec, contract.url);
        const routeSlug = slugify(targetSpec.id || targetSpec.route);
        const subShot = path.join(contract.screenshots_dir, `${vp.label}-${routeSlug}.png`);
        await vpPage.screenshot({ path: subShot, fullPage: false });
        const vm = await measureDomVisualTelemetry(
          vpPage,
          targetSpec.route,
          vp.label,
          vp.width_px,
          vp.height_px,
          subShot,
          vpConsole.length,
          vpNet.length,
        );
        visualMetrics.push(vm);
        if (vm.horizontal_overflow_px > 2) {
          defects.push({
            severity: 'major',
            page_or_area: `viewport-${vp.label}-${targetSpec.route}`,
            description: `Horizontal overflow (${vm.horizontal_overflow_px}px) on '${targetSpec.route}' at ${vp.width_px}x${vp.height_px}`,
          });
        }
      }
    }

    await vpCtx.close();

    const vpPassed =
      vpStats.overflowPx <= 2 &&
      vpStats.brokenImages === 0 &&
      vpConsole.length === 0 &&
      vpNet.length === 0;

    if (vpStats.overflowPx > 2) {
      defects.push({
        severity: 'major',
        page_or_area: `viewport-${vp.label}`,
        description: `Horizontal overflow (${vpStats.overflowPx}px) at ${vp.width_px}x${vp.height_px}`,
      });
    }

    viewportChecks.push({
      viewport_label: vp.label,
      width_px: vp.width_px,
      height_px: vp.height_px,
      screenshot_path: shotFile,
      horizontal_overflow_px: vpStats.overflowPx,
      console_error_count: vpConsole.length,
      failed_asset_count: vpNet.length,
      broken_image_count: vpStats.brokenImages,
      passed: vpPassed,
    });
  }
} finally {
  await browser.close();
}

for (const err of consoleErrors) {
  defects.push({
    severity: 'critical',
    page_or_area: 'console',
    description: err,
  });
}
for (const nf of networkFailures) {
  defects.push({
    severity: 'critical',
    page_or_area: 'network',
    description: nf,
  });
}

const criticalDefects = defects.filter((d) => d.severity === 'critical').length;
const majorDefects = defects.filter((d) => d.severity === 'major').length;
const passed =
  criticalDefects === 0 &&
  majorDefects === 0 &&
  pagesChecked.every((p) => p.passed) &&
  viewportChecks.every((v) => v.passed);

const finalReport = {
  url: contract.url,
  tree_snapshot_sha256: null,
  pages_checked: pagesChecked,
  viewport_checks: viewportChecks,
  console_errors: consoleErrors,
  network_failures: networkFailures,
  defects,
  critical_defects: criticalDefects,
  major_defects: majorDefects,
  passed,
};

fs.writeFileSync(outPath, JSON.stringify(finalReport, null, 2));
fs.writeFileSync(visualMetricsOut, JSON.stringify(visualMetrics, null, 2));
process.exit(passed ? 0 : 1);
