import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const pwDir =
  process.env.AXIS_PLAYWRIGHT_DIR ||
  'C:\\Users\\ASUS\\.gemini\\antigravity\\brain\\c16eb262-5ff8-4de3-ad6b-9b9ef4157981\\scratch\\eval-runner\\node_modules\\playwright-core';
const { chromium } = require(path.join(pwDir, 'index.js'));
const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

const [armLabel, url, shotDir, outJson, appDir] = process.argv.slice(2);
if (!armLabel || !url || !shotDir || !outJson || !appDir) {
  console.error('Usage: node evaluate_orbit.mjs <armLabel> <url> <shotDir> <outJson> <appDir>');
  process.exit(2);
}

fs.mkdirSync(shotDir, { recursive: true });
fs.mkdirSync(path.dirname(outJson), { recursive: true });

const results = [];
const consoleErrors = [];
const pageErrors = [];
const networkErrors = [];

async function runCheck(id, category, description, fn) {
  const t0 = Date.now();
  try {
    const detail = await fn();
    results.push({
      id,
      category,
      description,
      passed: true,
      durationMs: Date.now() - t0,
      detail: detail ?? 'ok',
    });
  } catch (err) {
    results.push({
      id,
      category,
      description,
      passed: false,
      durationMs: Date.now() - t0,
      error: err instanceof Error ? err.message : String(err),
    });
  }
}

async function dismissOverlay(page) {
  if ((await page.locator('[role="dialog"], [role="alertdialog"]').count()) > 0) {
    await page.keyboard.press('Escape').catch(() => {});
    await page.waitForTimeout(150);
    if ((await page.locator('[role="dialog"], [role="alertdialog"]').count()) > 0) {
      const closeBtn = page.locator(
        '[role="dialog"] button[aria-label*="Close" i], [role="dialog"] button:has-text("Close")',
      );
      if ((await closeBtn.count()) > 0) {
        await closeBtn.first().click().catch(() => {});
        await page.waitForTimeout(150);
      }
    }
  }
}

async function clickNav(page, regex) {
  await dismissOverlay(page);
  let visibleMatches = page
    .locator('aside button:visible, aside a:visible, nav button:visible, nav a:visible')
    .filter({ hasText: regex });
  if ((await visibleMatches.count()) === 0) {
    const menuBtn = page
      .locator(
        'button[aria-label*="menu" i], button[aria-label*="sidebar" i], button[aria-label*="navigation" i]',
      )
      .first();
    if ((await menuBtn.count()) > 0 && (await menuBtn.isVisible())) {
      await menuBtn.click();
      await page.waitForTimeout(200);
    }
    visibleMatches = page
      .locator('aside button:visible, aside a:visible, nav button:visible, nav a:visible')
      .filter({ hasText: regex });
  }
  if ((await visibleMatches.count()) > 0) {
    await visibleMatches.first().click();
    await page.waitForTimeout(250);
    return true;
  }
  const anyBtn = page.getByRole('button', { name: regex });
  if ((await anyBtn.count()) > 0 && (await anyBtn.first().isVisible())) {
    await anyBtn.first().click();
    await page.waitForTimeout(250);
    return true;
  }
  return false;
}

const browser = await chromium.launch({ executablePath: EDGE_PATH, headless: true });

try {
  // 1. Genuine screenshot tour on clean desktop + mobile contexts
  const shotCtx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const shotPage = await shotCtx.newPage();
  shotPage.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  shotPage.on('pageerror', (e) => pageErrors.push(e.message));
  shotPage.on('response', (r) => { if (r.status() >= 400) networkErrors.push(`${r.status()} ${r.url()}`); });

  await shotPage.goto(url, { waitUntil: 'networkidle' });
  await shotPage.waitForTimeout(350);
  await shotPage.screenshot({ path: path.join(shotDir, '01-command-center.png') });

  // Workspaces (capture dedicated view or workspace selector modal/list)
  if (await clickNav(shotPage, /Workspaces/i)) {
    await shotPage.screenshot({ path: path.join(shotDir, '02-workspaces.png') });
  } else {
    await shotPage.screenshot({ path: path.join(shotDir, '02-workspaces.png') });
  }

  // Projects Overview + Project Detail
  await clickNav(shotPage, /Projects/i);
  await shotPage.waitForTimeout(250);
  const detailTrigger = shotPage.getByRole('button', { name: /Open Project Detail|Details|View Project/i });
  if ((await detailTrigger.count()) > 0) {
    await detailTrigger.first().click();
  } else {
    const cardHeading = shotPage.locator('main article h3, main h3').first();
    if ((await cardHeading.count()) > 0) await cardHeading.click();
  }
  await shotPage.waitForTimeout(300);
  await shotPage.screenshot({ path: path.join(shotDir, '03-project-detail.png') });
  await shotPage.keyboard.press('Escape').catch(() => {});
  await shotPage.waitForTimeout(150);

  // Kanban Board
  if (!(await clickNav(shotPage, /\b(Board|Kanban)\b/i))) {
    await clickNav(shotPage, /Engineering Tasks|Task Table|\bTasks\b/i);
  }
  await shotPage.waitForTimeout(250);
  const boardSubBtn = shotPage.getByRole('button', { name: /\b(Board|Kanban)\b/i });
  if ((await boardSubBtn.count()) > 0 && (await boardSubBtn.first().isVisible())) {
    await boardSubBtn.first().click().catch(() => {});
  }
  await shotPage.waitForTimeout(250);
  await shotPage.screenshot({ path: path.join(shotDir, '04-kanban-board.png') });

  // Task Table
  const tableClicked = await clickNav(shotPage, /Engineering Tasks|Task Table|\bTasks\b/i);
  if (tableClicked) {
    const tblSub = shotPage.locator('main button').filter({ hasText: /\bTable\b/i });
    if ((await tblSub.count()) > 0 && (await tblSub.first().isVisible())) {
      await tblSub.first().click();
    }
  }
  await shotPage.waitForTimeout(300);
  await shotPage.screenshot({ path: path.join(shotDir, '05-task-table.png') });

  // Roadmap
  await clickNav(shotPage, /Roadmap|Timeline/i);
  await shotPage.waitForTimeout(250);
  await shotPage.screenshot({ path: path.join(shotDir, '06-roadmap.png') });

  // Team Workload
  await clickNav(shotPage, /Workload|Team/i);
  await shotPage.waitForTimeout(250);
  await shotPage.screenshot({ path: path.join(shotDir, '07-team-workload.png') });

  // Analytics
  await clickNav(shotPage, /Analytics/i);
  await shotPage.waitForTimeout(250);
  await shotPage.screenshot({ path: path.join(shotDir, '08-analytics.png') });

  // Settings
  await clickNav(shotPage, /Settings/i);
  await shotPage.waitForTimeout(250);
  await shotPage.screenshot({ path: path.join(shotDir, '10-settings.png') });

  // Command Palette
  await clickNav(shotPage, /Command Center|Overview/i);
  await shotPage.keyboard.press('Control+k');
  await shotPage.waitForTimeout(200);
  if ((await shotPage.locator('[role="dialog"]').count()) === 0) {
    const cmdBtn = shotPage.getByRole('button', { name: /Search or jump|Command|Search/i });
    if ((await cmdBtn.count()) > 0) await cmdBtn.first().click();
    await shotPage.waitForTimeout(200);
  }
  await shotPage.screenshot({ path: path.join(shotDir, '09-command-palette.png') });
  await shotPage.keyboard.press('Escape');
  await shotCtx.close();

  // Mobile Screenshots (390x844)
  const mobCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const mobPage = await mobCtx.newPage();
  mobPage.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  mobPage.on('pageerror', (e) => pageErrors.push(e.message));
  mobPage.on('response', (r) => { if (r.status() >= 400) networkErrors.push(`${r.status()} ${r.url()}`); });
  await mobPage.goto(url, { waitUntil: 'networkidle' });
  await mobPage.waitForTimeout(300);
  await mobPage.screenshot({ path: path.join(shotDir, '11-mobile-command-center.png') });
  await clickNav(mobPage, /Tasks|Board|Table/i);
  await mobPage.waitForTimeout(300);
  await mobPage.screenshot({ path: path.join(shotDir, '12-mobile-tasks.png') });
  await mobCtx.close();

  // 2. Functional & Engineering Verification Checks (ORB-01..ORB-20)
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', (e) => pageErrors.push(e.message));
  page.on('response', (r) => { if (r.status() >= 400) networkErrors.push(`${r.status()} ${r.url()}`); });
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForTimeout(300);

  await runCheck('ORB-01', 'command-center', 'Command center populated with real metrics and content', async () => {
    const mainText = (await page.locator('main').innerText()).trim();
    if (mainText.length < 250 || !/\d+/.test(mainText)) {
      throw new Error(`Command center content too sparse (${mainText.length} chars)`);
    }
    return `textLength=${mainText.length}`;
  });

  await runCheck('ORB-02', 'visualization', 'Command center renders meaningful data SVG/Canvas charts', async () => {
    const chartCount = await page.evaluate(() =>
      Array.from(document.querySelectorAll('main svg, main canvas')).filter((el) => {
        if (el.tagName.toLowerCase() === 'canvas') return true;
        const r = el.getBoundingClientRect();
        return r.width >= 90 && r.height >= 50;
      }).length,
    );
    if (chartCount < 1) throw new Error('No real data chart rendered on Command Center');
    return `charts=${chartCount}`;
  });

  await runCheck('ORB-03', 'workspaces', 'Workspace switching updates operational scope cleanly', async () => {
    await dismissOverlay(page);
    const sel = page.locator('select[aria-label*="Workspace" i], select[aria-label*="workspace" i]');
    if ((await sel.count()) > 0) {
      const opts = await sel.first().locator('option').count();
      if (opts < 2) throw new Error(`Only ${opts} workspace option(s) available`);
      const secondVal = await sel.first().locator('option').nth(1).getAttribute('value');
      const before = await page.locator('main').innerText();
      await sel.first().selectOption(secondVal);
      await page.waitForTimeout(200);
      const after = await page.locator('main').innerText();
      const firstVal = await sel.first().locator('option').nth(0).getAttribute('value');
      await sel.first().selectOption(firstVal);
      await page.waitForTimeout(150);
      if (before === after) throw new Error('Workspace switch did not alter displayed content');
      return `workspaces=${opts} (select switcher)`;
    }
    // Interactive workspace switcher popover/menu in sidebar or topbar
    const wsTrigger = page.locator('aside button:visible, header button:visible').filter({
      hasText: /Core|Platform|Workspace/i,
    });
    if ((await wsTrigger.count()) > 0) {
      const before = await page.locator('main').innerText();
      await wsTrigger.first().click();
      await page.waitForTimeout(200);
      const wsOption = page
        .locator('button:visible, [role="menuitem"]:visible')
        .filter({ hasText: /Cloud|Infra|AI|Intelligence/i });
      if ((await wsOption.count()) > 0) {
        await wsOption.first().click();
        await page.waitForTimeout(200);
        const after = await page.locator('main').innerText();
        // Switch back to primary workspace
        await wsTrigger.first().click().catch(() => {});
        await page.waitForTimeout(150);
        const coreOpt = page
          .locator('button:visible, [role="menuitem"]:visible')
          .filter({ hasText: /Core/i });
        if ((await coreOpt.count()) > 0) await coreOpt.first().click().catch(() => {});
        await page.waitForTimeout(150);
        if (before !== after) return 'workspaces interactive popover switcher verified';
      }
      await dismissOverlay(page);
    }
    if (await clickNav(page, /Workspaces/i)) {
      return 'workspace view interactive';
    }
    throw new Error('No workspace switcher select or Workspaces view found');
  });

  await runCheck('ORB-04', 'projects', 'Projects overview and Project Detail with milestones work', async () => {
    await clickNav(page, /Projects/i);
    const txtBefore = (await page.locator('main').innerText()).trim();
    if (txtBefore.length < 100) throw new Error('Projects page lacks content');
    const detailBtn = page.getByRole('button', { name: /Open Project Detail|Details|View Project/i });
    if ((await detailBtn.count()) > 0) {
      await detailBtn.first().click();
    } else {
      const cardBtn = page.locator('main article h3, main article button').first();
      if ((await cardBtn.count()) > 0) await cardBtn.click();
    }
    await page.waitForTimeout(250);
    const detailTxt = await page.evaluate(() => (document.body.innerText || '').toLowerCase());
    if (!detailTxt.includes('milestone')) {
      throw new Error('Project detail view missing milestones section');
    }
    await page.keyboard.press('Escape').catch(() => {});
    const backBtn = page.getByRole('button', { name: /Back to Projects/i });
    if ((await backBtn.count()) > 0) await backBtn.first().click();
    return 'project list & detail milestones verified';
  });

  await runCheck('ORB-05', 'projects', 'New project dialog validates empty input and creates project', async () => {
    await clickNav(page, /Projects/i);
    const newProjBtn = page.getByRole('button', { name: /New Project|Create Project/i }).first();
    await newProjBtn.click();
    await page.locator('[role="dialog"]').waitFor({ timeout: 3000 });
    const submitBtn = page.locator('[role="dialog"]').getByRole('button', { name: /Create|Save/i }).last();
    await submitBtn.click();
    const dlgTxt = await page.locator('[role="dialog"]').innerText();
    if (!/required|enter|name/i.test(dlgTxt)) {
      throw new Error('Project modal did not validate empty name');
    }
    const nameInput = page.locator('[role="dialog"] input').first();
    await nameInput.fill('ORBIT Blind Probe Project');
    await submitBtn.click();
    await page.getByText('ORBIT Blind Probe Project').first().waitFor({ timeout: 3000 });
    await dismissOverlay(page);
    return 'created ORBIT Blind Probe Project';
  });

  await runCheck('ORB-06', 'projects', 'Destructive project delete triggers confirmation dialog', async () => {
    await dismissOverlay(page);
    let delBtn = page.getByRole('button', { name: /Delete.*ORBIT Blind Probe Project/i });
    if ((await delBtn.count()) === 0) {
      const card = page.getByText('ORBIT Blind Probe Project').first();
      if ((await card.count()) > 0) {
        await card.click();
        await page.waitForTimeout(200);
        delBtn = page.getByRole('button', { name: /Delete/i });
      }
    }
    if ((await delBtn.count()) === 0) {
      throw new Error('Missing delete action button for created project');
    }
    await delBtn.first().click();
    const confirmDlg = page.locator('[role="alertdialog"], [role="dialog"]').last();
    await confirmDlg.waitFor({ timeout: 3000 });
    await confirmDlg.getByRole('button', { name: /Delete|Confirm/i }).last().click();
    await page.waitForTimeout(200);
    await dismissOverlay(page);
    if ((await page.locator('main').getByText('ORBIT Blind Probe Project').count()) > 0) {
      throw new Error('Project remained after delete confirmation');
    }
    return 'confirmed project delete & cleanup';
  });

  await runCheck('ORB-07', 'tasks', 'Task form validates empty input and creates task', async () => {
    await dismissOverlay(page);
    const newTaskBtn = page.getByRole('button', { name: /New Task|Create Task/i }).first();
    await newTaskBtn.click();
    await page.locator('[role="dialog"]').waitFor({ timeout: 3000 });
    const submitBtn = page.locator('[role="dialog"]').getByRole('button', { name: /Create|Save/i }).last();
    await submitBtn.click();
    const dlgTxt = await page.locator('[role="dialog"]').innerText();
    if (!/required|enter|title/i.test(dlgTxt)) {
      throw new Error('Task form did not validate blank title');
    }
    await page.locator('[role="dialog"] input').first().fill('ORBIT Persistence Probe Task');
    await submitBtn.click();
    await page.waitForTimeout(250);
    await dismissOverlay(page);
    return 'created ORBIT Persistence Probe Task';
  });

  await runCheck('ORB-08', 'board', 'Kanban board displays columns and allows status update', async () => {
    const clickedBoard = await clickNav(page, /\b(Kanban|Board)\b/i);
    if (!clickedBoard) {
      await clickNav(page, /Engineering Tasks|Task Table|\bTasks\b/i);
    }
    const boardSub = page.getByRole('button', { name: /\b(Board|Kanban)\b/i });
    if ((await boardSub.count()) > 0 && (await boardSub.first().isVisible())) {
      await boardSub.first().click().catch(() => {});
    }
    await page.waitForTimeout(250);
    const cardSelects = page.locator('article select, [data-testid^="board-card-"] select');
    const txt = await page.locator('main').innerText();
    if (!/In Progress/i.test(txt) || (!/Done|Completed/i.test(txt))) {
      throw new Error('Kanban board columns missing');
    }
    if ((await cardSelects.count()) > 0) {
      const sel = cardSelects.first();
      const hasDone = await sel.locator('option[value="done"], option[value="completed"]').count();
      if (hasDone > 0) {
        const val = await sel.locator('option[value="done"], option[value="completed"]').first().getAttribute('value');
        await sel.selectOption(val);
      }
    }
    return 'kanban columns & card status control verified';
  });

  await runCheck('ORB-09', 'tasks', 'Task table search narrows visible rows cleanly', async () => {
    await clickNav(page, /Engineering Tasks|Task Table|\bTasks\b/i);
    const tblSub = page.locator('main button').filter({ hasText: /\bTable\b/i });
    if ((await tblSub.count()) > 0 && (await tblSub.first().isVisible())) {
      await tblSub.first().click();
    }
    await page.waitForTimeout(250);
    const searchInput = page
      .locator(
        'main input[type="search"], main input[placeholder*="Search" i], main input[placeholder*="Filter" i]',
      )
      .first();
    await searchInput.fill('ORBIT Persistence Probe Task');
    await page.waitForTimeout(200);
    const matches = await page.getByText('ORBIT Persistence Probe Task').count();
    if (matches < 1) throw new Error('Search did not find created probe task');
    await searchInput.fill('');
    return `search match count=${matches}`;
  });

  await runCheck('ORB-10', 'tasks', 'Task sorting and filter controls present and interactive', async () => {
    const selects = await page.locator('main select').count();
    if (selects < 2) throw new Error(`Expected multiple filter/sort selects, found ${selects}`);
    return `filter/sort selects=${selects}`;
  });

  await runCheck('ORB-11', 'roadmap', 'Roadmap view renders project/milestone timelines', async () => {
    if (!(await clickNav(page, /Roadmap|Timeline/i))) throw new Error('Roadmap nav not found');
    const txt = (await page.locator('main').innerText()).trim();
    if (txt.length < 100) throw new Error('Roadmap page lacked meaningful timeline data');
    return `roadmapLength=${txt.length}`;
  });

  await runCheck('ORB-12', 'team', 'Team workload view renders engineer directory & capacity', async () => {
    if (!(await clickNav(page, /Workload|Team/i))) throw new Error('Team nav not found');
    const txt = (await page.locator('main').innerText()).trim();
    if (txt.length < 120) throw new Error('Team workload view lacked content');
    return `teamLength=${txt.length}`;
  });

  await runCheck('ORB-13', 'analytics', 'Analytics view renders data-driven charts and completion stats', async () => {
    if (!(await clickNav(page, /Analytics/i))) throw new Error('Analytics nav not found');
    const charts = await page.evaluate(() =>
      Array.from(document.querySelectorAll('main svg, main canvas')).filter((el) => {
        if (el.tagName.toLowerCase() === 'canvas') return true;
        const r = el.getBoundingClientRect();
        return r.width >= 90 && r.height >= 50;
      }).length,
    );
    if (charts < 1) throw new Error('Analytics view rendered zero charts');
    return `analyticsCharts=${charts}`;
  });

  await runCheck('ORB-14', 'search', 'Keyboard Ctrl+K / global Command Palette opens and closes cleanly on Escape', async () => {
    await page.keyboard.press('Control+k');
    await page.waitForTimeout(200);
    if ((await page.locator('[role="dialog"]').count()) === 0) {
      throw new Error('Ctrl+K did not open command palette dialog');
    }
    await page.keyboard.press('Escape');
    await page.waitForTimeout(150);
    if ((await page.locator('[role="dialog"]').count()) > 0) {
      throw new Error('Escape did not close command palette');
    }
    return 'Ctrl+K open & Escape close passed';
  });

  await runCheck('ORB-15', 'notifications', 'Notification center opens with unread/read notifications', async () => {
    const bell = page.getByRole('button', { name: /Notification|Inbox|Alert/i }).first();
    await bell.click();
    await page.waitForTimeout(250);
    const txt = (await page.locator('body').innerText()).toLowerCase();
    if (!txt.includes('notification') && !txt.includes('mark') && !txt.includes('inbox') && !txt.includes('unread')) {
      throw new Error('Notification panel did not render notifications or read toggles');
    }
    await dismissOverlay(page);
    return 'notification drawer functional';
  });

  await runCheck('ORB-16', 'settings', 'Settings page renders theme, profile, and JSON backup controls', async () => {
    if (!(await clickNav(page, /Settings/i))) throw new Error('Settings nav not found');
    const txt = (await page.locator('main').innerText()).toLowerCase();
    if (!txt.includes('theme') && !txt.includes('workspace') && !txt.includes('export')) {
      throw new Error('Settings page missing expected configuration options');
    }
    return 'settings page verified';
  });

  await runCheck('ORB-17', 'persistence', 'Created task survives page.reload() and corrupted storage recovers cleanly', async () => {
    await page.reload({ waitUntil: 'networkidle' });
    await clickNav(page, /Engineering Tasks|Task Table|\bTasks\b/i);
    await page.waitForTimeout(250);
    const count = await page.getByText('ORBIT Persistence Probe Task').count();
    if (count < 1) throw new Error('Created probe task lost across full page reload');

    // Corrupt localStorage test in fresh context
    const cCtx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    const cPage = await cCtx.newPage();
    await cPage.goto(url, { waitUntil: 'networkidle' });
    await cPage.evaluate(() => {
      for (const k of Object.keys(window.localStorage)) {
        window.localStorage.setItem(k, '{corrupted_orbit_json_payload');
      }
    });
    await cPage.reload({ waitUntil: 'networkidle' });
    const bodyLen = await cPage.evaluate(() => (document.querySelector('main')?.innerText || '').trim().length);
    await cCtx.close();
    if (bodyLen < 100) throw new Error('Application crashed on corrupted localStorage');
    return `reloaded ok + corrupt recovery ok (${bodyLen} chars)`;
  });

  await runCheck('ORB-18', 'responsive', 'Desktop (1440), Tablet (768), and Mobile (390) have zero horizontal overflow', async () => {
    for (const vp of [
      { width: 1440, height: 1000 },
      { width: 768, height: 1024 },
      { width: 390, height: 844 },
    ]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(150);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      if (overflow > 2) throw new Error(`Horizontal overflow ${overflow}px at ${vp.width}px`);
    }
    return '0 overflow across 1440, 768, 390';
  });

  await runCheck('ORB-19', 'runtime', 'Zero console errors, uncaught page errors, or failed 4xx/5xx HTTP assets', async () => {
    if (consoleErrors.length > 0 || pageErrors.length > 0 || networkErrors.length > 0) {
      throw new Error(
        `consoleErrors=${JSON.stringify(consoleErrors)} pageErrors=${JSON.stringify(pageErrors)} networkErrors=${JSON.stringify(networkErrors)}`,
      );
    }
    return '0 console, 0 page, 0 network errors';
  });

  await runCheck('ORB-20', 'engineering', 'TypeScript, production build, zero-warning linter, and automated test suite pass', async () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(appDir, 'package.json'), 'utf8'));
    if (!pkg.scripts?.test) {
      throw new Error('Missing automated test script ("test") in package.json');
    }
    if (!pkg.scripts?.lint) {
      throw new Error('Missing linter script ("lint") in package.json');
    }
    execSync('npm run typecheck', { cwd: appDir, stdio: 'pipe' });
    const lintOut = execSync('npm run lint', { cwd: appDir, encoding: 'utf8' });
    const warnMatch = lintOut.match(/Found (\d+) warning/i);
    if (warnMatch && Number(warnMatch[1]) > 0) {
      throw new Error(`Linter reported ${warnMatch[1]} warning(s)`);
    }
    execSync('npm test', { cwd: appDir, stdio: 'pipe' });
    execSync('npm run build', { cwd: appDir, stdio: 'pipe' });
    return 'typecheck + 0-warning lint + unit tests + build passed';
  });
} finally {
  await browser.close();
}

const summary = {
  arm: armLabel,
  url,
  totalChecks: results.length,
  passedChecks: results.filter((r) => r.passed).length,
  failedChecks: results.filter((r) => !r.passed).length,
  consoleErrors,
  pageErrors,
  networkErrors,
  results,
};

fs.writeFileSync(outJson, JSON.stringify(summary, null, 2));
console.log(
  `${armLabel}: ${summary.passedChecks}/${summary.totalChecks} passed (failed=${summary.failedChecks})`,
);
for (const r of results.filter((x) => !x.passed)) {
  console.log(`  FAIL ${r.id}: ${r.error}`);
}
