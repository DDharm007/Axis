"use strict";
const KEY = "prism.v05.armB";
const $ = (s, r = document) => r.querySelector(s);

const SERIES = [104200,107800,106100,110400,112900,111600,115800,118400,116900,120300,123800,122100,125600,128900,127200,131400,134100,132800,136700,139400,137900,141800,144600,143100,147900,150200,148700,152400,155800,154100];
const FUNNEL = [
  { step: "Visit", n: 131900 },
  { step: "Signup", n: 19400 },
  { step: "Activate", n: 9600 },
  { step: "Purchase", n: 4980 }
];
const PLATFORMS = [
  { name: "Desktop", users: 63900, conv: 4.6 },
  { name: "Mobile", users: 52100, conv: 3.2 },
  { name: "Tablet", users: 15900, conv: 3.7 }
];
const COHORTS = [
  { week: "Oct 27", counts: [980, 604, 470, 401, 366, 340] },
  { week: "Nov 3", counts: [1020, 631, 492, 428, 392, 361] },
  { week: "Nov 10", counts: [1090, 672, 524, 455, 416, 0] },
  { week: "Nov 17", counts: [1010, 618, 483, 409, 0, 0] },
  { week: "Nov 24", counts: [1060, 649, 508, 0, 0, 0] },
  { week: "Dec 1", counts: [1120, 687, 0, 0, 0, 0] }
];
const SEED_SEGMENTS = [
  { id: "g1", name: "Power users", def: "sessions >= 20 in 30d", users: 19140, conv: 6.4, trend: 2.1 },
  { id: "g2", name: "Trial — EU", def: "plan = trial AND region = eu", users: 10020, conv: 3.5, trend: 0.9 },
  { id: "g3", name: "Mobile checkout", def: "platform = mobile AND event = purchase", users: 5010, conv: 2.9, trend: -0.4 },
  { id: "g4", name: "Invited teams", def: "source = invite AND seats >= 3", users: 3380, conv: 8.1, trend: 3.5 }
];

function load() { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch { return null; } }
let state = load() || { segments: SEED_SEGMENTS.slice(), range: 30 };
function save() { localStorage.setItem(KEY, JSON.stringify(state)); }
let route = location.hash || "#/overview";
let search = "";

const nf = n => new Intl.NumberFormat("en-US").format(n);

function toast(m) { const e = $("#appStatus"); e.textContent = m; e.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove("show"), 1800); }

function trendChart(values) {
  const w = 600, h = 190, pad = 28;
  const min = Math.min(...values), max = Math.max(...values);
  const pts = values.map((v, i) => [pad + (i / (values.length - 1)) * (w - pad * 2), h - pad - ((v - min) / (max - min || 1)) * (h - pad * 2)]);
  const d = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ");
  const area = `${d} L${pts[pts.length - 1][0].toFixed(1)} ${h - pad} L${pts[0][0].toFixed(1)} ${h - pad} Z`;
  return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Active users">${[0, .5, 1].map(f => `<line x1="${pad}" y1="${(h - pad - f * (h - pad * 2)).toFixed(1)}" x2="${w - pad}" y2="${(h - pad - f * (h - pad * 2)).toFixed(1)}" stroke="#e3e6ea"/>`).join("")}
    <path d="${area}" fill="#0d7a70" opacity=".08"></path><path d="${d}" fill="none" stroke="#0d7a70" stroke-width="2"></path></svg>`;
}

function funnelBars() {
  const top = FUNNEL[0].n;
  return FUNNEL.map(f => `<div class="fstep"><span>${f.step}</span><span class="track"><i style="width:${(f.n / top * 100).toFixed(1)}%"></i></span><span class="num" style="text-align:right">${nf(f.n)}</span></div>`).join("");
}

function funnelTable() {
  return `<table><thead><tr><th>Step</th><th class="num">Users</th><th class="num">Step conv.</th><th class="num">Of visit</th></tr></thead><tbody>${
    FUNNEL.map((f, i) => `<tr><td>${f.step}</td><td class="num">${nf(f.n)}</td><td class="num">${(i ? f.n / FUNNEL[i - 1].n * 100 : 100).toFixed(1)}%</td><td class="num">${(f.n / FUNNEL[0].n * 100).toFixed(1)}%</td></tr>`).join("")
  }</tbody></table>`;
}

function heatCell(n, base) {
  if (!n) return `<td style="background:#f1f3f5;color:#4b5563">—</td>`;
  const pct = n / base * 100;
  const bands = [[62, "#0d7a70", "#ffffff"], [46, "#2f7f78", "#ffffff"], [36, "#7fbcb5", "#08312d"], [25, "#a8d2cd", "#08312d"], [13, "#c9e3e0", "#123c38"], [0, "#e4f0ee", "#123c38"]];
  const b = bands.find(x => pct >= x[0]);
  return `<td style="background:${b[1]};color:${b[2]}">${pct.toFixed(0)}%</td>`;
}

function heatmap() {
  return `<table class="heat"><thead><tr><th>Cohort</th>${[0,1,2,3,4,5].map(i => `<th>W${i}</th>`).join("")}</tr></thead><tbody>
    ${COHORTS.map(c => `<tr><th>${c.week}</th>${c.counts.map(n => heatCell(n, c.counts[0])).join("")}</tr>`).join("")}
  </tbody></table>`;
}

function filteredSegments() {
  const q = search.trim().toLowerCase();
  return state.segments.filter(s => !q || (s.name + " " + s.def).toLowerCase().includes(q));
}

function renderOverview() {
  const values = SERIES.slice(-state.range);
  const avg = Math.round(values.reduce((a, b) => a + b, 0) / values.length);
  const segs = filteredSegments();
  return `
    <h1>Overview</h1><p class="sub">${state.range}-day product analytics</p>
    <section class="kpis">
      <div class="card"><div class="lab">Active users</div><div class="val">${nf(avg)}</div><div class="delta">+4.6% vs prior</div></div>
      <div class="card"><div class="lab">Conversion</div><div class="val">3.9%</div><div class="delta">+0.2 pts</div></div>
      <div class="card"><div class="lab">Median session</div><div class="val">7m 04s</div><div class="delta down">-0.3%</div></div>
      <div class="card"><div class="lab">Events</div><div class="val">${(values.reduce((a, b) => a + b, 0) * 7 / 1e6).toFixed(2)}M</div><div class="delta">+5.8%</div></div>
    </section>
    <div class="duo">
      <section class="card"><h2>Active users <span>daily</span></h2>${trendChart(values)}</section>
      <section class="card"><h2>Funnel</h2>${funnelBars()}</section>
    </div>
    <section class="card">
      <div class="toolbar"><h2>Segments <span>${segs.length} shown</span></h2>
        <select id="rangeSelect" aria-label="Date range">
          <option value="7"${state.range === 7 ? " selected" : ""}>7 days</option>
          <option value="14"${state.range === 14 ? " selected" : ""}>14 days</option>
          <option value="30"${state.range === 30 ? " selected" : ""}>30 days</option>
        </select>
        <button id="primaryAction" class="btn primary">New segment</button>
      </div>
      <table><thead><tr><th>Name</th><th>Definition</th><th class="num">Users</th><th class="num">Conv.</th><th class="num">Trend</th></tr></thead><tbody>
        ${segs.length ? segs.map(s => `<tr data-item><td>${s.name}</td><td>${s.def}</td><td class="num">${nf(s.users)}</td><td class="num">${s.conv.toFixed(1)}%</td><td class="num"><span class="pill ${s.trend < 0 ? "neg" : ""}">${s.trend > 0 ? "+" : ""}${s.trend.toFixed(1)}</span></td></tr>`).join("") : `<tr><td colspan="5" class="empty">No segments match “${search}”.</td></tr>`}
      </tbody></table>
    </section>`;
}

function renderFunnels() {
  return `<h1>Funnels</h1><p class="sub">Signup funnel · 30 days</p>
    <div class="duo">
      <section class="card"><h2>Funnel steps</h2>${funnelBars()}</section>
      <section class="card"><h2>Step conversion</h2>${funnelTable()}</section>
    </div>
    <section class="card"><h2>By platform</h2>
      <table><thead><tr><th>Platform</th><th class="num">Users</th><th class="num">Conversion</th><th class="num">Share</th></tr></thead><tbody>
        ${PLATFORMS.map(p => `<tr data-item><td>${p.name}</td><td class="num">${nf(p.users)}</td><td class="num">${p.conv.toFixed(1)}%</td><td class="num">${(p.users / FUNNEL[0].n * 100).toFixed(1)}%</td></tr>`).join("")}
      </tbody></table></section>`;
}

function renderRetention() {
  return `<h1>Retention</h1><p class="sub">Weekly cohorts · returning users by week</p>
    <section class="card"><h2>Cohort retention</h2>${heatmap()}<p class="legend">Darker = higher retention.</p></section>
    <section class="card" style="margin-top:12px"><h2>Breakdown</h2>
      <table><thead><tr><th>Cohort</th><th class="num">Size</th><th class="num">W1</th><th class="num">W4</th></tr></thead><tbody>
        ${COHORTS.map(c => `<tr data-item><td>${c.week}</td><td class="num">${nf(c.counts[0])}</td><td class="num">${(c.counts[1] / c.counts[0] * 100).toFixed(0)}%</td><td class="num">${c.counts[4] ? (c.counts[4] / c.counts[0] * 100).toFixed(0) + "%" : "—"}</td></tr>`).join("")}
      </tbody></table></section>`;
}

function render() {
  closeNav();
  const main = $("#appMain");
  if (route === "#/funnels") main.innerHTML = renderFunnels();
  else if (route === "#/retention") main.innerHTML = renderRetention();
  else main.innerHTML = renderOverview();
  document.querySelectorAll(".tabs a").forEach(a => a.classList.toggle("active", a.getAttribute("href") === route));
  $("#globalSearch").value = search;
  const r = $("#rangeSelect");
  if (r) r.addEventListener("change", e => { state.range = Number(e.target.value); save(); render(); });
  const p = $("#primaryAction");
  if (p) p.addEventListener("click", openDialog);
}

function openNav() { $(".tabs").classList.add("open"); $("#navToggle").setAttribute("aria-expanded", "true"); }
function closeNav() { $(".tabs").classList.remove("open"); $("#navToggle").setAttribute("aria-expanded", "false"); }
$("#navToggle").addEventListener("click", () => $(".tabs").classList.contains("open") ? closeNav() : openNav());

$("#globalSearch").addEventListener("input", e => {
  search = e.target.value;
  if (route !== "#/overview") location.hash = "#/overview"; else render();
});

let restoreFocus = null;
function openDialog() { restoreFocus = document.activeElement; $("#appDialog").hidden = false; $("#segName").value = ""; $("#segDef").value = ""; $("#segName").focus(); }
function closeDialog() { $("#appDialog").hidden = true; if (restoreFocus) restoreFocus.focus(); }
$("#cancelDialog").addEventListener("click", closeDialog);
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("#appDialog").hidden) closeDialog(); });

$("#appForm").addEventListener("submit", e => {
  e.preventDefault();
  const name = $("#segName").value.trim();
  if (name.length < 3) return;
  state.segments.unshift({ id: "g" + Date.now(), name, def: $("#segDef").value.trim() || "custom definition", users: 0, conv: 0, trend: 0 });
  save();
  closeDialog();
  render();
  toast("Segment “" + name + "” created");
});

window.addEventListener("hashchange", () => { route = location.hash || "#/overview"; render(); });
render();
