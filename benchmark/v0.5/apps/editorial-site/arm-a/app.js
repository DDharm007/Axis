(function () {
  "use strict";
  const KEY = "longway.v05.armA";
  const STORIES = [
    { id: "s1", title: "The Slow Coast", region: "Atlantic", year: 2026, author: "Mara Ellison", reading: 14, dek: "Three weeks walking the Atlantic edge of Portugal, where the road ends and the weather begins.", color: "#c9b8a3", pull: "The coast does not reward speed. It rewards attention." },
    { id: "s2", title: "Night Train to Somewhere", region: "Nordic", year: 2025, author: "Jonas Vik", reading: 11, dek: "A sleeper carriage through a country that keeps its lights low and its distances long.", color: "#a8b3b8", pull: "By morning the landscape had changed without waking me." },
    { id: "s3", title: "Salt Roads of the Interior", region: "Inland", year: 2026, author: "Priya Raman", reading: 18, dek: "Following the old trade routes that carried salt, news, and arguments across the plateau.", color: "#cbb27e", pull: "Every road here is an argument about water." },
    { id: "s4", title: "A Ferry, Twice", region: "Mediterranean", year: 2024, author: "Elena Rossi", reading: 9, dek: "The same crossing in two seasons, and what the water remembers between them.", color: "#94b4c4", pull: "The island is smaller the second time, and larger." },
    { id: "s5", title: "The Quiet Archipelago", region: "Pacific", year: 2025, author: "Tomas Ahn", reading: 16, dek: "Six islands, one post office, and a timetable that depends on the tide.", color: "#9fb6a8", pull: "The boat leaves when it leaves, and everyone knows it." },
    { id: "s6", title: "Maps for Walking", region: "Inland", year: 2023, author: "Ada Brooks", reading: 12, dek: "What a map leaves out is usually the reason to go.", color: "#b5a99a", pull: "A good map is a promise that the ground keeps." }
  ];
  const state = load();
  let route = "home", term = "", region = "All", year = "All", lastFocus = null;
  const el = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  function load() {
    try { const s = JSON.parse(localStorage.getItem(KEY) || "null"); return { pitches: s && s.pitches ? s.pitches : [{ id: "pt1", title: "Winter buses of the Faroe Islands", region: "Nordic", note: "Timing the weather, not the timetable.", date: "Nov 28" }] }; }
    catch { return { pitches: [] }; }
  }
  function save() { localStorage.setItem(KEY, JSON.stringify({ pitches: state.pitches })); }
  const match = (s) => !term || (s.title + " " + s.region + " " + s.author).toLowerCase().includes(term.toLowerCase());
  const matchPitch = (p) => !term || (p.title + " " + p.region).toLowerCase().includes(term.toLowerCase());

  function routeArt(color, seed) {
    const y0 = 60 + seed * 8;
    const points = [0, 1, 2, 3].map((i) => ({ x: 60 + i * 82, y: 200 - i * (18 + seed * 3) }));
    return `<svg class="route" viewBox="0 0 400 300" role="img" aria-label="Route diagram">
      <rect width="400" height="300" fill="${color}" opacity=".55"/>
      <path d="M30 ${240 - seed * 12} C 90 ${160 - seed * 6}, 150 ${250 - seed * 8}, 210 ${150 - seed * 4} S 330 ${90 + seed * 6}, 372 ${y0}" fill="none" stroke="#111" stroke-width="1.5" stroke-dasharray="5 5"/>
      ${points.map((p, i) => `<circle cx="${p.x}" cy="${p.y}" r="4" fill="#b3251c"/><text x="${p.x}" y="${p.y + 13}" font-family="Consolas, monospace" font-size="9" fill="#111">0${i + 1}</text>`).join("")}
      <text x="30" y="24" font-family="Consolas, monospace" font-size="10" fill="#111">ROUTE ${seed + 1} · ${["ATL", "NRD", "INL", "MED", "PAC"][seed % 5]}</text>
    </svg>`;
  }

  function renderHome() {
    const f = STORIES[0];
    const list = STORIES.filter(match);
    const pitches = state.pitches.filter(matchPitch);
    el("appMain").innerHTML = `
      <div class="kicker">Issue 27 · December 2026</div>
      <div class="feature">
        <div>
          <a href="#/article/${f.id}"><div class="cover">${routeArt(f.color, 0)}</div></a>
        </div>
        <div>
          <div class="meta">${f.region} · ${f.reading} min read</div>
          <h2><a href="#/article/${f.id}">${esc(f.title)}</a></h2>
          <p>${esc(f.dek)}</p>
          <div class="meta">By ${esc(f.author)}</div>
        </div>
      </div>
      <div class="section">
        <section>
          <h3>Latest stories</h3>
          ${list.map((s, i) => `<a class="story" data-item data-name="${esc(s.title)}" href="#/article/${s.id}">
            <span class="idx">${String(i + 1).padStart(2, "0")}</span>
            <span><h4>${esc(s.title)}</h4><span class="dekline">${esc(s.dek)}</span></span>
            <span class="rt">${s.reading} min</span></a>`).join("") || '<p class="empty">No stories match your search.</p>'}
          <p style="margin-top:16px"><a class="btn" href="#/archive">Browse the archive →</a></p>
        </section>
        <aside class="pitchbox">
          <h3>Pitch desk</h3>
          <p>We publish four features an issue. Send a single paragraph and a working title.</p>
          <button class="btn primary" id="primaryAction">Submit a pitch</button>
          <div style="margin-top:14px" id="pitchList">
            ${pitches.map((p) => `<div class="pitch" data-item data-name="${esc(p.title)}"><div class="t">${esc(p.title)}</div><div class="m">${esc(p.region)} · ${esc(p.date)}</div></div>`).join("") || '<p class="empty">No pitches for this search.</p>'}
          </div>
        </aside>
      </div>`;
    el("primaryAction").addEventListener("click", openDialog);
  }

  function renderArticle() {
    const id = location.hash.split("/")[2] || STORIES[0].id;
    const s = STORIES.find((x) => x.id === id) || STORIES[0];
    const related = STORIES.filter((x) => x.id !== s.id).slice(0, 3);
    el("appMain").innerHTML = `
      <article class="article">
        <div class="head">
          <div class="kicker">${s.region} · ${s.year}</div>
          <h1>${esc(s.title)}</h1>
          <p class="dek">${esc(s.dek)}</p>
          <div class="byline">By ${esc(s.author)} · ${s.reading} min read</div>
        </div>
        <div class="body">
          <p>The first thing the place does is take away your sense of schedule. The bus runs when it runs; the shop opens after the boat; the weather decides what counts as a road. You can fight this for a day or two, and then you stop, and the trip begins.</p>
          <p>What follows is not a route so much as a set of decisions made in the presence of a landscape. Where to sleep, when to walk, which detour is worth the extra hour. The ${s.region.toLowerCase()} edge rewards the traveler who leaves room for the answer to change.</p>
          <div class="figure">${routeArt(s.color, STORIES.indexOf(s))}<figcaption>Fig. 1 — Working route, redrawn on return. Distances are approximate; weather is not.</figcaption></div>
          <blockquote class="pull">“${esc(s.pull)}”</blockquote>
          <p>By the end, the map is less a record of where I went than a record of what I noticed. The villages that looked identical on paper turned out to differ by one bakery, one bus stop, one person willing to explain the tide. That is the whole argument for going slowly.</p>
        </div>
        <div class="related">
          ${related.map((r) => `<a href="#/article/${r.id}"><div class="rk">${r.region} · ${r.reading} min</div><div class="rt">${esc(r.title)}</div></a>`).join("")}
        </div>
      </article>`;
  }

  function renderArchive() {
    const list = STORIES.filter((s) => (region === "All" || s.region === region) && (year === "All" || String(s.year) === year) && match(s));
    el("appMain").innerHTML = `
      <div class="kicker">The archive</div>
      <h1>All stories</h1>
      <p class="dek">Every feature we have published, by region and year.</p>
      <div class="filters">
        ${["All", "Atlantic", "Nordic", "Inland", "Mediterranean", "Pacific"].map((r) => `<button class="chip ${region === r ? "on" : ""}" data-region="${r}">${r}</button>`).join("")}
        <select id="yearSel" aria-label="Filter by year"><option>All</option>${[2026, 2025, 2024, 2023].map((y) => `<option${String(y) === year ? " selected" : ""}>${y}</option>`).join("")}</select>
        <span class="meta" style="margin-left:auto">${list.length} stories</span>
      </div>
      <div class="table-wrap"><table><thead><tr><th>Title</th><th>Region</th><th class="num">Year</th><th>Author</th><th class="num">Read</th></tr></thead>
      <tbody>${list.map((s) => `<tr data-item data-name="${esc(s.title)}"><td><a href="#/article/${s.id}"><strong>${esc(s.title)}</strong></a></td><td>${s.region}</td><td class="num">${s.year}</td><td>${esc(s.author)}</td><td class="num">${s.reading} min</td></tr>`).join("") || '<tr><td colspan="5" class="empty">No stories in this view.</td></tr>'}</tbody></table></div>`;
    el("appMain").querySelectorAll("[data-region]").forEach((b) => b.addEventListener("click", () => { region = b.dataset.region; render(); }));
    el("yearSel").addEventListener("change", (e) => { year = e.target.value; render(); });
  }

  function render() {
    if (route === "article") renderArticle(); else if (route === "archive") renderArchive(); else renderHome();
    document.querySelectorAll("a[data-nav]").forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#/" + route));
    updateProgress();
  }
  function updateProgress() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    el("progress").style.width = max > 0 ? Math.min(100, (window.scrollY / max) * 100) + "%" : "0";
  }
  function notify(msg) { const s = el("appStatus"); s.textContent = msg; s.classList.add("show"); clearTimeout(notify.t); notify.t = setTimeout(() => s.classList.remove("show"), 2200); }

  function openDialog() { lastFocus = document.activeElement; el("appDialog").hidden = false; el("pitchTitle").value = ""; el("pitchTitle").focus(); }
  function closeDialog() { el("appDialog").hidden = true; if (lastFocus) lastFocus.focus(); }

  el("appForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const title = el("pitchTitle").value.trim();
    if (title.length < 3) { el("pitchTitle").focus(); return; }
    state.pitches.unshift({ id: "pt" + Date.now(), title, region: el("pitchRegion").value, note: el("pitchNote").value.trim(), date: "Today" });
    save(); closeDialog(); render(); notify("Pitch sent to the editors");
  });
  el("cancelDialog").addEventListener("click", closeDialog);
  el("appDialog").addEventListener("click", (e) => { if (e.target.id === "appDialog") closeDialog(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !el("appDialog").hidden) { e.preventDefault(); closeDialog(); } });
  el("globalSearch").addEventListener("input", (e) => { term = e.target.value.trim(); render(); });
  window.addEventListener("scroll", updateProgress, { passive: true });
  el("navToggle").addEventListener("click", () => { const open = el("navDrawer").classList.toggle("open"); el("navToggle").setAttribute("aria-expanded", String(open)); });
  el("navDrawer").addEventListener("click", (e) => { if (e.target.matches("a")) { el("navDrawer").classList.remove("open"); el("navToggle").setAttribute("aria-expanded", "false"); } });
  function go() {
    const parts = (location.hash || "#/home").replace(/^#\//, "").split("/");
    route = ["home", "article", "archive"].includes(parts[0]) ? parts[0] : "home";
    term = el("globalSearch").value.trim();
    render();
  }
  window.addEventListener("hashchange", go);
  go();
})();
