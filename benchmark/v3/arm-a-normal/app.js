/* ATLAS — Arm A: normal one-pass build (generic dashboard approach). */
(function () {
  const KEY = "atlas.v3.armA";
  const STATUSES = ["todo", "inprogress", "review", "done"];
  const PRIORITIES = ["low", "medium", "high", "urgent"];
  const STATUS_LABEL = { todo: "To do", inprogress: "In progress", review: "Review", done: "Done" };

  const seed = () => ({
    projects: [
      { id: "p1", name: "Orbit Platform", key: "ORB", lead: "Maya Chen", due: "2026-12-18", risk: "medium" },
      { id: "p2", name: "Billing Revamp", key: "BIL", lead: "Sam Okafor", due: "2026-12-09", risk: "high" },
      { id: "p3", name: "Mobile App v3", key: "MOB", lead: "Priya Nair", due: "2027-01-14", risk: "low" },
      { id: "p4", name: "Data Pipeline", key: "DAT", lead: "Liam Weiss", due: "2027-02-02", risk: "medium" }
    ],
    team: [
      { id: "t1", name: "Maya Chen", role: "Staff Engineer", capacity: 40 },
      { id: "t2", name: "Sam Okafor", role: "Backend", capacity: 40 },
      { id: "t3", name: "Priya Nair", role: "Frontend", capacity: 40 },
      { id: "t4", name: "Liam Weiss", role: "Data", capacity: 40 },
      { id: "t5", name: "Ada Brooks", role: "SRE", capacity: 36 }
    ],
    tasks: [
      { id: "k1", title: "Fix flaky checkout test", projectId: "p2", status: "todo", priority: "urgent", assignee: "t2", due: "2026-12-04", points: 3 },
      { id: "k2", title: "Design usage-based pricing model", projectId: "p2", status: "inprogress", priority: "high", assignee: "t1", due: "2026-12-08", points: 8 },
      { id: "k3", title: "Migrate invoices to new schema", projectId: "p2", status: "review", priority: "high", assignee: "t2", due: "2026-12-06", points: 5 },
      { id: "k4", title: "Build team workload heatmap", projectId: "p1", status: "inprogress", priority: "medium", assignee: "t3", due: "2026-12-11", points: 5 },
      { id: "k5", title: "Command palette keyboard nav", projectId: "p1", status: "todo", priority: "medium", assignee: "t3", due: "2026-12-15", points: 3 },
      { id: "k6", title: "Add project risk scoring", projectId: "p1", status: "done", priority: "high", assignee: "t1", due: "2026-11-29", points: 5 },
      { id: "k7", title: "Offline cache for mobile", projectId: "p3", status: "inprogress", priority: "high", assignee: "t3", due: "2026-12-19", points: 8 },
      { id: "k8", title: "Push notification permissions", projectId: "p3", status: "todo", priority: "low", assignee: "t5", due: "2027-01-05", points: 2 },
      { id: "k9", title: "Fix nav overflow on tablet", projectId: "p3", status: "review", priority: "medium", assignee: "t5", due: "2026-12-10", points: 2 },
      { id: "k10", title: "Stream ingestion backpressure", projectId: "p4", status: "inprogress", priority: "urgent", assignee: "t4", due: "2026-12-07", points: 8 },
      { id: "k11", title: "Schema registry integration", projectId: "p4", status: "todo", priority: "medium", assignee: "t4", due: "2026-12-22", points: 5 },
      { id: "k12", title: "Data quality alerts", projectId: "p4", status: "done", priority: "medium", assignee: "t4", due: "2026-11-27", points: 3 },
      { id: "k13", title: "Audit log retention policy", projectId: "p1", status: "done", priority: "low", assignee: "t5", due: "2026-11-25", points: 2 },
      { id: "k14", title: "SLO dashboard for API", projectId: "p1", status: "todo", priority: "high", assignee: "t5", due: "2026-12-13", points: 3 }
    ]
  });

  let state = load();
  let ui = { view: "list", query: "", statusFilter: "all" };
  let editingId = null;

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) { /* ignore */ }
    return seed();
  }
  function save() { localStorage.setItem(KEY, JSON.stringify(state)); }
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const byId = (arr, id) => arr.find((x) => x.id === id);
  const name = (id) => (byId(state.team, id) || {}).name || "Unassigned";
  const proj = (id) => byId(state.projects, id) || {};
  function initials(n) { return n.split(" ").map((p) => p[0]).join(""); }
  function fmt(d) { if (!d) return "—"; const dt = new Date(d + "T00:00:00"); return dt.toLocaleDateString(undefined, { month: "short", day: "numeric" }); }

  function metrics() {
    const t = state.tasks;
    const done = t.filter((x) => x.status === "done").length;
    const inprog = t.filter((x) => x.status === "inprogress").length;
    const review = t.filter((x) => x.status === "review").length;
    const open = t.length - done;
    const urgent = t.filter((x) => x.priority === "urgent" && x.status !== "done").length;
    return { done, inprog, review, open, urgent, total: t.length };
  }
  function projProgress(pid) {
    const ts = state.tasks.filter((t) => t.projectId === pid);
    if (!ts.length) return 0;
    return Math.round((ts.filter((t) => t.status === "done").length / ts.length) * 100);
  }
  function workload(tid) {
    return state.tasks.filter((t) => t.assignee === tid && t.status !== "done").reduce((a, t) => a + t.points, 0);
  }

  function areaChart(vals, w, h, color) {
    const max = Math.max.apply(null, vals.concat([1]));
    const step = w / (vals.length - 1);
    const pts = vals.map((v, i) => [i * step, h - (v / max) * (h - 10) - 5]);
    const line = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
    const area = line + " L " + w + " " + h + " L 0 " + h + " Z";
    return '<svg viewBox="0 0 ' + w + " " + h + '" width="100%" height="' + h + '" preserveAspectRatio="none" role="img" aria-label="Throughput trend">' +
      '<path d="' + area + '" fill="' + color + '22"/>' +
      '<path d="' + line + '" fill="none" stroke="' + color + '" stroke-width="2.5" stroke-linejoin="round"/>' +
      "</svg>";
  }
  function throughputSeries() {
    // Derive an 8-point series from real task points grouped into buckets.
    const buckets = new Array(8).fill(0);
    state.tasks.forEach((t, i) => { buckets[i % 8] += t.points; });
    return buckets;
  }

  function setActive(view) {
    document.querySelectorAll("#nav a").forEach((a) => a.classList.toggle("active", a.dataset.view === view));
  }

  function render() {
    const view = (location.hash.replace("#/", "") || "command").split("?")[0];
    setActive(view);
    const root = document.getElementById("view");
    if (view === "projects") root.innerHTML = renderProjects();
    else if (view === "tasks") root.innerHTML = renderTasks();
    else if (view === "team") root.innerHTML = renderTeam();
    else root.innerHTML = renderCommand();
    bindView();
  }

  function renderCommand() {
    const m = metrics();
    const risk = state.tasks.filter((t) => (t.priority === "urgent" || t.priority === "high") && t.status !== "done").slice(0, 6);
    const series = throughputSeries();
    return (
      '<h1>Command Center</h1><p class="sub">Overview of engineering delivery and risk.</p>' +
      '<div class="kpis">' +
        kpi("Open tasks", m.open, "+2 this week") +
        kpi("In progress", m.inprog, "across 4 projects") +
        kpi("In review", m.review, "waiting on review") +
        kpi("Done", m.done, "this cycle") +
      "</div>" +
      '<div class="grid2">' +
        '<div class="card"><h3>Throughput (points)</h3>' + areaChart(series, 600, 200, "#6d5efc") + "</div>" +
        '<div class="card"><h3>At-risk work</h3>' + riskList(risk) + "</div>" +
      "</div>" +
      '<h3 style="margin:8px 0 12px">Projects</h3>' +
      '<div class="projects">' + state.projects.map(projCard).join("") + "</div>"
    );
  }
  function kpi(label, value, delta) {
    return '<div class="kpi"><div class="label">' + label + '</div><div class="value">' + value + '</div><div class="delta">' + esc(delta) + "</div></div>";
  }
  function riskList(items) {
    if (!items.length) return '<div class="muted">No at-risk items.</div>';
    return "<table><tbody>" + items.map((t) =>
      "<tr><td>" + esc(t.title) + '</td><td><span class="tag ' + t.priority + '">' + t.priority + "</span></td><td class=\"right muted\">" + esc(name(t.assignee)) + "</td></tr>"
    ).join("") + "</tbody></table>";
  }
  function projCard(p) {
    const pc = projProgress(p.id);
    return '<div class="proj"><div class="name">' + esc(p.name) + '</div><div class="meta">' + p.key + " · " + esc(p.lead) + '</div>' +
      '<div class="bar"><i style="width:' + pc + '%"></i></div>' +
      '<div class="meta" style="margin-top:8px;display:flex;justify-content:space-between"><span>' + pc + '%</span><span>Due ' + fmt(p.due) + "</span></div></div>";
  }

  function renderProjects() {
    return '<h1>Projects</h1><p class="sub">Active delivery streams and their risk.</p>' +
      '<div class="projects">' + state.projects.map((p) => {
        const pc = projProgress(p.id);
        const count = state.tasks.filter((t) => t.projectId === p.id).length;
        return '<div class="proj"><div class="name">' + esc(p.name) + '</div><div class="meta">' + p.key + " · " + esc(p.lead) + " · " + count + " tasks</div>" +
          '<div class="bar"><i style="width:' + pc + '%"></i></div>' +
          '<div class="meta" style="margin-top:8px;display:flex;justify-content:space-between"><span>' + pc + '% complete</span><span class="tag ' + riskToPri(p.risk) + '">' + p.risk + " risk</span></div></div>";
      }).join("") + "</div>";
  }
  function riskToPri(r) { return r === "high" ? "urgent" : r === "medium" ? "high" : "low"; }

  function filteredTasks() {
    let ts = state.tasks.slice();
    const q = (ui.query || "").toLowerCase().trim();
    if (q) ts = ts.filter((t) => t.title.toLowerCase().includes(q) || name(t.assignee).toLowerCase().includes(q));
    if (ui.statusFilter !== "all") ts = ts.filter((t) => t.status === ui.statusFilter);
    return ts;
  }
  function renderTasks() {
    const ts = filteredTasks();
    const toolbar =
      '<div class="toolbar">' +
      '<input id="taskSearch" placeholder="Search tasks…" value="' + esc(ui.query) + '" aria-label="Search tasks" />' +
      '<select id="statusFilter" aria-label="Filter by status">' +
        ['all'].concat(STATUSES).map((s) => '<option value="' + s + '"' + (ui.statusFilter === s ? " selected" : "") + ">" + (s === "all" ? "All statuses" : STATUS_LABEL[s]) + "</option>").join("") +
      "</select>" +
      '<span class="spacer"></span>' +
      '<button class="btn ghost" id="toggleView">' + (ui.view === "list" ? "Board view" : "List view") + "</button>" +
      '<button class="btn primary" id="newTask">New task</button>' +
      "</div>";
    const body = ui.view === "board" ? kanban(ts) : taskTable(ts);
    return '<h1>Tasks</h1><p class="sub">' + ts.length + " tasks</p>" + toolbar + body;
  }
  function taskTable(ts) {
    if (!ts.length) return '<div class="empty">No tasks match your filters.<br><button class="btn primary" id="emptyNew" style="margin-top:12px">Create a task</button></div>';
    return '<div class="table-wrap"><table><thead><tr><th>Task</th><th>Project</th><th>Status</th><th>Priority</th><th>Assignee</th><th>Due</th></tr></thead><tbody>' +
      ts.map((t) =>
        '<tr data-id="' + t.id + '" style="cursor:pointer">' +
        "<td>" + esc(t.title) + "</td>" +
        "<td>" + esc(proj(t.projectId).name || "—") + "</td>" +
        '<td><span class="tag ' + t.status + '">' + STATUS_LABEL[t.status] + "</span></td>" +
        '<td><span class="tag ' + t.priority + '">' + t.priority + "</span></td>" +
        "<td>" + esc(name(t.assignee)) + "</td>" +
        '<td>' + fmt(t.due) + "</td></tr>"
      ).join("") + "</tbody></table></div>";
  }
  function kanban(ts) {
    return '<div class="board">' + STATUSES.map((s) => {
      const items = ts.filter((t) => t.status === s);
      return '<div class="col"><h4>' + STATUS_LABEL[s] + " (" + items.length + ")</h4>" +
        items.map((t) => '<div class="tcard" data-id="' + t.id + '"><div class="t">' + esc(t.title) + '</div><div class="m"><span class="tag ' + t.priority + '">' + t.priority + "</span> " + esc(name(t.assignee)) + "</div></div>").join("") +
        "</div>";
    }).join("") + "</div>";
  }

  function renderTeam() {
    return '<h1>Team</h1><p class="sub">Current workload by teammate.</p><div class="team">' +
      state.team.map((mem) => {
        const load = workload(mem.id);
        const pc = Math.min(100, Math.round((load / mem.capacity) * 100));
        return '<div class="member"><div class="big">' + initials(mem.name) + '</div><div class="nm">' + esc(mem.name) + '</div><div class="role">' + esc(mem.role) + "</div>" +
          '<div class="bar"><i style="width:' + pc + '%;background:' + (pc > 100 ? "#f04438" : "#6d5efc") + '"></i></div>' +
          '<div class="meta muted" style="margin-top:8px;font-size:12px">' + load + " / " + mem.capacity + " pts assigned</div></div>";
      }).join("") + "</div>";
  }

  function bindView() {
    const gs = document.getElementById("globalSearch");
    if (gs) { gs.value = ui.query; }
    const ts = document.getElementById("taskSearch");
    if (ts) ts.addEventListener("input", (e) => { ui.query = e.target.value; render(); });
    const sf = document.getElementById("statusFilter");
    if (sf) sf.addEventListener("change", (e) => { ui.statusFilter = e.target.value; render(); });
    const tv = document.getElementById("toggleView");
    if (tv) tv.addEventListener("click", () => { ui.view = ui.view === "list" ? "board" : "list"; render(); });
    const nt = document.getElementById("newTask");
    if (nt) nt.addEventListener("click", () => openModal(null));
    const en = document.getElementById("emptyNew");
    if (en) en.addEventListener("click", () => openModal(null));
    document.querySelectorAll("#view [data-id]").forEach((row) => {
      row.addEventListener("click", () => openModal(row.dataset.id));
    });
  }

  // ---- modal ----
  const backdrop = document.getElementById("modalBackdrop");
  const form = document.getElementById("taskForm");
  function fillSelect(el, items, value) {
    el.innerHTML = items.map((i) => '<option value="' + i.value + '"' + (i.value === value ? " selected" : "") + ">" + esc(i.label) + "</option>").join("");
  }
  function openModal(id) {
    editingId = id;
    document.getElementById("modalTitle").textContent = id ? "Edit task" : "New task";
    const t = id ? byId(state.tasks, id) : { title: "", projectId: state.projects[0].id, status: "todo", priority: "medium", assignee: state.team[0].id, due: "", points: 3 };
    form.title.value = t.title;
    fillSelect(form.projectId, state.projects.map((p) => ({ value: p.id, label: p.name })), t.projectId);
    fillSelect(form.status, STATUSES.map((s) => ({ value: s, label: STATUS_LABEL[s] })), t.status);
    fillSelect(form.priority, PRIORITIES.map((p) => ({ value: p, label: p })), t.priority);
    fillSelect(form.assignee, state.team.map((m) => ({ value: m.id, label: m.name })), t.assignee);
    form.due.value = t.due || "";
    form.points.value = t.points || 3;
    document.getElementById("deleteTask").style.visibility = id ? "visible" : "hidden";
    backdrop.hidden = false;
    form.title.focus();
  }
  function closeModal() { backdrop.hidden = true; editingId = null; }
  document.getElementById("cancelModal").addEventListener("click", closeModal);
  backdrop.addEventListener("click", (e) => { if (e.target === backdrop) closeModal(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !backdrop.hidden) closeModal(); });
  document.getElementById("deleteTask").addEventListener("click", () => {
    if (!editingId) return;
    state.tasks = state.tasks.filter((t) => t.id !== editingId);
    save(); closeModal(); render();
  });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const data = {
      title: form.title.value.trim(),
      projectId: form.projectId.value,
      status: form.status.value,
      priority: form.priority.value,
      assignee: form.assignee.value,
      due: form.due.value,
      points: Number(form.points.value) || 1
    };
    if (!data.title) { form.title.focus(); return; }
    if (editingId) Object.assign(byId(state.tasks, editingId), data);
    else state.tasks.unshift(Object.assign({ id: "k" + Date.now() }, data));
    save(); closeModal(); render();
  });

  // ---- global ----
  document.getElementById("hamburger").addEventListener("click", () => document.getElementById("sidebar").classList.toggle("open"));
  document.getElementById("globalSearch").addEventListener("input", (e) => {
    ui.query = e.target.value;
    if (!location.hash.includes("tasks")) location.hash = "#/tasks";
    render();
  });
  window.addEventListener("hashchange", render);
  if (!location.hash) location.hash = "#/command";
  render();
})();
