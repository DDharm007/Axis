(function () {
  "use strict";
  const KEY = "tempo.v05.armA";
  const TRACKS = ["KICK", "SNARE", "HAT", "BASS"];
  const EMPTY = () => TRACKS.map(() => Array(16).fill(false));
  const SEED = [
    { id: "pat1", name: "Aurora Drift", bars: 2, tempo: 112, tag: "downtempo", edited: "2h ago", steps: [ [1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0], [0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0], [1,0,1,0,1,0,1,0,1,0,1,0,1,0,1,1], [1,0,0,1,0,0,1,0,1,0,0,1,0,0,1,0] ] },
    { id: "pat2", name: "Late Ferry", bars: 1, tempo: 96, tag: "ambient", edited: "yesterday", steps: [ [1,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0], [0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0], [0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0], [1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0] ] },
    { id: "pat3", name: "Concrete Garden", bars: 4, tempo: 128, tag: "club", edited: "3d ago", steps: [ [1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,1], [0,0,1,0,0,0,1,0,0,0,1,0,0,1,1,0], [1,1,0,1,1,1,0,1,1,1,0,1,1,1,0,1], [0,0,1,0,0,0,1,0,0,0,1,0,0,1,0,0] ] }
  ];
  const KITS = [
    { id: "k1", name: "Tape Room 808", kind: "Drum kit", author: "Noor", character: "Warm, saturated", steps: 16 },
    { id: "k2", name: "Glass Metals", kind: "Percussion", author: "Ivo", character: "Bright, brittle", steps: 16 },
    { id: "k3", name: "Rubber Bass", kind: "Bass", author: "Mira", character: "Round, mono", steps: 16 },
    { id: "k4", name: "Dust Pads", kind: "Synth", author: "Ash", character: "Slow, airy", steps: 8 }
  ];
  const state = load();
  let route = "studio", term = "", playing = false, playhead = 0, timer = null, lastFocus = null, muted = {}, solo = {};
  const el = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || "null");
      return s && s.patterns ? s : { patterns: SEED.slice(), steps: EMPTY(), tempo: 120, kit: "k1" };
    } catch { return { patterns: SEED.slice(), steps: EMPTY(), tempo: 120, kit: "k1" }; }
  }
  function save() { localStorage.setItem(KEY, JSON.stringify({ patterns: state.patterns, steps: state.steps, tempo: state.tempo, kit: state.kit })); }
  const matchPat = (p) => !term || (p.name + " " + p.tag).toLowerCase().includes(term.toLowerCase());

  function stopTimer() { if (timer) clearInterval(timer); timer = null; playing = false; playhead = 0; }

  function renderStudio() {
    const pats = state.patterns.filter(matchPat);
    el("appMain").innerHTML = `
      <h1>Studio</h1><p class="sub">Four tracks, sixteen steps. Click steps to program the pattern.</p>
      <section class="card">
        <div class="transport">
          <button class="play" id="playBtn">${playing ? "■ STOP" : "▶ PLAY"}</button>
          <div class="tempo"><label for="tempoIn">BPM</label><input id="tempoIn" type="number" min="60" max="180" value="${state.tempo}"><span>${state.kit.toUpperCase()}</span></div>
          <div class="beats">${Array.from({ length: 4 }, (_, i) => `<span class="beat" data-beat="${i}"></span>`).join("")}</div>
        </div>
        <div class="grid-wrap"><div class="seq" role="group" aria-label="Step sequencer">
          <span class="lab"></span>${Array.from({ length: 16 }, (_, i) => `<span class="lab" style="justify-content:center;font-size:9px">${i + 1}</span>`).join("")}
          ${TRACKS.map((t, ti) => `<span class="lab">${t}<button data-mute="${ti}" class="${muted[ti] ? "on" : ""}">M</button><button data-solo="${ti}" class="${solo[ti] ? "on" : ""}">S</button></span>
            ${Array.from({ length: 16 }, (_, si) => `<button class="step ${si % 4 === 0 ? "beat" : ""} ${state.steps[ti][si] ? "on" : ""}" data-t="${ti}" data-s="${si}" aria-label="${t} step ${si + 1} ${state.steps[ti][si] ? "on" : "off"}" aria-pressed="${state.steps[ti][si]}"></button>`).join("")}`).join("")}
        </div></div>
      </section>
      <div class="two">
        <section class="card"><h2>Patterns <span>${pats.length} shown</span></h2><button class="btn primary" id="primaryAction" style="margin-bottom:10px">Save pattern</button>
          <div id="patList">${pats.map((p) => `<div class="pattern" data-item data-name="${esc(p.name)}"><div><div class="name">${esc(p.name)}</div><div class="meta">${p.bars} bar · ${p.tempo} BPM · ${esc(p.tag)}</div></div><button class="btn small" data-load="${p.id}">Load</button></div>`).join("") || '<p class="empty">No patterns match.</p>'}</div>
        </section>
        <section class="card"><h2>Session</h2>
          <p class="sub" style="margin:0 0 10px">Current grid is saved locally. Load a pattern to continue an idea.</p>
          <div class="pattern"><div><div class="name">${state.steps.flat().filter(Boolean).length} active steps</div><div class="meta">${state.tempo} BPM · ${TRACKS.length} tracks</div></div><button class="btn small" id="clearGrid">Clear</button></div>
          <div class="pattern"><div><div class="name">Selected kit</div><div class="meta">${esc((KITS.find((k) => k.id === state.kit) || KITS[0]).name)}</div></div><a class="btn small" href="#/kits">Change</a></div>
        </section>
      </div>`;
    bindStudio();
  }

  function bindStudio() {
    el("playBtn").addEventListener("click", () => {
      if (playing) { stopTimer(); render(); return; }
      playing = true; el("playBtn").textContent = "■ STOP";
      timer = setInterval(() => {
        playhead = (playhead + 1) % 16;
        document.querySelectorAll(".step").forEach((s) => s.classList.toggle("played", Number(s.dataset.s) === playhead));
        document.querySelectorAll(".beat").forEach((b, i) => b.classList.toggle("on", i === Math.floor(playhead / 4)));
      }, Math.round(60000 / state.tempo / 4));
    });
    el("tempoIn").addEventListener("change", (e) => { state.tempo = Math.max(60, Math.min(180, parseInt(e.target.value || "120", 10))); save(); if (playing) { stopTimer(); render(); } });
    el("appMain").querySelectorAll(".step").forEach((b) => b.addEventListener("click", () => {
      const t = +b.dataset.t, s = +b.dataset.s;
      state.steps[t][s] = !state.steps[t][s];
      b.classList.toggle("on", state.steps[t][s]); b.setAttribute("aria-pressed", String(state.steps[t][s]));
      b.setAttribute("aria-label", `${TRACKS[t]} step ${s + 1} ${state.steps[t][s] ? "on" : "off"}`); save();
    }));
    el("appMain").querySelectorAll("[data-mute]").forEach((b) => b.addEventListener("click", () => { muted[b.dataset.mute] = !muted[b.dataset.mute]; b.classList.toggle("on", muted[b.dataset.mute]); }));
    el("appMain").querySelectorAll("[data-solo]").forEach((b) => b.addEventListener("click", () => { solo[b.dataset.solo] = !solo[b.dataset.solo]; b.classList.toggle("on", solo[b.dataset.solo]); }));
    el("appMain").querySelectorAll("[data-load]").forEach((b) => b.addEventListener("click", () => {
      const p = state.patterns.find((x) => x.id === b.dataset.load);
      if (!p) return;
      state.steps = p.steps.map((r) => r.slice()); state.tempo = p.tempo; save(); stopTimer(); render(); notify(`Loaded ${p.name}`);
    }));
    el("clearGrid").addEventListener("click", () => { state.steps = EMPTY(); save(); render(); notify("Grid cleared"); });
    el("primaryAction").addEventListener("click", openDialog);
  }

  function renderLibrary() {
    const pats = state.patterns.filter(matchPat);
    el("appMain").innerHTML = `
      <h1>Library</h1><p class="sub">Saved patterns. Load, duplicate, or remove.</p>
      <section class="card"><div class="table-wrap"><table><thead><tr><th>Pattern</th><th>Tag</th><th class="num">Bars</th><th class="num">BPM</th><th>Edited</th><th>Actions</th></tr></thead>
      <tbody>${pats.map((p) => `<tr data-item data-name="${esc(p.name)}"><td><strong>${esc(p.name)}</strong></td><td>${esc(p.tag)}</td><td class="num">${p.bars}</td><td class="num">${p.tempo}</td><td>${esc(p.edited)}</td>
        <td><button class="btn small" data-load="${p.id}">Load</button> <button class="btn small" data-dup="${p.id}">Duplicate</button> <button class="btn small" data-del="${p.id}">Delete</button></td></tr>`).join("") || '<tr><td colspan="6" class="empty">No patterns match.</td></tr>'}</tbody></table></div></section>`;
    el("appMain").querySelectorAll("[data-load]").forEach((b) => b.addEventListener("click", () => {
      const p = state.patterns.find((x) => x.id === b.dataset.load);
      if (p) { state.steps = p.steps.map((r) => r.slice()); state.tempo = p.tempo; save(); location.hash = "#/studio"; notify(`Loaded ${p.name}`); }
    }));
    el("appMain").querySelectorAll("[data-dup]").forEach((b) => b.addEventListener("click", () => {
      const p = state.patterns.find((x) => x.id === b.dataset.dup);
      if (p) { state.patterns.unshift({ ...p, id: "pat" + Date.now(), name: p.name + " copy", edited: "just now", steps: p.steps.map((r) => r.slice()) }); save(); render(); notify("Pattern duplicated"); }
    }));
    el("appMain").querySelectorAll("[data-del]").forEach((b) => b.addEventListener("click", () => {
      state.patterns = state.patterns.filter((x) => x.id !== b.dataset.del); save(); render(); notify("Pattern deleted");
    }));
  }

  function renderKits() {
    el("appMain").innerHTML = `
      <h1>Kits</h1><p class="sub">Sound kits loaded into the studio. Select one to program against.</p>
      <section class="card">
        ${KITS.map((k) => `<div class="kit ${state.kit === k.id ? "on" : ""}" data-item data-name="${esc(k.name)}">
          <div><div class="name">${esc(k.name)}</div><div class="kind">${esc(k.kind)} · ${esc(k.author)} · ${k.steps} steps</div></div>
          <div style="display:flex;gap:8px;align-items:center"><span class="kind">${esc(k.character)}</span><button class="btn small" data-kit="${k.id}">${state.kit === k.id ? "Selected" : "Select"}</button></div>
        </div>`).join("")}
      </section>`;
    el("appMain").querySelectorAll("[data-kit]").forEach((b) => b.addEventListener("click", () => {
      state.kit = b.dataset.kit; save(); render(); notify("Kit selected");
    }));
  }

  function render() {
    if (route === "library") renderLibrary(); else if (route === "kits") renderKits(); else renderStudio();
    document.querySelectorAll("a[data-nav]").forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#/" + route));
  }
  function notify(msg) { const s = el("appStatus"); s.textContent = msg; s.classList.add("show"); clearTimeout(notify.t); notify.t = setTimeout(() => s.classList.remove("show"), 2000); }

  function openDialog() { lastFocus = document.activeElement; el("appDialog").hidden = false; el("patternName").value = ""; el("patternName").focus(); }
  function closeDialog() { el("appDialog").hidden = true; if (lastFocus) lastFocus.focus(); }

  el("appForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = el("patternName").value.trim();
    if (name.length < 3) { el("patternName").focus(); return; }
    state.patterns.unshift({ id: "pat" + Date.now(), name, bars: +el("patternBars").value, tempo: state.tempo, tag: el("patternTags").value, edited: "just now", steps: state.steps.map((r) => r.slice()) });
    save(); closeDialog(); render(); notify("Pattern saved");
  });
  el("cancelDialog").addEventListener("click", closeDialog);
  el("appDialog").addEventListener("click", (e) => { if (e.target.id === "appDialog") closeDialog(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !el("appDialog").hidden) { e.preventDefault(); closeDialog(); } });
  el("globalSearch").addEventListener("input", (e) => { term = e.target.value.trim(); render(); });
  el("navToggle").addEventListener("click", () => { const open = el("navDrawer").classList.toggle("open"); el("navToggle").setAttribute("aria-expanded", String(open)); });
  el("navDrawer").addEventListener("click", (e) => { if (e.target.matches("a")) { el("navDrawer").classList.remove("open"); el("navToggle").setAttribute("aria-expanded", "false"); } });
  function go() {
    stopTimer();
    const h = (location.hash || "#/studio").replace(/^#\//, "").split("/")[0];
    route = ["studio", "library", "kits"].includes(h) ? h : "studio";
    term = el("globalSearch").value.trim();
    if (route !== "studio" && route !== "library") term = "";
    render();
  }
  window.addEventListener("hashchange", go);
  go();
})();
