"use strict";
const KEY = "tempo.v05.armB";
const $ = (s, r = document) => r.querySelector(s);

const TRACKS = ["Kick", "Snare", "Hat", "Bass"];
const SEED = [
  { id: "pat1", name: "Aurora Drift", meta: "2 bar · 112 BPM · downtempo", grid: [[0,4,8,12],[4,12],[2,6,10,14],[0,3,8,11]], bpm: 112 },
  { id: "pat2", name: "Late Ferry", meta: "1 bar · 96 BPM · ambient", grid: [[0,8],[4,12],[0,8],[5,13]], bpm: 96 },
  { id: "pat3", name: "Concrete Garden", meta: "4 bar · 128 BPM · club", grid: [[0,4,8,12],[4,12],[2,6,10,14],[0,6,8,14]], bpm: 128 }
];
const KITS = ["Tape Room 808", "Dust EP", "Modular Kit", "Dry Studio"];

function load() { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch { return null; } }
let state = load() || { patterns: SEED.slice(), kit: 0 };

function save() { localStorage.setItem(KEY, JSON.stringify(state)); }
let route = location.hash || "#/studio";
let search = "";
let grid = [[0,4,8,12],[4,12],[2,6,10,14],[0,3,8,11]];
let bpm = 120;
let playing = false;
let step = -1;
let timer = null;

function toast(m) { const e = $("#appStatus"); e.textContent = m; e.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove("show"), 1800); }

function sequencer() {
  return `<div class="card">
    <div class="transport">
      <button class="play" id="playBtn">${playing ? "Stop" : "Play"}</button>
      <span class="tempo">BPM <input id="bpmInput" type="number" min="60" max="200" value="${bpm}"></span>
      <span class="tempo">K${state.kit + 1}/4 · ${KITS[state.kit]}</span>
    </div>
    <div class="seq-scroll"><div class="seq">
      ${TRACKS.map((t, ti) => `<div class="track">
        <span class="track-label">${t.toUpperCase()}</span>
        <button class="mini" data-solo="${ti}" aria-label="Solo ${t}">S</button>
        <button class="mini" data-mute="${ti}" aria-label="Mute ${t}">M</button>
        <div class="steps">${Array.from({ length: 16 }, (_, si) => `<button class="step ${grid[ti].includes(si) ? "on" : ""} ${step === si && playing ? "now" : ""}" data-step="${ti}-${si}" aria-label="${t} step ${si + 1}"></button>`).join("")}</div>
      </div>`).join("")}
    </div></div>
    <p class="seq-hint">Scroll the grid for steps 9–16.</p>
  </div>`;
}

function patternList(list) {
  return `<div class="card"><div class="toolbar"><h2>Patterns <span>${list.length} shown</span></h2><button id="primaryAction" class="btn accent">Save pattern</button></div>
    ${list.length ? list.map(p => `<div class="pattern" data-item><div><b>${p.name}</b><p>${p.meta}</p></div><button class="btn small" data-load="${p.id}">Load</button></div>`).join("") : `<p class="empty">No patterns match “${search}”.</p>`}
  </div>`;
}

function renderStudio() {
  const q = search.trim().toLowerCase();
  const list = state.patterns.filter(p => !q || p.name.toLowerCase().includes(q));
  return `<h1>Studio</h1><p class="sub">Four tracks, sixteen steps. Click steps to program the pattern.</p>
    ${sequencer()}
    <div class="lists">${patternList(list)}
      <div class="card"><h2>Session</h2><p class="sub" style="margin:0 0 8px">Current grid is saved locally.</p>
        <p><b>${grid.flat().length} active steps</b><br><span class="sub">${bpm} BPM · 4 tracks</span></p>
        <button class="btn" id="clearGrid">Clear</button>
      </div>
    </div>`;
}

function renderLibrary() {
  const q = search.trim().toLowerCase();
  const list = state.patterns.filter(p => !q || p.name.toLowerCase().includes(q));
  return `<h1>Library</h1><p class="sub">Every saved pattern, newest first.</p>${patternList(list)}`;
}

function renderKits() {
  return `<h1>Kits</h1><p class="sub">Drum kits available in this session.</p>
    <div class="kits">${KITS.map((k, i) => `<div class="kit ${state.kit === i ? "on" : ""}" data-item><h2>${k} <span>${state.kit === i ? "selected" : ""}</span></h2><p>4 tracks · 16 pads · tuned</p><button class="btn small" data-kit="${i}">${state.kit === i ? "Selected" : "Select"}</button></div>`).join("")}</div>`;
}

function render() {
  closeNav();
  const main = $("#appMain");
  if (route === "#/library") main.innerHTML = renderLibrary();
  else if (route === "#/kits") main.innerHTML = renderKits();
  else main.innerHTML = renderStudio();
  document.querySelectorAll(".nav a").forEach(a => a.classList.toggle("active", a.getAttribute("href") === route));
  $("#globalSearch").value = search;

  main.querySelectorAll("[data-step]").forEach(b => b.addEventListener("click", () => {
    const [ti, si] = b.dataset.step.split("-").map(Number);
    grid[ti].includes(si) ? grid[ti] = grid[ti].filter(x => x !== si) : grid[ti].push(si);
    render();
  }));
  main.querySelectorAll("[data-mute], [data-solo]").forEach(b => b.addEventListener("click", () => b.classList.toggle("on")));
  const playBtn = $("#playBtn");
  if (playBtn) playBtn.addEventListener("click", togglePlay);
  const bpmInput = $("#bpmInput");
  if (bpmInput) bpmInput.addEventListener("change", e => { bpm = Math.max(60, Math.min(200, Number(e.target.value) || 120)); render(); });
  const clear = $("#clearGrid");
  if (clear) clear.addEventListener("click", () => { grid = [[], [], [], []]; render(); });
  main.querySelectorAll("[data-load]").forEach(b => b.addEventListener("click", () => {
    const p = state.patterns.find(x => x.id === b.dataset.load);
    grid = p.grid.map(a => a.slice()); bpm = p.bpm; render(); toast("Loaded " + p.name);
  }));
  main.querySelectorAll("[data-kit]").forEach(b => b.addEventListener("click", () => { state.kit = Number(b.dataset.kit); save(); render(); }));
  const p = $("#primaryAction");
  if (p) p.addEventListener("click", openDialog);
}

function togglePlay() {
  playing = !playing;
  clearInterval(timer);
  if (playing) {
    timer = setInterval(() => { step = (step + 1) % 16; render(); }, (60 / bpm / 4) * 1000);
  } else { step = -1; }
  render();
}

function openNav() { $(".nav").classList.add("open"); $("#navToggle").setAttribute("aria-expanded", "true"); }
function closeNav() { $(".nav").classList.remove("open"); $("#navToggle").setAttribute("aria-expanded", "false"); }
$("#navToggle").addEventListener("click", () => $(".nav").classList.contains("open") ? closeNav() : openNav());

$("#globalSearch").addEventListener("input", e => {
  search = e.target.value;
  if (route === "#/kits") location.hash = "#/studio"; else render();
});

let restoreFocus = null;
function openDialog() { restoreFocus = document.activeElement; $("#appDialog").hidden = false; $("#patName").value = ""; $("#patName").focus(); }
function closeDialog() { $("#appDialog").hidden = true; if (restoreFocus) restoreFocus.focus(); }
$("#cancelDialog").addEventListener("click", closeDialog);
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("#appDialog").hidden) closeDialog(); });

$("#appForm").addEventListener("submit", e => {
  e.preventDefault();
  const name = $("#patName").value.trim();
  if (name.length < 3) return;
  state.patterns.unshift({ id: "pat" + Date.now(), name, meta: `1 bar · ${bpm} BPM · custom`, grid: grid.map(a => a.slice()), bpm });
  save();
  closeDialog();
  render();
  toast("Saved “" + name + "”");
});

window.addEventListener("hashchange", () => { route = location.hash || "#/studio"; render(); });
render();
