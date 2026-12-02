"use strict";
const KEY = "relay.v05.armB";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

const SERVICES = [
  { name: "chat-gateway", region: "us-east-1", owner: "Priya Nair", status: "healthy", req: 182400, p95: 240, err: 0.4 },
  { name: "embeddings", region: "us-west-2", owner: "Sam Okafor", status: "healthy", req: 96400, p95: 180, err: 0.2 },
  { name: "rerank-v2", region: "eu-west-1", owner: "Maya Chen", status: "degraded", req: 41200, p95: 610, err: 2.8 },
  { name: "batch-ingest", region: "us-east-1", owner: "Liam Weiss", status: "healthy", req: 28700, p95: 990, err: 0.1 },
  { name: "stream-relay", region: "ap-south-1", owner: "Ada Brooks", status: "maintenance", req: 15300, p95: 320, err: 1.1 }
];
const SERIES = [42,36,31,28,26,25,29,38,52,61,68,73,79,84,88,91,94,92,86,78,66,55,47,43];
const SEED_KEYS = [
  { name: "production-worker", prefix: "rk_live_7f2a", used: "2 min ago" },
  { name: "dashboard-readonly", prefix: "rk_live_91cd", used: "14 min ago" },
  { name: "ci-batch", prefix: "rk_live_2b4e", used: "3 h ago" }
];

function load() { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch { return null; } }
let state = load() || { keys: SEED_KEYS.slice() };
function save() { localStorage.setItem(KEY, JSON.stringify(state)); }
let route = location.hash || "#/overview";
let search = "";

const fmt = n => new Intl.NumberFormat("en-US").format(n);
function toast(m) { const e = $("#appStatus"); e.textContent = m; e.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove("show"), 1800); }

function chart() {
  const w = 640, h = 220, pad = 26;
  const max = Math.max(...SERIES);
  const bw = (w - pad * 2) / SERIES.length;
  const bars = SERIES.map((v, i) => {
    const bh = (v / max) * (h - pad * 2);
    return `<rect x="${pad + i * bw + 2}" y="${h - pad - bh}" width="${bw - 4}" height="${bh}" rx="2" fill="#7ee787"></rect>`;
  }).join("");
  const labels = [0, 6, 12, 18].map((i, k) => `<text x="${pad + i * bw + 4}" y="${h - 6}" fill="#8fa0c0" font-size="10">${String(i).padStart(2, "0")}:00</text>`).join("");
  return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Requests by hour">${bars}${labels}</svg>`;
}

function statusCell(s) {
  const cls = s === "healthy" ? "ok" : s === "degraded" ? "warn" : "dim";
  return `<span class="badge ${cls}">${s}</span>`;
}

function renderOverview() {
  const q = search.trim().toLowerCase();
  const rows = SERVICES.filter(s => !q || (s.name + s.owner + s.status).toLowerCase().includes(q));
  return `
    <h1>Overview</h1>
    <p class="sub">Gateway traffic and service health for the last 24 hours.</p>
    <section class="kpis">
      <div class="card"><div class="lab">Requests today</div><div class="val">364,000</div><div class="meta">+8.4% vs yesterday</div></div>
      <div class="card"><div class="lab">P95 latency</div><div class="val">240 ms</div><div class="meta">target &lt; 300 ms</div></div>
      <div class="card"><div class="lab">Error rate</div><div class="val">0.9%</div><div class="meta">2 services degraded</div></div>
      <div class="card"><div class="lab">Spend today</div><div class="val">$412</div><div class="meta">budget $600</div></div>
    </section>
    <div class="grid">
      <section class="card"><h2>Requests by hour</h2>${chart()}</section>
      <section class="card"><h2>Recent keys</h2><div class="tw"><table><thead><tr><th>Name</th><th>Last used</th></tr></thead><tbody>
        ${state.keys.slice(0, 4).map(k => `<tr data-item><td>${k.name}</td><td class="num">${k.used}</td></tr>`).join("")}
      </tbody></table></div></section>
    </div>
    <section class="card"><h2>Services (${rows.length})</h2>
      <div class="tw"><table class="svc"><thead><tr><th>Service</th><th>Owner</th><th>Status</th><th class="num">Requests</th><th class="num">P95</th><th class="num">Errors</th></tr></thead><tbody>
        ${rows.length ? rows.map(s => `<tr data-item><td>${s.name}<br><span class="meta">${s.region}</span></td><td>${s.owner}</td><td>${statusCell(s.status)}</td><td class="num">${fmt(s.req)}</td><td class="num">${s.p95} ms</td><td class="num">${s.err}%</td></tr>`).join("") : `<tr><td colspan="6" class="empty">No matches for “${search}”.</td></tr>`}
      </tbody></table></div>
    </section>`;
}

function renderKeys() {
  return `<h1>API keys</h1><p class="sub">Keys are shown once at creation; only the prefix is stored.</p>
    <section class="card"><div class="tw"><table><thead><tr><th>Name</th><th>Prefix</th><th>Last used</th></tr></thead><tbody>
      ${state.keys.map(k => `<tr data-item><td>${k.name}</td><td>${k.prefix}…</td><td class="num">${k.used}</td></tr>`).join("")}
    </tbody></table></div></section>`;
}

function renderUsage() {
  return `<h1>Usage</h1><p class="sub">Request volume over the last 24 hours, UTC.</p>
    <section class="card"><h2>Requests by hour</h2>${chart()}</section>
    <section class="card" style="margin-top:12px"><h2>By key</h2><div class="tw"><table><thead><tr><th>Key</th><th class="num">Requests</th><th class="num">Share</th></tr></thead><tbody>
      <tr data-item><td>production-worker</td><td class="num">212,400</td><td class="num">58.4%</td></tr>
      <tr data-item><td>dashboard-readonly</td><td class="num">98,700</td><td class="num">27.1%</td></tr>
      <tr data-item><td>ci-batch</td><td class="num">52,900</td><td class="num">14.5%</td></tr>
    </tbody></table></div></section>`;
}

function render() {
  closeNav();
  const main = $("#appMain");
  if (route === "#/keys") main.innerHTML = renderKeys();
  else if (route === "#/usage") main.innerHTML = renderUsage();
  else main.innerHTML = renderOverview();
  $$(".nav a").forEach(a => a.classList.toggle("active", a.getAttribute("href") === route));
  $("#globalSearch").value = search;
}

function openNav() { $(".nav").classList.add("open"); $("#navToggle").setAttribute("aria-expanded", "true"); }
function closeNav() { $(".nav").classList.remove("open"); $("#navToggle").setAttribute("aria-expanded", "false"); }

$("#navToggle").addEventListener("click", () => $(".nav").classList.contains("open") ? closeNav() : openNav());

$("#globalSearch").addEventListener("input", e => {
  search = e.target.value;
  if (route !== "#/overview") { location.hash = "#/overview"; }
  else render();
});

let restoreFocus = null;
$("#primaryAction").addEventListener("click", () => {
  restoreFocus = document.activeElement;
  $("#appDialog").hidden = false;
  $("#keyName").value = "";
  $("#keyName").focus();
});

function closeDialog() {
  $("#appDialog").hidden = true;
  if (restoreFocus) restoreFocus.focus();
}
$("#cancelDialog").addEventListener("click", closeDialog);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !$("#appDialog").hidden) closeDialog();
});

$("#appForm").addEventListener("submit", e => {
  e.preventDefault();
  const name = $("#keyName").value.trim();
  if (name.length < 3) return;
  const prefix = "rk_live_" + Math.random().toString(16).slice(2, 6);
  state.keys.unshift({ name, prefix, used: "just now" });
  save();
  closeDialog();
  render();
  toast("Created key " + name);
});

window.addEventListener("hashchange", () => { route = location.hash || "#/overview"; render(); });
render();
