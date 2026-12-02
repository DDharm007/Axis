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

const contractPath = process.argv[2];
const outPath = process.argv[3];

if (!contractPath || !outPath) {
  console.error('Usage: node browser_probe.mjs <contract.json> <report_out.json>');
  process.exit(2);
}

const contract = JSON.parse(fs.readFileSync(contractPath, 'utf8'));
fs.mkdirSync(contract.screenshots_dir, { recursive: true });
fs.mkdirSync(path.dirname(outPath), { recursive: true });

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
  process.exit(1);
}

const execPath = findBrowserExecutable();
const consoleErrors = [];
const networkFailures = [];
const defects = [];
const pagesChecked = [];
const viewportChecks = [];

const browser = await pw.chromium.launch({
  ...(execPath ? { executablePath: execPath } : {}),
  headless: true,
});

try {
  const desktopCtx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await desktopCtx.newPage();
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => {
    consoleErrors.push(err.message);
  });
  page.on('response', (res) => {
    if (res.status() >= 400) {
      networkFailures.push(`${res.status()} ${res.url()}`);
    }
  });

  await page.goto(contract.url, { waitUntil: 'networkidle', timeout: 25000 });
  await page.waitForTimeout(300);

  const pageSpecs =
    Array.isArray(contract.pages) && contract.pages.length > 0
      ? contract.pages
      : [{ id: 'home', name: 'Home', route: '/' }];

  for (const spec of pageSpecs) {
    const notes = [];
    let navigated = spec.route === '/' || spec.route === '/command-center';

    if (!navigated) {
      if (spec.route.includes(':id')) {
        const detailBtn = page.getByRole('button', { name: /Details|Detail|Open Project/i });
        if ((await detailBtn.count()) > 0) {
          await detailBtn.first().click();
          await page.waitForTimeout(200);
          navigated = true;
        }
      }
      if (!navigated) {
        const tokens = [
          ...spec.name
            .replace(/Overview/i, '')
            .trim()
            .split(/\s+/)
            .filter((w) => w.length >= 3),
          spec.route.replace(/^\/+/, '').split('/')[0],
        ].filter(Boolean);
        for (const tok of tokens) {
          const navMatch = page.locator('nav button, nav a, aside button, aside a').filter({
            hasText: new RegExp(tok, 'i'),
          });
          if ((await navMatch.count()) > 0) {
            await navMatch.first().click();
            await page.waitForTimeout(200);
            navigated = true;
            break;
          }
        }
      }
    }

    const metrics = await page.evaluate(() => {
      const main = document.querySelector('main') || document.body;
      const text = (main?.innerText || '').trim();
      const controls = document.querySelectorAll('button, input, select, textarea, a[href]').length;
      const overflowPx = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
      const charts = Array.from(document.querySelectorAll('svg, canvas')).filter((el) => {
        if (el.tagName.toLowerCase() === 'canvas') return true;
        if (el.getAttribute('role') === 'img') return true;
        const rect = el.getBoundingClientRect();
        return rect.width >= 100 && rect.height >= 60;
      }).length;
      return {
        textLength: text.length,
        controls,
        overflowPx,
        charts,
      };
    });

    const hasMeaningfulContent = metrics.textLength >= 40;
    const passed = navigated && hasMeaningfulContent && metrics.controls >= 2 && metrics.overflowPx <= 2;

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
    if (metrics.overflowPx > 2) {
      notes.push(`Horizontal overflow ${metrics.overflowPx}px at desktop width`);
      defects.push({
        severity: 'major',
        page_or_area: spec.id,
        description: `Horizontal overflow (${metrics.overflowPx}px) detected on '${spec.name}'`,
      });
    }

    pagesChecked.push({
      page_id: spec.id,
      route: spec.route,
      route_exists: navigated,
      has_meaningful_content: hasMeaningfulContent,
      text_length: metrics.textLength,
      interactive_controls: metrics.controls,
      horizontal_overflow_px: metrics.overflowPx,
      chart_count: metrics.charts,
      passed,
      notes,
    });
  }

  const viewports =
    Array.isArray(contract.breakpoints) && contract.breakpoints.length > 0
      ? contract.breakpoints
      : [
          { label: 'desktop', width_px: 1440, height_px: 1000 },
          { label: 'tablet', width_px: 768, height_px: 1024 },
          { label: 'mobile', width_px: 390, height_px: 844 },
        ];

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
    severity: 'major',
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

const report = {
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

fs.writeFileSync(outPath, JSON.stringify(report, null, 2));
if (!passed) {
  process.exit(1);
}
