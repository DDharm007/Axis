"use strict";
const KEY = "prism.v05.armA";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

const DAILY = [118000,121400,119800,124600,128900,127300,131800,130200,134900,138100,136400,141200,139800,143600,147900,146100,150800,154200,152600,157400,159900,158300,162700,166100,164400,169200,171800,170400,175300,178600];
const FUNNEL = [
  { step: "Visit", count: 125400 },
  { step: "Signup", count: 18620 },
  { step: "Activate", count: 9240 },
  { step: "Purchase", count: 4760 }
];
const PLATFORMS = [
  { name: "Desktop", users: 61200, conv: 4.4 },
  { name: "Mobile", users: 49800, conv: 3.1 },
  { name: "Tablet", users: 14400, conv: 3.6 }
];
const COHORTS = [
  { week: "Nov 3", counts: [1000, 618, 486, 412, 377, 349] },
  { week: "Nov 10", counts: [1040, 641, 502, 438, 401, 372] },
  { week: "Nov 17", counts: [1120, 689, 540, 467, 429, 0] },
  { week: "Nov 24", counts: [980, 601, 470, 398, 0, 0] },
  { week: "Dec 1", counts: [1080, 663, 519, 0, 0, 0] },
  { week: "Dec 8", counts: [1150, 706, 0, 0, 0, 0] }
];
const SEED_SEGMENTS = [
  { id: "s1", name: "Power users", def: "sessions >= 20 in 30d", users: 18420, conv: 6.2, trend: 2.4 },
  { id: "s2", name: "Trial — EU", def: "plan = trial AND region = eu", users: 9610, conv: 3.4, trend: 1.1 },
  { id: "s3", name: "Mobile checkout", def: "platform = mobile AND event = purchase", users: 4820, conv: 2.8, trend: -0.6 },
  { id: "s4", name: "Invited teams", def: "source = invite AND seats >= 3", users: 3140, conv: 7.9, trend: 3.2 }
];

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) { return null; }
}
function save(state) { localStorage.setItem(KEY, JSON.stringify(state)); }

let state = load() || { segments: SEED_SEGMENTS.slice(), range: 30 };
let searchTerm = "";
let route = "#/overview";
let dialogRestore = null;

const nf = new Intl.NumberFormat("en-US");

function toast(msg) {
  const el = $("#appStatus");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toast.t);
  toast.t = setTimeout(() => el.classList.remove("show"), 1900);
}

function rangeDays() { return state.range; }
function slice() { return DAILY.slice(-rangeDays()); }

function sparkline(values, w, h) {
  const min = Math.min(...values), max = Math.max(...values);
  const pad = 6;
  const pts = values.map((v, i) => {
    const x = pad + (i / (values.length - 1)) * (w - pad * 2);
    const y = h - pad - ((v - min) / (max - min || 1)) * (h - pad * 2);
    return [x, y];
  });
  const d = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ");
  const area = `${d} L${pts[pts.length - 1][0].toFixed(1)} ${h - pad} L${pts[0][0].toFixed(1)} ${h - pad} Z`;
  return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Active users trend">
    <path d="${area}" fill="#0f766e" opacity=".1"></path>
    <path d="${d}" fill="none" stroke="#0f766e" stroke-width="2"></path>
  </svg>`;
}

function funnelBars() {
  const top = FUNNEL[0].count;
  return FUNNEL.map(f => {
    const pct = (f.count / top) * 100;
    return `<div class="fstep"><span>${f.step}</span><span class="bar"><i style="width:${pct.toFixed(1)}%"></i></span><span class="num">${nf.format(f.count)}</span></div>`;
  }).join("");
}

function funnelTable() {
  return `<div class="table-wrap"><table><thead><tr><th>Step</th><th class="num">Users</th><th class="num">Step conv.</th><th class="num">Of visit</th></tr></thead><tbody>${
    FUNNEL.map((f, i) => {
      const prev = i ? FUNNEL[i - 1].count : f.count;
      return `<tr><td>${f.step}</td><td class="num">${nf.format(f.count)}</td><td class="num">${(i ? (f.count / prev) * 100 : 100).toFixed(1)}%</td><td class="num">${((f.count / FUNNEL[0].count) * 100).toFixed(1)}%</td></tr>`;
    }).join("")
  }</tbody></table></div>`;
}

function retentionCell(count, base) {
  if (!count) return `<td style="background:#f3f2ee;color:#9aa0a6">—</td>`;
  const pct = (count / base) * 100;
  const bands = [
    [62, "#0f766e", "#ffffff"],
    [46, "#4f9d96", "#0b2b29"],
    [36, "#7db8b2", "#0b2b29"],
    [25, "#a5cfca", "#0b2b29"],
    [13, "#c6e0dd", "#123d3a"],
    [0, "#e3efee", "#123d3a"]
  ];
  const band = bands.find(b => pct >= b[0]);
  return `<td style="background:${band[1]};color:${band[2]}">${pct.toFixed(0)}%</td>`;
}

function heatmap() {
  const head = `<tr><th>Cohort</th>${[0,1,2,3,4,5].map(w => `<th>W${w}</th>`).join("")}</tr>`;
  const rows = COHORTS.map(c => `<tr><th>${c.week}</th>${c.counts.map(n => retentionCell(n, c.counts[0])).join("")}</tr>`).join("");
  return `<div class="table-wrap"><table class="heat"><thead>${head}</thead><tbody>${rows}</tbody></table></div>`;
}

function retentionCurve() {
  const w = 560, h = 150, pad = 26;
  const avg = [0,1,2,3,4,5].map(wk => {
    const vals = COHORTS.map(c => c.counts[wk] ? c.counts[wk] / c.counts[0] : null).filter(v => v !== null);
    return vals.length ? (vals.reduce((a, b) => a + b, 0) / vals.length) * 100 : 0;
  });
  const pts = avg.map((v, i) => {
    const x = pad + (i / 5) * (w - pad * 2);
    const y = h - pad - (v / 100) * (h - pad * 2);
    return [x, y, v];
  });
  const grid = [0, 25, 50, 75, 100].map(p => {
    const y = h - pad - (p / 100) * (h - pad * 2);
    return `<line x1="${pad}" y1="${y.toFixed(1)}" x2="${w - pad}" y2="${y.toFixed(1)}" stroke="#e0ded7"></line><text x="4" y="${(y + 3).toFixed(1)}" font-size="9" fill="#5f666d">${p}%</text>`;
  }).join("");
  const d = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ");
  const labels = pts.map((p, i) => `<text x="${p[0].toFixed(1)}" y="${h - 8}" font-size="9" fill="#5f666d" text-anchor="middle">W${i}</text>`).join("");
  return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Average retention by week">${grid}<path d="${d}" fill="none" stroke="#0f766e" stroke-width="2"></path>${pts.map(p => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.5" fill="#0f766e"></circle>`).join("")}${labels}</svg>`;
}

function filteredSegments() {
  const t = searchTerm.trim().toLowerCase();
  return state.segments.filter(s => !t || (s.name + " " + s.def).toLowerCase().includes(t));
}

function renderOverview() {
  const values = slice();
  const active = Math.round(values.reduce((a, b) => a + b, 0) / values.length);
  const events = values.reduce((a, b) => a + b, 0) * 7;
  const segs = filteredSegments();
  return `
    <div class="head">
      <div><h1>Overview</h1><p class="sub">${rangeDays()}-day view · product analytics across all segments</p></div>
      <div class="range"><label for="rangeSelect">Range</label>
        <select id="rangeSelect">
          <option value="7"${state.range === 7 ? " selected" : ""}>Last 7 days</option>
          <option value="14"${state.range === 14 ? " selected" : ""}>Last 14 days</option>
          <option value="30"${state.range === 30 ? " selected" : ""}>Last 30 days</option>
        </select>
      </div>
    </div>
    <section class="kpis" aria-label="Key metrics">
      <div class="card kpi"><span class="lab">Active users</span><div class="val">${nf.format(active)}</div><div class="delta">+4.8% vs prior period</div></div>
      <div class="card kpi"><span class="lab">Conversion</span><div class="val">3.8%</div><div class="delta">+0.3 pts</div></div>
      <div class="card kpi"><span class="lab">Median session</span><div class="val">7m 12s</div><div class="delta down">-0.4% vs prior</div></div>
      <div class="card kpi"><span class="lab">Events</span><div class="val">${(events / 1000000).toFixed(2)}M</div><div class="delta">+6.1% vs prior</div></div>
    </section>
    <div class="two">
      <section class="card"><h2>Active users <span>daily, ${rangeDays()}d</span></h2>${sparkline(values, 560, 170)}</section>
      <section class="card"><h2>Funnel <span>visit → purchase</span></h2><div class="funnel">${funnelBars()}</div></section>
    </div>
    <section class="card">
      <div class="toolbar"><h2>Segments <span>${segs.length} shown</span></h2><button id="primaryAction" class="btn primary">New segment</button></div>
      <div class="table-wrap"><table><thead><tr><th>Name</th><th>Definition</th><th class="num">Users</th><th class="num">Conv.</th><th class="num">Trend</th></tr></thead><tbody>
        ${segs.length ? segs.map(s => `<tr data-item><td><strong>${s.name}</strong></td><td>${s.def}</td><td class="num">${nf.format(s.users)}</td><td class="num">${s.conv.toFixed(1)}%</td><td class="num"><span class="pill ${s.trend < 0 ? "neg" : ""}">${s.trend > 0 ? "+" : ""}${s.trend.toFixed(1)}</span></td></tr>`).join("") : `<tr><td colspan="5" class="empty">No segments match “${searchTerm}”.</td></tr>`}
      </tbody></table></div>
    </section>`;
}

function renderFunnels() {
  return `
    <div class="head"><div><h1>Funnels</h1><p class="sub">Signup funnel · last 30 days · all platforms</p></div></div>
    <div class="two">
      <section class="card"><h2>Funnel steps <span>absolute</span></h2><div class="funnel">${funnelBars()}</div></section>
      <section class="card"><h2>Step conversion</h2>${funnelTable()}</section>
    </div>
    <section class="card"><h2>By platform</h2>
      <div class="table-wrap"><table><thead><tr><th>Platform</th><th class="num">Users</th><th class="num">Conversion</th><th class="num">Share</th></tr></thead><tbody>
        ${PLATFORMS.map(p => `<tr data-item><td>${p.name}</td><td class="num">${nf.format(p.users)}</td><td class="num">${p.conv.toFixed(1)}%</td><td class="num">${((p.users / 125400) * 100).toFixed(1)}%</td></tr>`).join("")}
      </tbody></table></div>
    </section>`;
}

function renderRetention() {
  return `
    <div class="head"><div><h1>Retention</h1><p class="sub">Weekly cohorts · share of users returning by week</p></div></div>
    <div class="two">
      <section class="card"><h2>Cohort retention</h2>${heatmap()}<p class="legend">Darker cells indicate higher retention. Dash = week not elapsed.</p></section>
      <section class="card"><h2>Average curve</h2>${retentionCurve()}</section>
    </div>
    <section class="card"><h2>Breakdown</h2>
      <div class="table-wrap"><table><thead><tr><th>Cohort</th><th class="num">Size</th><th class="num">W1</th><th class="num">W4</th></tr></thead><tbody>
        ${COHORTS.map(c => `<tr data-item><td>${c.week}</td><td class="num">${nf.format(c.counts[0])}</td><td class="num">${(c.counts[1] / c.counts[0] * 100).toFixed(0)}%</td><td class="num">${c.counts[4] ? (c.counts[4] / c.counts[0] * 100).toFixed(0) + "%" : "—"}</td></tr>`).join("")}
      </tbody></table></div>
    </section>`;
}

function render() {
  closeDrawer();
  const main = $("#appMain");
  if (route === "#/funnels") main.innerHTML = renderFunnels();
  else if (route === "#/retention") main.innerHTML = renderRetention();
  else main.innerHTML = renderOverview();

  $$(".nav a").forEach(a => {
    const active = a.getAttribute("href") === route;
    a.classList.toggle("active", active);
    if (active) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  });

  const r = $("#rangeSelect");
  if (r) r.addEventListener("change", e => { state.range = Number(e.target.value); save(state); render(); });
  const p = $("#primaryAction");
  if (p) p.addEventListener("click", openDialog);
  const s = $("#globalSearch");
  if (s) s.value = searchTerm;
}

function openDialog() {
  dialogRestore = document.activeElement;
  const d = $("#appDialog");
  d.hidden = false;
  $("#segName").value = "";
  $("#segDef").value = "";
  $("#segName").focus();
}
function closeDialog() {
  $("#appDialog").hidden = true;
  if (dialogRestore) dialogRestore.focus();
}

function openDrawer() {
  $("#navDrawer").classList.add("open");
  $("#navToggle").setAttribute("aria-expanded", "true");
}
function closeDrawer() {
  $("#navDrawer").classList.remove("open");
  $("#navToggle").setAttribute("aria-expanded", "false");
}

$("#navToggle").addEventListener("click", () => {
  $("#navDrawer").classList.contains("open") ? closeDrawer() : openDrawer();
});

$("#globalSearch").addEventListener("input", e => {
  searchTerm = e.target.value;
  if (route !== "#/overview") { location.hash = "#/overview"; }
  else render();
});

$("#appForm").addEventListener("submit", e => {
  e.preventDefault();
  const title = $("#segName").value.trim();
  if (title.length < 3) { $("#segName").focus(); return; }
  const def = $("#segDef").value.trim() || "custom definition";
  state.segments.unshift({ id: "s" + Date.now(), name: title, def, users: 0, conv: 0, trend: 0 });
  save(state);
  closeDialog();
  render();
  toast("Segment “" + title + "” created");
});

$("#cancelDialog").addEventListener("click", closeDialog);
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && !$("#appDialog").hidden) closeDialog();
});
$("#appDialog").addEventListener("click", e => { if (e.target.id === "appDialog") closeDialog(); });

window.addEventListener("hashchange", () => {
  route = location.hash || "#/overview";
  render();
});

route = location.hash || "#/overview";
render();
