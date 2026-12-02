const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));
const KEY = "tide.v05.armC";
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

function toast(msg) {
  const el = $("#appStatus");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toast.t);
  toast.t = setTimeout(() => el.classList.remove("show"), 2100);
}

const SEGMENTS = [
  { name: "Trial · self-serve", users: 18240, conv: "18.4%", delta: "+6.2%" },
  { name: "Trial · sales-led", users: 4210, conv: "31.2%", delta: "+2.9%" },
  { name: "Team plan · seat 5+", users: 9680, conv: "24.8%", delta: "+1.4%" },
  { name: "Legacy · monthly", users: 7330, conv: "9.6%", delta: "-1.1%" }
];
const COHORTS = [
  { week: "Week 45", users: 2140, vals: [100, 62, 48, 39, 33, 29, 26, 24] },
  { week: "Week 46", users: 2480, vals: [100, 64, 51, 42, 35, 31, 27, null] },
  { week: "Week 47", users: 2310, vals: [100, 61, 47, 40, 34, 30, null, null] },
  { week: "Week 48", users: 2680, vals: [100, 66, 52, 44, 37, null, null, null] },
  { week: "Week 49", users: 2905, vals: [100, 68, 55, 46, null, null, null, null] },
  { week: "This week", users: 1120, vals: [100, 69, null, null, null, null, null, null] }
];
const REPORTS = [
  { name: "Trial-to-paid, weekly", owner: "M. Reyes", cadence: "Weekly · Mon 07:00", updated: "2 h ago", state: "live" },
  { name: "Activation funnel by channel", owner: "J. Okonjo", cadence: "Daily · 06:00", updated: "yesterday", state: "live" },
  { name: "Seat expansion index", owner: "You", cadence: "Monthly · 1st", updated: "3 days ago", state: "live" },
  { name: "Churn reasons, verbatim sample", owner: "M. Reyes", cadence: "Weekly · Fri 12:00", updated: "draft", state: "draft" },
  { name: "Legacy plan migration watch", owner: "J. Okonjo", cadence: "Paused", updated: "11 days ago", state: "paused" }
];

let state = { reports: null };
let search = "";
let route = "#/overview";

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "null");
    if (raw && Array.isArray(raw.reports)) { state = raw; return; }
  } catch (e) {}
  state = { reports: REPORTS.map((r) => ({ ...r })) };
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
load();

const hit = (t) => !search || t.toLowerCase().includes(search.toLowerCase());
const head = (crumb, title, accent, lede) => `<div class="head"><div><div class="crumb">workspace / ${crumb}</div><h1>${title} <em>${accent}</em></h1><p class="lede">${lede}</p></div><button id="primaryAction" class="btn solid">New report</button></div>`;

function ribbon() {
  const m = [
    { k: "Weekly active", v: "48,210", d: "+3.8% wk", bars: [40, 46, 44, 52, 58, 54, 62, 66, 61, 70, 74, 78], hot: 11 },
    { k: "Trial → paid", v: "18.4%", d: "+1.6 pts", bars: [30, 34, 32, 38, 41, 39, 44, 47, 45, 50, 52, 55], hot: 11 },
    { k: "Net revenue retention", v: "112%", d: "+2 pts", bars: [55, 54, 58, 57, 60, 62, 61, 64, 66, 65, 68, 70], hot: 11 },
    { k: "Support backlog", v: "284", d: "-12% wk", neg: false, bars: [78, 74, 72, 69, 66, 68, 62, 60, 58, 55, 52, 49], hot: 0 }
  ];
  return `<div class="ribbon" role="group" aria-label="Key metrics">${m.map((x) => `<div class="metric"><div class="k">${x.k}</div><div class="v">${x.v}</div><div class="d${x.neg ? " neg" : ""}">${x.d}</div><div class="spark" aria-hidden="true">${x.bars.map((b, i) => `<i class="${i === x.hot ? "hot" : ""}" style="height:${b}%"></i>`).join("")}</div></div>`).join("")}</div>`;
}

function renderOverview() {
  const segs = SEGMENTS.filter((s) => hit(s.name));
  const steps = [
    { name: "Visited pricing", v: "128,400", pct: 100 },
    { name: "Started trial", v: "59,050", pct: 46 },
    { name: "Activated (2 actions)", v: "35,900", pct: 28 },
    { name: "Trial day 7", v: "24,300", pct: 19 },
    { name: "Paid seat", v: "14,660", pct: 11.4 }
  ];
  return `${head("overview", "Signals for", "steady growth", "Week 49. Activation is up; legacy monthly keeps leaking — watch the last row before it moves the average.")}
    ${ribbon()}
    <div class="grid">
      <div class="col">
        <section class="panel"><div class="panel-h"><h2>Activation funnel</h2><span class="tag">visitors → paid · 28 days</span></div>
          <div class="panel-b"><div class="funnel">${steps.map((s, i) => `<div class="step"><div><div class="lbl"><span>${s.name}</span><span>${s.pct}%</span></div><div class="bar"><i class="${i === steps.length - 1 ? "deep" : ""}" style="width:${s.pct}%"></i></div></div><div class="n">${s.v}<small>${i ? "of previous" : "entry"}</small></div></div>`).join("")}</div>
            <div class="legend"><span><i style="background:var(--mint)"></i>funnel step</span><span><i style="background:var(--pine)"></i>paid conversion</span></div>
          </div>
        </section>
        <section class="panel"><div class="panel-h"><h2>Top segments</h2><span class="tag">${segs.length} shown</span></div>
          <table class="ledger"><thead><tr><th>Segment</th><th class="num">Users</th><th class="num">Conv</th><th class="num">Δ wk</th></tr></thead>
          <tbody>${segs.length ? segs.map((s) => `<tr data-item><td><span class="nm">${esc(s.name)}</span></td><td class="num">${s.users.toLocaleString()}</td><td class="num">${s.conv}</td><td class="num" style="color:${s.delta.startsWith("-") ? "var(--alert)" : "var(--pine)"}">${s.delta}</td></tr>`).join("") : `<tr><td colspan="4"><div class="empty"><b>No segments match</b>Clear the search.</div></td></tr>`}</tbody></table>
        </section>
      </div>
      <aside class="rail">
        <section class="panel"><div class="panel-h"><h2>Desk notes</h2><span class="tag">week 49</span></div><div class="panel-b"><div class="feed">
          <div class="ann"><span class="t">mon 09:12</span><span><b>Sales-led trials</b> convert 31.2% — keep the onboarding checklist gated.</span></div>
          <div class="ann"><span class="t">tue 16:40</span><span>Legacy monthly fell <b>1.1 pts</b>; migration nudge ships Thursday.</span></div>
          <div class="ann"><span class="t">wed 11:05</span><span>Support backlog down to <b>284</b>; two macros retired.</span></div>
          <div class="ann"><span class="t">thu 08:30</span><span>Retention grid refreshed — week 49 cohort still inside the band.</span></div>
        </div></div></section>
        <section class="panel"><div class="panel-h"><h2>Freshness</h2><span class="tag">warehouse</span></div><div class="panel-b jobs">
          <div class="row"><span>events</span><code>12 s ago</code></div>
          <div class="row"><span>subscriptions</span><code>4 min ago</code></div>
          <div class="row"><span>support</span><code>18 min ago</code></div>
        </div></section>
      </aside>
    </div>
    <section class="panel" style="margin-top:18px"><div class="panel-h"><h2>Weekly retention</h2><span class="tag">cohort → week n</span></div>
      <div class="heat-wrap">${heatTable(COHORTS)}</div><p class="scrollhint">Scroll the grid sideways for weeks 5–8.</p>
    </section>`;
}

const band = (v) => v === null ? "b0" : v >= 70 ? "b70" : v >= 45 ? "b45" : v >= 30 ? "b30" : v >= 15 ? "b15" : "b5";

function heatTable(rows) {
  return `<table class="heat"><thead><tr><th>Cohort</th>${Array.from({ length: 8 }, (_, i) => `<th>W${i}</th>`).join("")}</tr></thead><tbody>
    ${rows.map((r) => `<tr><td>${r.week} · ${r.users.toLocaleString()}</td>${r.vals.map((v) => `<td><div class="cell ${band(v)}">${v === null ? "—" : v + "%"}</div></td>`).join("")}</tr>`).join("")}
  </tbody></table>`;
}

function renderRetention() {
  const rows = COHORTS.filter((c) => hit(c.week + " " + c.users));
  return `${head("retention", "Retention, by", "cohort", "Weeks 45–49 hold inside the band. The 8-week edge is where the curve usually breaks.")}
    ${ribbon()}
    <div class="grid">
      <div class="col"><section class="panel"><div class="panel-h"><h2>Cohort grid</h2><span class="tag">${rows.length} shown</span></div>
        <div class="heat-wrap">${rows.length ? heatTable(rows) : `<div class="empty"><b>No cohorts match</b>Clear the search.</div>`}</div>
        <p class="scrollhint">Scroll the grid sideways for weeks 5–8.</p>
      </section></div>
      <aside class="rail">
        <section class="panel"><div class="panel-h"><h2>Read the grid</h2><span class="tag">bands</span></div><div class="panel-b">
          <div class="jobs">
            <div class="row"><span><span class="cell b70" style="display:inline-grid;width:26px;height:18px;margin-right:8px">70</span>≥ 70%</span><code>healthy</code></div>
            <div class="row"><span><span class="cell b45" style="display:inline-grid;width:26px;height:18px;margin-right:8px">45</span>45–69%</span><code>normal</code></div>
            <div class="row"><span><span class="cell b30" style="display:inline-grid;width:26px;height:18px;margin-right:8px">30</span>30–44%</span><code>watch</code></div>
            <div class="row"><span><span class="cell b15" style="display:inline-grid;width:26px;height:18px;margin-right:8px">15</span>15–29%</span><code>weak</code></div>
          </div>
        </div></section>
        <section class="panel"><div class="panel-h"><h2>Cohort notes</h2><span class="tag">latest</span></div><div class="panel-b"><div class="feed">
          <div class="ann"><span class="t">wk 49</span><span><b>68%</b> week-1 retention — best on record, driven by the new checklist.</span></div>
          <div class="ann"><span class="t">wk 48</span><span>Week-4 dip is the seat-pricing experiment; cohorts split evenly.</span></div>
        </div></div></section>
      </aside>
    </div>`;
}

function renderReports() {
  const rows = state.reports.filter((r) => hit(r.name + " " + r.owner + " " + r.cadence));
  return `${head("reports", "Reports on the", "desk", "Scheduled runs for the week. Drafts are visible to owners only; paused runs keep their history.")}
    <div class="grid">
      <div class="col"><section class="panel"><div class="panel-h"><h2>Report ledger</h2><span class="tag">${rows.length} of ${state.reports.length}</span></div>
        <div class="tbl-wrap"><table class="ledger reports-ledger"><thead><tr><th>Report</th><th>Owner</th><th class="num">Last run</th><th class="num">State</th></tr></thead>
        <tbody>${rows.length ? rows.map((r) => `<tr data-item><td><span class="nm">${esc(r.name)}</span><span class="sub">${esc(r.cadence)}</span></td><td>${esc(r.owner)}</td><td class="num">${esc(r.updated)}</td><td class="num"><span class="state ${r.state === "live" ? "" : r.state}">${r.state}</span></td></tr>`).join("") : `<tr><td colspan="4"><div class="empty"><b>No reports match</b>Clear the search or build one.</div></td></tr>`}</tbody></table></div>
      </section></div>
      <aside class="rail">
        <section class="panel"><div class="panel-h"><h2>This week</h2><span class="tag">runs</span></div><div class="panel-b jobs">
          <div class="row"><span>Mon 07:00</span><code>trial-to-paid</code></div>
          <div class="row"><span>Tue 06:00</span><code>activation</code></div>
          <div class="row"><span>Thu 06:00</span><code>activation</code></div>
          <div class="row"><span>Fri 12:00</span><code>churn sample</code></div>
        </div></section>
        <section class="panel"><div class="panel-h"><h2>Warehouse</h2><span class="tag">health</span></div><div class="panel-b jobs">
          <div class="row"><span>events lag</span><code>12 s</code></div>
          <div class="row"><span>dbt models</span><code>all green</code></div>
          <div class="row"><span>cost / day</span><code>$18.40</code></div>
        </div></section>
      </aside>
    </div>`;
}

function render() {
  closeDrawer();
  const main = $("#appMain");
  if (route === "#/retention") main.innerHTML = renderRetention();
  else if (route === "#/reports") main.innerHTML = renderReports();
  else main.innerHTML = renderOverview();

  $$(".nav a, .drawer a").forEach((a) => {
    const on = a.getAttribute("href") === route;
    a.classList.toggle("active", on);
    if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  });
  const p = $("#primaryAction");
  if (p) p.addEventListener("click", openDialog);
}

let returnFocus = null;
function openDialog() {
  returnFocus = document.activeElement;
  $("#appDialog").hidden = false;
  $("#reportTitle").value = "";
  $("#reportTitle").focus();
}
function closeDialog() {
  $("#appDialog").hidden = true;
  if (returnFocus && document.contains(returnFocus)) returnFocus.focus();
}
function trapFocus(e) {
  const f = $$("#appForm input, #appForm select, #appForm button");
  if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}
function openDrawer() { $("#navDrawer").classList.add("open"); $("#navToggle").setAttribute("aria-expanded", "true"); }
function closeDrawer() { $("#navDrawer").classList.remove("open"); $("#navToggle").setAttribute("aria-expanded", "false"); }

$("#navToggle").addEventListener("click", () => $("#navDrawer").classList.contains("open") ? closeDrawer() : openDrawer());
$("#globalSearch").addEventListener("input", (e) => { search = e.target.value; render(); });
$("#cancelDialog").addEventListener("click", closeDialog);
$("#appDialog").addEventListener("click", (e) => { if (e.target.id === "appDialog") closeDialog(); });
$("#appForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = $("#reportTitle").value.trim();
  if (name.length < 3) { $("#reportTitle").focus(); return; }
  const cadence = $("#reportCadence").value;
  const owner = $("#reportOwner").value;
  state.reports.unshift({ name, owner, cadence: `${cadence} · ${cadence === "Daily" ? "06:00" : cadence === "Weekly" ? "Mon 07:00" : "1st 07:00"}`, updated: "just now", state: "draft" });
  save(); closeDialog();
  search = ""; $("#globalSearch").value = "";
  route = "#/reports"; if (location.hash !== route) location.hash = route;
  render();
  toast(`report scheduled — ${name}`);
});
document.addEventListener("keydown", (e) => {
  if ($("#appDialog").hidden) return;
  if (e.key === "Escape") { e.preventDefault(); closeDialog(); }
  else trapFocus(e);
});
window.addEventListener("hashchange", () => { route = location.hash || "#/overview"; render(); });

route = location.hash || "#/overview";
render();
