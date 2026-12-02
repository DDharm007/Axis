(function () {
  "use strict";
  const KEY = "harbor.v05.armA";
  const SITES = [
    { id: "SF-01", name: "South San Francisco", lead: "Dana Ortiz", capacity: 78, backlog: 42, sla: 3 },
    { id: "DAL-02", name: "Dallas Metro", lead: "Marcus Reed", capacity: 91, backlog: 57, sla: 4 },
    { id: "NJ-03", name: "New Jersey Hub", lead: "Ivy Chen", capacity: 62, backlog: 29, sla: 0 }
  ];
  const SEED_TASKS = [
    { id: "HB-104", title: "Replenish aisle 4 pick faces", site: "DAL-02", type: "Replenish", priority: "high", age: "42m", status: "queued", owner: "M. Reed" },
    { id: "HB-103", title: "Repack damaged inbound pallet", site: "SF-01", type: "Return", priority: "medium", age: "1h 10m", status: "active", owner: "D. Ortiz" },
    { id: "HB-102", title: "Cycle count zone B", site: "NJ-03", type: "Count", priority: "low", age: "1h 42m", status: "queued", owner: "I. Chen" },
    { id: "HB-101", title: "Dock 7 seal inspection", site: "DAL-02", type: "Dock", priority: "high", age: "2h 04m", status: "blocked", owner: "M. Reed" },
    { id: "HB-100", title: "Clear outbound staging lane", site: "SF-01", type: "Pick", priority: "medium", age: "2h 30m", status: "done", owner: "D. Ortiz" },
    { id: "HB-099", title: "Replenish cold-chain totes", site: "NJ-03", type: "Replenish", priority: "high", age: "3h 12m", status: "active", owner: "I. Chen" }
  ];
  const state = load();
  let route = "command", term = "", filter = "all", editing = null, lastFocus = null;
  const el = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  function load() {
    try { const s = JSON.parse(localStorage.getItem(KEY) || "null"); return { tasks: s && s.tasks ? s.tasks : SEED_TASKS.slice() }; }
    catch { return { tasks: SEED_TASKS.slice() }; }
  }
  function save() { localStorage.setItem(KEY, JSON.stringify({ tasks: state.tasks })); }
  const match = (s) => !term || s.toLowerCase().includes(term.toLowerCase());

  function lineSvg(values) {
    const w = 620, h = 170, pad = 16, max = Math.max(...values), min = Math.min(...values);
    const pts = values.map((v, i) => [pad + (i / (values.length - 1)) * (w - pad * 2), h - 24 - ((v - min) / (max - min || 1)) * (h - 48)]);
    const d = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
    const area = d + ` L${w - pad} ${h - 24} L${pad} ${h - 24} Z`;
    const labels = ["00", "06", "12", "18"].map((t, i) => `<text x="${pad + (i / 3) * (w - pad * 2)}" y="${h - 8}" fill="#5b6670" font-size="10">${t}</text>`).join("");
    return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Throughput by hour"><path d="${area}" fill="rgba(194,65,12,.12)"/><path d="${d}" fill="none" stroke="#c2410c" stroke-width="2"/>${labels}</svg>`;
  }

  function chips() {
    return ["all", "queued", "active", "blocked", "done"].map((s) => `<button class="chip ${filter === s ? "on" : ""}" data-filter="${s}">${s === "all" ? "All" : s}</button>`).join("");
  }

  function taskRows(list, withActions) {
    return list.map((t) => `<tr data-item data-name="${esc(t.id)} ${esc(t.title)}">
      <td><strong>${esc(t.id)}</strong><div style="font-size:11px;color:var(--muted)">${esc(t.type)}</div></td>
      <td>${esc(t.title)}</td><td>${esc(t.site)}</td>
      <td><span class="tag ${t.priority}">${t.priority}</span></td>
      <td><span class="tag ${t.status}">${t.status}</span></td>
      <td class="num">${esc(t.age)}</td><td>${esc(t.owner)}</td>
      ${withActions ? `<td><button class="btn small" data-edit="${t.id}">Edit</button> <button class="btn small" data-del="${t.id}">Delete</button></td>` : ""}
    </tr>`).join("");
  }

  function renderCommand() {
    const list = state.tasks.filter((t) => (filter === "all" || t.status === filter) && match(t.id + " " + t.title + " " + t.site));
    const queued = state.tasks.filter((t) => t.status === "queued").length;
    const active = state.tasks.filter((t) => t.status === "active").length;
    const blocked = state.tasks.filter((t) => t.status === "blocked").length;
    el("appMain").innerHTML = `
      <h1>Command</h1><p class="sub">Fulfillment network state for the current shift.</p>
      <div class="grid kpis">
        <div class="card kpi"><div class="lab">Queue depth</div><div class="val">${queued + active}</div><div class="hint">${queued} queued · ${active} active</div></div>
        <div class="card kpi"><div class="lab">SLA at risk</div><div class="val">${blocked + 4}</div><div class="hint">2 sites flagged</div></div>
        <div class="card kpi"><div class="lab">Staff on shift</div><div class="val">34</div><div class="hint">6 leads · 28 associates</div></div>
        <div class="card kpi"><div class="lab">Throughput / h</div><div class="val">2,480</div><div class="hint">target 2,300</div></div>
      </div>
      <div class="two">
        <section class="card"><h2>Throughput <span>last 24h</span></h2>${lineSvg([1420, 1310, 1180, 1090, 1260, 1720, 2260, 2480, 2510, 2390, 2180, 1640])}</section>
        <section class="card"><h2>Site SLA risk</h2>
          ${SITES.map((s) => `<div style="padding:8px 0;border-bottom:1px solid var(--line)"><div class="row2"><span><strong>${s.id}</strong> ${s.capacity}% capacity</span><span>${s.sla} at risk</span></div><div class="bar ${s.capacity > 85 ? "warn" : ""}"><i style="width:${s.capacity}%"></i></div></div>`).join("")}
        </section>
      </div>
      <section class="card"><div class="toolbar"><h2>Work queue <span>${list.length} shown</span></h2><button class="btn primary" id="primaryAction">New task</button></div>
        <div class="chips" style="margin-bottom:10px">${chips()}</div>
        <div class="table-wrap"><table><thead><tr><th>ID</th><th>Task</th><th>Site</th><th>Priority</th><th>Status</th><th class="num">Age</th><th>Owner</th></tr></thead>
        <tbody>${taskRows(list, false) || '<tr><td colspan="7" class="empty">No tasks match this view.</td></tr>'}</tbody></table></div>
      </section>`;
    bindCommon();
  }

  function renderSites() {
    el("appMain").innerHTML = `
      <h1>Sites</h1><p class="sub">Capacity, backlog, and today's work by facility.</p>
      <div class="sitecards">
        ${SITES.map((s) => `<section class="card site"><div class="head"><span class="name">${s.id} · ${s.name}</span><span class="tag ${s.capacity > 85 ? "high" : "low"}">${s.capacity}%</span></div>
          <div class="lead">Lead: ${s.lead}</div><div class="bar ${s.capacity > 85 ? "warn" : ""}"><i style="width:${s.capacity}%"></i></div>
          <div class="row2"><span>Capacity</span><span>${s.backlog} open tasks · ${s.sla} SLA risk</span></div></section>`).join("")}
      </div>
      <section class="card"><h2>Current work by site</h2><div class="table-wrap"><table><thead><tr><th>Site</th><th>Task</th><th>Status</th><th>Owner</th></tr></thead>
        <tbody>${state.tasks.filter((t) => t.status !== "done").map((t) => `<tr data-item><td>${t.site}</td><td>${esc(t.title)}</td><td><span class="tag ${t.status}">${t.status}</span></td><td>${esc(t.owner)}</td></tr>`).join("")}</tbody></table></div>
      </section>`;
    bindCommon();
  }

  function renderTasks() {
    const list = state.tasks.filter((t) => (filter === "all" || t.status === filter) && match(t.id + " " + t.title + " " + t.site));
    el("appMain").innerHTML = `
      <h1>Tasks</h1><p class="sub">Create, edit, advance, or remove queue work.</p>
      <div class="toolbar"><div class="chips">${chips()}</div><button class="btn primary" id="primaryAction">New task</button></div>
      <section class="card"><div class="table-wrap"><table><thead><tr><th>ID</th><th>Task</th><th>Site</th><th>Priority</th><th>Status</th><th class="num">Age</th><th>Owner</th><th>Actions</th></tr></thead>
        <tbody>${taskRows(list, true) || '<tr><td colspan="8" class="empty">No tasks match.</td></tr>'}</tbody></table></div></section>`;
    bindCommon();
    el("appMain").querySelectorAll("[data-edit]").forEach((b) => b.addEventListener("click", () => openDialog(b.dataset.edit)));
    el("appMain").querySelectorAll("[data-del]").forEach((b) => b.addEventListener("click", () => {
      state.tasks = state.tasks.filter((t) => t.id !== b.dataset.del); save(); render(); notify("Task deleted");
    }));
  }

  function bindCommon() {
    const p = el("primaryAction");
    if (p) p.addEventListener("click", () => openDialog(null));
    el("appMain").querySelectorAll("[data-filter]").forEach((b) => b.addEventListener("click", () => { filter = b.dataset.filter; render(); }));
  }

  function render() {
    if (route === "sites") renderSites(); else if (route === "tasks") renderTasks(); else renderCommand();
    document.querySelectorAll("a[data-nav]").forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#/" + route));
  }
  function notify(msg) { const s = el("appStatus"); s.textContent = msg; s.classList.add("show"); clearTimeout(notify.t); notify.t = setTimeout(() => s.classList.remove("show"), 2000); }

  function openDialog(id) {
    lastFocus = document.activeElement; editing = id || null;
    const t = id ? state.tasks.find((x) => x.id === id) : null;
    el("dialogTitle").textContent = t ? "Edit task" : "New task";
    el("appForm").querySelector('button[type="submit"]').textContent = t ? "Save task" : "Create task";
    el("taskTitle").value = t ? t.title : "";
    el("taskSite").value = t ? t.site : "SF-01";
    el("taskPriority").value = t ? t.priority : "high";
    el("appDialog").hidden = false; el("taskTitle").focus();
  }
  function closeDialog() { el("appDialog").hidden = true; if (lastFocus) lastFocus.focus(); }

  el("appForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const title = el("taskTitle").value.trim();
    if (title.length < 3) { el("taskTitle").focus(); return; }
    if (editing) {
      const t = state.tasks.find((x) => x.id === editing);
      if (t) { t.title = title; t.site = el("taskSite").value; t.priority = el("taskPriority").value; }
      notify("Task updated");
    } else {
      state.tasks.unshift({ id: "HB-" + (105 + state.tasks.length), title, site: el("taskSite").value, type: "Manual", priority: el("taskPriority").value, age: "0m", status: "queued", owner: "M. Reed" });
      notify("Task created");
    }
    save(); closeDialog(); render();
  });
  el("cancelDialog").addEventListener("click", closeDialog);
  el("appDialog").addEventListener("click", (e) => { if (e.target.id === "appDialog") closeDialog(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !el("appDialog").hidden) { e.preventDefault(); closeDialog(); } });
  el("globalSearch").addEventListener("input", (e) => { term = e.target.value.trim(); render(); });
  el("navToggle").addEventListener("click", () => {
    const open = el("navDrawer").classList.toggle("open");
    el("navToggle").setAttribute("aria-expanded", String(open));
  });
  el("navDrawer").addEventListener("click", (e) => { if (e.target.matches("a")) { el("navDrawer").classList.remove("open"); el("navToggle").setAttribute("aria-expanded", "false"); } });
  function go() {
    const h = (location.hash || "#/command").replace(/^#\//, "").split("/")[0];
    route = ["command", "sites", "tasks"].includes(h) ? h : "command";
    term = el("globalSearch").value.trim(); render();
  }
  window.addEventListener("hashchange", go);
  go();
})();
