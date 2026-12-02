const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));
const KEY = "nocturne.v05.armC";
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

function toast(msg) {
  const el = $("#appStatus");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toast.t);
  toast.t = setTimeout(() => el.classList.remove("show"), 2100);
}

const FIELDS = ["#ff7a55", "#efe2d4", "#7fd6c2", "#c9b458", "#b492b2", "#7fa3bd", "#d9a5b3", "#a8b58a"];
const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
const SCENES = ["Harbour", "Deck", "Cabin", "Shore"];

const SEED = [
  { title: "Ferry horn, distance", scene: "Harbour", dur: "0:09", note: "cold open · fog" },
  { title: "Tickets in the rain", scene: "Harbour", dur: "0:12", note: "handheld close" },
  { title: "Gangway steps", scene: "Deck", dur: "0:06", note: "low angle" },
  { title: "Cabin window, hairline rain", scene: "Cabin", dur: "0:18", note: "long hold" },
  { title: "Engine note falls", scene: "Cabin", dur: "0:12", note: "sound-led cut" },
  { title: "Deck rail, sodium light", scene: "Deck", dur: "0:09", note: "static frame" },
  { title: "Shore lights drift left", scene: "Shore", dur: "0:15", note: "pan, no cut" },
  { title: "Empty pier at 4am", scene: "Shore", dur: "0:21", note: "end card" }
];

let state = null;
let filter = "All";
let search = "";
let route = "#/board";

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "null");
    if (raw && Array.isArray(raw.frames)) { state = raw; return; }
  } catch (e) {}
  state = { frames: SEED.map((f, i) => ({ ...f, color: FIELDS[i % FIELDS.length] })) };
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
load();

const num = (i) => ROMAN[i] || String(i + 1);
const secs = (d) => d.split(":").reduce((a, b) => a * 60 + Number(b), 0);
const tc = (t) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
const shown = (f) => (!search || (f.title + " " + f.scene + " " + (f.note || "")).toLowerCase().includes(search.toLowerCase())) && (filter === "All" || f.scene === filter);
const numeralInk = (hex) => (["#efe2d4", "#7fd6c2", "#c9b458", "#d9a5b3", "#a8b58a"].includes(hex) ? "#241a20" : "#170f12");

function frameHTML(f, i) {
  return `<article class="frame" data-item>
    <div class="field" style="background:${f.color};color:${numeralInk(f.color)}"><span class="num" style="color:${numeralInk(f.color)}">${num(i)}</span></div>
    <div class="cap"><h3>${esc(f.title)}</h3><span class="dur">${f.dur}</span></div>
    <span class="sc">${esc(f.scene)}</span>
  </article>`;
}

function renderBoard() {
  const list = state.frames.filter(shown);
  const total = state.frames.reduce((a, f) => a + secs(f.dur), 0);
  return `<div class="head"><div><div class="crumb">reel 02 / board</div><h1>Frames for <em>“Night Ferry”</em></h1>
      <p class="lede">A moodboard cut to the sound of an engine. Frames are flat colour keys — the footage comes later.</p></div>
      <button id="primaryAction" class="btn solid">Add a frame</button></div>
    <div class="strip"><span>frames <b>${state.frames.length}</b></span><span>runtime <b>${tc(total)}</b></span><span>scenes <b>4</b></span><span>locked <b>II, IV</b></span><span>autosaved <b>just now</b></span></div>
    <div class="grid">
      <section class="panel" aria-label="Frame board">
        <div class="panel-h"><h2>Board</h2><span class="tag">${list.length} of ${state.frames.length} frames</span></div>
        <div class="chips" role="group" aria-label="Filter by scene">
          ${["All", ...SCENES].map((s) => `<button class="chip" data-scene="${s}" aria-pressed="${filter === s}">${s}</button>`).join("")}
        </div>
        ${list.length ? `<div class="frames">${list.map((f, i) => frameHTML(f, state.frames.indexOf(f))).join("")}</div>` : `<div class="empty"><b>No frames match</b>Clear the search or pick another scene.</div>`}
      </section>
      <aside class="rail">
        <section class="panel"><div class="panel-h"><h2>Slate</h2><span class="tag">reel 02</span></div>
          <div class="slate">
            <div class="row"><span>Director</span><b>R. Sorel</b></div>
            <div class="row"><span>Format</span><b>16:9 · 12 fps</b></div>
            <div class="row"><span>Scenes</span><b>Harbour / Deck / Cabin / Shore</b></div>
            <div class="row"><span>Locked</span><b>II, IV</b></div>
          </div>
          <div class="swatches" aria-label="Current palette">${FIELDS.slice(0, 5).map((c) => `<i style="background:${c}"></i>`).join("")}</div>
          <p class="note">Keep the coral for cues only. The cabin sequence should stay in sodium and cream.</p>
        </section>
        <section class="panel"><div class="panel-h"><h2>Next up</h2><span class="tag">order</span></div>
          ${state.frames.slice(0, 3).map((f, i) => `<div class="row" style="display:flex;justify-content:space-between;gap:10px;padding:10px 15px;border-bottom:1px solid var(--line);font-size:13px"><span style="color:var(--dim)">${num(i)} · ${esc(f.scene)}</span><b style="font:600 12.5px var(--mono)">${f.dur}</b></div>`).join("")}
        </section>
      </aside>
    </div>`;
}

function timeline() {
  let t = 0;
  return state.frames.map((f) => { const at = t; t += secs(f.dur); return { f, at: tc(at) }; });
}

function renderSequence() {
  const rows = timeline().filter((r) => shown(r.f));
  return `<div class="head"><div><div class="crumb">reel 02 / sequence</div><h1>The cut, in <em>order</em></h1>
      <p class="lede">Timecodes are cumulative. Move a frame up or down; the runtime strip follows.</p></div>
      <button id="primaryAction" class="btn solid">Add a frame</button></div>
    <div class="strip"><span>runtime <b>${tc(state.frames.reduce((a, f) => a + secs(f.dur), 0))}</b></span><span>frames <b>${state.frames.length}</b></span><span>avg <b>0:11</b></span></div>
    <section class="panel"><div class="panel-h"><h2>Sequence</h2><span class="tag">${rows.length} shown</span></div>
      <table class="seq seq-view"><thead><tr><th>In</th><th>Frame</th><th>Scene</th><th>Dur</th><th style="text-align:right">Order</th></tr></thead>
      <tbody>${rows.map((r) => `<tr data-item><td class="tc">${r.at}</td><td class="tt">${num(state.frames.indexOf(r.f))} · ${esc(r.f.title)}</td><td>${esc(r.f.scene)}</td><td class="tc">${r.f.dur}</td><td><div class="ctrl"><button class="btn icon" data-move="-1" data-idx="${state.frames.indexOf(r.f)}" aria-label="Move ${esc(r.f.title)} earlier">↑</button><button class="btn icon" data-move="1" data-idx="${state.frames.indexOf(r.f)}" aria-label="Move ${esc(r.f.title)} later">↓</button></div></td></tr>`).join("")}</tbody></table>
      <div class="seq-cards">${rows.map((r) => `<article class="seq-card" data-item><div class="top"><span class="tc">${r.at} in</span><span class="tc">${r.f.dur}</span></div><h3>${num(state.frames.indexOf(r.f))} · ${esc(r.f.title)}</h3><div class="meta"><span class="sc">${esc(r.f.scene)}</span><div class="ctrl"><button class="btn icon" data-move="-1" data-idx="${state.frames.indexOf(r.f)}" aria-label="Move ${esc(r.f.title)} earlier">↑</button><button class="btn icon" data-move="1" data-idx="${state.frames.indexOf(r.f)}" aria-label="Move ${esc(r.f.title)} later">↓</button></div></div></article>`).join("")}</div>
    </section>`;
}

function renderStudio() {
  const pals = [
    { name: "Harbour night", hex: ["#171117", "#3a2e3a", "#ff7a55", "#efe2d4"] },
    { name: "Cabin sodium", hex: ["#241a20", "#c9b458", "#ffb59f", "#f3ebe4"] },
    { name: "Shore fog", hex: ["#171117", "#5b7f96", "#a8b58a", "#efe2d4"] },
    { name: "Deck steel", hex: ["#241a20", "#8f6f8f", "#7fd6c2", "#f3ebe4"] }
  ];
  const crew = [
    ["R. Sorel", "director", "on set"], ["A. Kade", "editor", "cutting"], ["M. Ito", "sound", "recording"], ["L. Fen", "colour", "waiting"]
  ].filter((c) => !search || (c[0] + " " + c[1] + " " + c[2]).toLowerCase().includes(search.toLowerCase()));
  return `<div class="head"><div><div class="crumb">reel 02 / studio</div><h1>Studio <em>bench</em></h1>
      <p class="lede">Palettes, crew and the export queue for this reel. Nothing here ships until the board locks.</p></div>
      <button id="primaryAction" class="btn solid">Add a frame</button></div>
    <div class="strip"><span>palettes <b>4</b></span><span>crew <b>4</b></span><span>exports <b>2 queued</b></span><span>lock <b>Thursday</b></span></div>
    <div class="grid">
      <section class="panel"><div class="panel-h"><h2>Palette bench</h2><span class="tag">scene keys</span></div>
        <div class="bench">${pals.map((p) => `<div class="pal"><div class="sw">${p.hex.map((h) => `<i style="background:${h}"></i>`).join("")}</div><h3>${p.name}</h3><p>${p.hex.join(" · ")}</p></div>`).join("")}</div>
      </section>
      <aside class="rail">
        <section class="panel"><div class="panel-h"><h2>Crew</h2><span class="tag">reel 02</span></div>
          <div class="roster">${crew.length ? crew.map((c) => `<div class="r" data-item><div>${c[0]}<span class="role">${c[1]}</span></div><span class="st">${c[2]}</span></div>`).join("") : `<div class="empty"><b>No crew match</b>Clear the search.</div>`}</div>
        </section>
        <section class="panel export"><div class="panel-h"><h2>Export queue</h2><span class="tag">local</span></div>
          <div class="row"><span>board.pdf</span><b>ready</b></div>
          <div class="row"><span>sequence.mov</span><b>queued</b></div>
          <div class="row"><span>palette.ase</span><b>2 min</b></div>
        </section>
      </aside>
    </div>`;
}

function render() {
  closeDrawer();
  const main = $("#appMain");
  if (route === "#/sequence") main.innerHTML = renderSequence();
  else if (route === "#/studio") main.innerHTML = renderStudio();
  else main.innerHTML = renderBoard();

  $$(".nav a, .drawer a").forEach((a) => {
    const on = a.getAttribute("href") === route;
    a.classList.toggle("active", on);
    if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  });
  $$("[data-scene]").forEach((b) => b.addEventListener("click", () => { filter = b.dataset.scene; render(); }));
  $$("[data-move]").forEach((b) => b.addEventListener("click", () => moveFrame(Number(b.dataset.idx), Number(b.dataset.move))));
  const p = $("#primaryAction");
  if (p) p.addEventListener("click", openDialog);
}

function moveFrame(i, dir) {
  const j = i + dir;
  if (j < 0 || j >= state.frames.length) return;
  const [f] = state.frames.splice(i, 1);
  state.frames.splice(j, 0, f);
  save(); render();
  toast(`moved “${f.title}” ${dir < 0 ? "earlier" : "later"}`);
}

let returnFocus = null;
function openDialog() {
  returnFocus = document.activeElement;
  $("#appDialog").hidden = false;
  $("#frameTitle").value = "";
  $("#frameTitle").focus();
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
  const title = $("#frameTitle").value.trim();
  if (title.length < 3) { $("#frameTitle").focus(); return; }
  const scene = $("#frameScene").value;
  const dur = $("#frameDur").value;
  state.frames.push({ title, scene, dur, note: "added this session", color: FIELDS[state.frames.length % FIELDS.length] });
  save(); closeDialog();
  filter = "All"; search = ""; $("#globalSearch").value = "";
  route = "#/board"; if (location.hash !== route) location.hash = route;
  render();
  toast(`frame added — ${title}`);
});
document.addEventListener("keydown", (e) => {
  if ($("#appDialog").hidden) return;
  if (e.key === "Escape") { e.preventDefault(); closeDialog(); }
  else trapFocus(e);
});
window.addEventListener("hashchange", () => { route = location.hash || "#/board"; render(); });

route = location.hash || "#/board";
render();
