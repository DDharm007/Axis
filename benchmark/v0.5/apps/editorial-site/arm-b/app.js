"use strict";
const KEY = "longway.v05.armB";
const $ = (s, r = document) => r.querySelector(s);

const SEED = [
  { id: "s1", title: "The Cartographer's Lunch", region: "Coast", year: 2025, dek: "A retired surveyor walks his own maps and finds the places he left blank.", read: "9 min" },
  { id: "s2", title: "Wintering in the Orchard", region: "Inland", year: 2025, dek: "Pruning teaches a slower calendar than any app.", read: "7 min" },
  { id: "s3", title: "Night Bus to the Fens", region: "Estuary", year: 2024, dek: "On the last scheduled service, the driver narrates the fields.", read: "11 min" },
  { id: "s4", title: "The Weight of a Good Coat", region: "Highlands", year: 2024, dek: "What a decade of walking one coat through repairs can teach about repair itself.", read: "6 min" },
  { id: "s5", title: "Paths That Refuse", region: "Coast", year: 2023, dek: "Three routes that vanish at high water, and the people who still take them.", read: "12 min" },
  { id: "s6", title: "A Field Guide to Standing Still", region: "Inland", year: 2023, dek: "Counting species is a way of staying put long enough to notice.", read: "8 min" }
];

function load() { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch { return null; } }
let state = load() || { stories: SEED.slice() };
function save() { localStorage.setItem(KEY, JSON.stringify(state)); }
let route = location.hash || "#/home";
let search = "";
let year = "all";

function toast(m) { const e = $("#appStatus"); e.textContent = m; e.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove("show"), 1800); }

function art(seed) {
  const y = 40 + (seed % 5) * 14;
  return `<svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Line drawing of a landscape">
    <rect width="320" height="200" fill="#efe9db"></rect>
    <path d="M0 ${120 + seed % 3 * 8} Q 80 ${y} 160 ${110 + seed % 4 * 6} T 320 ${120 - seed % 3 * 6}" fill="none" stroke="#a12618" stroke-width="1.6"></path>
    <path d="M0 ${150 + seed % 2 * 6} Q 110 ${120 + seed % 3 * 8} 220 ${146} T 320 ${138}" fill="none" stroke="#6d675c" stroke-width="1"></path>
    <circle cx="${240 - seed * 9 % 120}" cy="${54 + seed % 3 * 6}" r="12" fill="none" stroke="#17150f" stroke-width="1.2"></circle>
  </svg>`;
}

function storyCard(s) {
  return `<a class="story" data-item href="#/article/${s.id}">
    <div class="art">${art(s.title.length + s.year % 9)}</div>
    <div class="kicker">${s.region} · ${s.read}</div>
    <h2>${s.title}</h2><p>${s.dek}</p><span class="meta">${s.year}</span></a>`;
}

function filtered() {
  const q = search.trim().toLowerCase();
  return state.stories.filter(s =>
    (year === "all" || s.year === Number(year)) &&
    (!q || (s.title + " " + s.dek + " " + s.region).toLowerCase().includes(q)));
}

function renderHome() {
  const list = state.stories;
  const lead = list[0];
  return `<div class="toolbar"><span class="kicker">This week</span><button id="primaryAction" class="btn">Pitch an essay</button></div>
    <section class="lead">
      <div>
        <span class="kicker">${lead.region} · ${lead.read}</span>
        <h1><a href="#/article/${lead.id}" style="text-decoration:none">${lead.title}</a></h1>
        <p class="dek">${lead.dek}</p>
        <p class="meta">${lead.year} · The Long Way</p>
      </div>
      <div class="lead-art">${art(lead.title.length + lead.year % 9)}</div>
    </section>
    <div class="grid">${filtered().slice(1).map(storyCard).join("") || `<p class="empty">No essays match “${search}”.</p>`}</div>`;
}

function renderArticle(id) {
  const s = state.stories.find(x => x.id === id) || state.stories[0];
  const body = [
    "The path began where the road gave up. I had walked it in every season except this one, and the difference was mostly in what I could hear: water moving under the boardwalk, a dog barking across two fields, the hush of a wood that has stopped growing for the year.",
    "There is a particular discipline to walking the same route. You stop collecting impressions and start noticing change. The gate that stuck now swings. The oak that lost a limb has grown a hedge of new shoots around the wound. These are not dramatic events, which is exactly the point.",
    "By afternoon the light had flattened and the map had become more honest than it had been at breakfast. I ate lunch on a stile, marked the spot, and walked home by a longer way, because the shortest way had already been used."
  ];
  return `<div class="article">
    <p class="meta" style="margin-bottom:16px"><a href="#/home">← Latest</a></p>
    <span class="kicker">${s.region} · ${s.read}</span>
    <h1>${s.title}</h1>
    <p class="dek">${s.dek}</p>
    <p class="meta">${s.year} · Words and drawings by the editors</p>
    <hr class="rule">
    ${body.map(p => `<p>${p}</p>`).join("")}
    <hr class="rule">
    <p class="meta">Filed under ${s.region.toLowerCase()} walks.</p>
  </div>`;
}

function renderArchive() {
  const list = filtered();
  const years = [...new Set(state.stories.map(s => s.year))].sort((a, b) => b - a);
  return `<div class="toolbar"><h1 style="font-size:36px;margin:0">Archive</h1>
      <select id="yearSelect" aria-label="Filter by year">
        <option value="all">All years</option>
        ${years.map(y => `<option value="${y}"${String(y) === year ? " selected" : ""}>${y}</option>`).join("")}
      </select></div>
    <div class="archive-list">
      ${list.length ? list.map(s => `<a class="arch" data-item href="#/article/${s.id}">
        <span class="meta">${s.year}</span><h3>${s.title}</h3><span class="meta">${s.region} · ${s.read}</span></a>`).join("") : `<p class="empty">Nothing in this year matches “${search}”.</p>`}
    </div>`;
}

function render() {
  closeNav();
  const main = $("#appMain");
  const m = route.match(/^#\/article(?:\/(.+))?$/);
  if (m) main.innerHTML = renderArticle(m[1]);
  else if (route === "#/archive") main.innerHTML = renderArchive();
  else main.innerHTML = renderHome();
  document.querySelectorAll(".nav a").forEach(a => a.classList.toggle("active", a.getAttribute("href") === route));
  $("#globalSearch").value = search;
  const y = $("#yearSelect");
  if (y) y.addEventListener("change", e => { year = e.target.value; render(); });
  const p = $("#primaryAction");
  if (p) p.addEventListener("click", openDialog);
}

function openNav() { $(".nav").classList.add("open"); $("#navToggle").setAttribute("aria-expanded", "true"); }
function closeNav() { $(".nav").classList.remove("open"); $("#navToggle").setAttribute("aria-expanded", "false"); }
$("#navToggle").addEventListener("click", () => $(".nav").classList.contains("open") ? closeNav() : openNav());

$("#globalSearch").addEventListener("input", e => {
  search = e.target.value;
  if (route !== "#/home" && route !== "#/archive") location.hash = "#/home"; else render();
});

let restoreFocus = null;
function openDialog() { restoreFocus = document.activeElement; $("#appDialog").hidden = false; $("#essayTitle").value = ""; $("#essayTitle").focus(); }
function closeDialog() { $("#appDialog").hidden = true; if (restoreFocus) restoreFocus.focus(); }
$("#cancelDialog").addEventListener("click", closeDialog);
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("#appDialog").hidden) closeDialog(); });

$("#appForm").addEventListener("submit", e => {
  e.preventDefault();
  const title = $("#essayTitle").value.trim();
  if (title.length < 3) return;
  state.stories.unshift({ id: "s" + Date.now(), title, region: "Unfiled", year: 2025, dek: "A pitch accepted for the next issue.", read: "TBD" });
  save();
  closeDialog();
  render();
  toast("Pitch received");
});

window.addEventListener("hashchange", () => { route = location.hash || "#/home"; render(); });
render();
