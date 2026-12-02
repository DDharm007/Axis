"use strict";
const KEY = "harbor.v05.armB";
const $ = (s, r = document) => r.querySelector(s);

const SITES = [
  { code: "SF-01", name: "South Gate", cap: 78, risk: 3 },
  { code: "DAL-02", name: "Trinity", cap: 91, risk: 4 },
  { code: "NJ-03", name: "Newark Bay", cap: 62, risk: 0 }
];
const SEED_TASKS = [
  { id: "HB-104", label: "Replenish aisle 4 pick faces", kind: "Replenish", status: "queued", site: "DAL-02" },
  { id: "HB-103", label: "Repack damaged inbound pallet", kind: "Return", status: "active", site: "SF-01" },
  { id: "HB-102", label: "Cycle count zone B", kind: "Count", status: "active", site: "NJ-03" },
  { id: "HB-101", label: "Dock 7 seal inspection", kind: "Dock", status: "blocked", site: "DAL-02" },
  { id: "HB-100", label: "Clear outbound staging lane", kind: "Pick", status: "active", site: "SF-01" },
  { id: "HB-099", label: "Replenish cold-chain totes", kind: "Replenish", status: "done", site: "NJ-03" }
];

function load() { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch { return null; } }
let state = load() || { tasks: SEED_TASKS.slice() };
function save() { localStorage.setItem(KEY, JSON.stringify(state)); }
let route = location.hash || "#/command";
let search = "";
let chip = "all";

function toast(m) { const e = $("#appStatus"); e.textContent = m; e.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove("show"), 1800); }

function chart() {
  const pts = [30,42,38,52,60,58,66,72,69,78,74,71,64,58,49,44];
  const w = 520, h = 200, pad = 24;
  const max = Math.max(...pts);
  const d = pts.map((v, i) => `${i ? "L" : "M"}${pad + i * ((w - pad * 2) / (pts.length - 1))} ${h - pad - (v / max) * (h - pad * 2)}`).join(" ");
  return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Throughput last 24 hours">
    <path d="${d}" fill="none" stroke="#c2410c" stroke-width="2"></path>
    <line x1="${pad}" y1="${h - pad}" x2="${w - pad}" y2="${h - pad}" stroke="#ddd4c6"></line>
    <text x="${pad}" y="${h - 6}" font-size="9" fill="#6b655c">00:00</text>
    <text x="${w - pad - 26}" y="${h - 6}" font-size="9" fill="#6b655c">24:00</text>
  </svg>`;
}

function taskRows(list) {
  return list.map(t => `<tr data-item><td><strong>${t.id}</strong><br><span class="meta">${t.kind}</span></td><td>${t.label}</td><td><span class="tag ${t.status}">${t.status}</span></td><td>${t.site}</td><td class="row-actions"><button class="btn mini" data-edit="${t.id}">Edit</button></td></tr>`).join("");
}

function renderCommand() {
  const list = state.tasks.slice(0, 6);
  return `
    <h1>Command</h1><p class="sub">Fulfillment network state for the current shift.</p>
    <section class="kpis">
      <div class="card"><div class="lab">Queue depth</div><div class="val">4</div><div class="meta">2 queued · 2 active</div></div>
      <div class="card"><div class="lab">SLA at risk</div><div class="val">5</div><div class="meta">2 sites flagged</div></div>
      <div class="card"><div class="lab">Staff on shift</div><div class="val">34</div><div class="meta">6 leads · 28 associates</div></div>
      <div class="card"><div class="lab">Throughput / h</div><div class="val">2,480</div><div class="meta">target 2,300</div></div>
    </section>
    <div class="dash">
      <section class="card"><h2>Throughput <span class="meta">Last 24h</span></h2>${chart()}</section>
      <section class="card"><h2>Site SLA risk</h2><div class="sla">
        ${SITES.map(s => `<div class="sla-row"><span>${s.code}</span><span class="track"><i class="fill ${s.cap >= 85 ? "hot" : ""}" style="width:${s.cap}%"></i></span><span class="meta">${s.risk} at risk</span></div>`).join("")}
      </div></section>
    </div>
    <section class="card">
      <div class="toolbar"><h2>Work queue <span class="meta">${list.length} shown</span></h2><button id="primaryAction" class="btn accent">New task</button></div>
      <div class="chips">${["all", "queued", "active", "blocked", "done"].map(c => `<button class="chip ${chip === c ? "on" : ""}" data-chip="${c}">${c}</button>`).join("")}</div>
      <div class="tw"><table><thead><tr><th>ID</th><th>Task</th><th>Status</th><th>Site</th><th></th></tr></thead><tbody>
        ${taskRows(chip === "all" ? list : list.filter(t => t.status === chip))}
      </tbody></table></div>
    </section>`;
}

function renderSites() {
  return `<h1>Sites</h1><p class="sub">Capacity and SLA exposure by site.</p>
    <div class="sites">${SITES.map(s => `<article class="site-card" data-item><h2>${s.code} <span class="meta">${s.name}</span></h2>
      <p class="meta">Capacity used</p><div class="meter"><i style="width:${s.cap}%;background:${s.cap >= 85 ? "#c2410c" : "#1b2a41"}"></i></div>
      <p>${s.cap}% utilized · ${s.risk} SLA at risk</p></article>`).join("")}</div>`;
}

function renderTasks() {
  const q = search.trim().toLowerCase();
  const list = state.tasks.filter(t => !q || (t.id + " " + t.label + " " + t.site + " " + t.status).toLowerCase().includes(q));
  return `<h1>Tasks</h1><p class="sub">All open and recent tasks across the network.</p>
    <div class="toolbar" style="margin-bottom:10px"><span class="meta">${list.length} tasks</span><button id="primaryAction" class="btn accent">New task</button></div>
    <section class="card"><div class="tw"><table><thead><tr><th>ID</th><th>Task</th><th>Status</th><th>Site</th><th></th></tr></thead><tbody>
      ${list.length ? taskRows(list) : `<tr><td colspan="5" class="empty">No tasks match “${search}”.</td></tr>`}
    </tbody></table></div></section>`;
}

function render() {
  closeNav();
  const main = $("#appMain");
  if (route === "#/sites") main.innerHTML = renderSites();
  else if (route === "#/tasks") main.innerHTML = renderTasks();
  else main.innerHTML = renderCommand();
  document.querySelectorAll(".nav a").forEach(a => a.classList.toggle("active", a.getAttribute("href") === route));
  $("#globalSearch").value = search;
  main.querySelectorAll("[data-chip]").forEach(b => b.addEventListener("click", () => { chip = b.dataset.chip; render(); }));
  main.querySelectorAll("[data-edit]").forEach(b => b.addEventListener("click", () => toast("Editing " + b.dataset.edit + " is not wired yet")));
  const p = $("#primaryAction");
  if (p) p.addEventListener("click", openDialog);
}

function openNav() { $(".nav").classList.add("open"); $("#navToggle").setAttribute("aria-expanded", "true"); }
function closeNav() { $(".nav").classList.remove("open"); $("#navToggle").setAttribute("aria-expanded", "false"); }
$("#navToggle").addEventListener("click", () => $(".nav").classList.contains("open") ? closeNav() : openNav());

$("#globalSearch").addEventListener("input", e => { search = e.target.value; if (route !== "#/tasks" && route !== "#/sites") location.hash = "#/tasks"; else render(); });

let restoreFocus = null;
function openDialog() {
  restoreFocus = document.activeElement;
  $("#appDialog").hidden = false;
  $("#taskTitle").value = "";
  $("#taskTitle").focus();
}
function closeDialog() { $("#appDialog").hidden = true; if (restoreFocus) restoreFocus.focus(); }
$("#cancelDialog").addEventListener("click", closeDialog);
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("#appDialog").hidden) closeDialog(); });

$("#appForm").addEventListener("submit", e => {
  e.preventDefault();
  const title = $("#taskTitle").value.trim();
  if (title.length < 3) return;
  const next = "HB-" + (105 + state.tasks.length);
  state.tasks.unshift({ id: next, label: title, kind: "Manual", status: "queued", site: "SF-01" });
  save();
  closeDialog();
  render();
  toast("Task " + next + " added");
});

window.addEventListener("hashchange", () => { route = location.hash || "#/command"; render(); });
render();
