(function () {
  "use strict";
  var KEY = "atlas.v3.armB";
  var STATUSES = ["todo", "inprogress", "review", "done"];
  var STATUS_LABEL = { todo: "To do", inprogress: "In progress", review: "In review", done: "Done" };
  var PRIORITIES = ["urgent", "high", "medium", "low"];

  var db = load();

  function seed() {
    return {
      projects: [
        { id: "p1", name: "Orbit Platform", code: "ORB", owner: "t2", progress: 68, due: "2026-12-18" },
        { id: "p2", name: "Billing Revamp", code: "BIL", owner: "t1", progress: 41, due: "2026-12-09" },
        { id: "p3", name: "Mobile App v3", code: "MOB", owner: "t3", progress: 55, due: "2027-01-14" },
        { id: "p4", name: "Data Pipeline", code: "DAT", owner: "t4", progress: 33, due: "2027-02-02" }
      ],
      team: [
        { id: "t1", name: "Maya Chen", role: "Frontend Lead" },
        { id: "t2", name: "Sam Okafor", role: "Backend Engineer" },
        { id: "t3", name: "Priya Nair", role: "Mobile Engineer" },
        { id: "t4", name: "Liam Weiss", role: "Data Engineer" },
        { id: "t5", name: "Ada Brooks", role: "SRE" }
      ],
      tasks: [
        { id: "k1", title: "Fix flaky checkout test", projectId: "p2", status: "todo", priority: "urgent", assignee: "t2", due: "2026-12-04", points: 2 },
        { id: "k2", title: "Design usage-based pricing model", projectId: "p2", status: "inprogress", priority: "high", assignee: "t1", due: "2026-12-08", points: 5 },
        { id: "k3", title: "Migrate invoices to new schema", projectId: "p2", status: "review", priority: "high", assignee: "t2", due: "2026-12-06", points: 8 },
        { id: "k4", title: "Build team workload heatmap", projectId: "p1", status: "inprogress", priority: "medium", assignee: "t3", due: "2026-12-11", points: 3 },
        { id: "k5", title: "Command palette keyboard nav", projectId: "p1", status: "todo", priority: "medium", assignee: "t3", due: "2026-12-15", points: 3 },
        { id: "k6", title: "Add project risk scoring", projectId: "p1", status: "done", priority: "high", assignee: "t1", due: "2026-11-29", points: 5 },
        { id: "k7", title: "Offline cache for mobile", projectId: "p3", status: "inprogress", priority: "high", assignee: "t3", due: "2026-12-19", points: 8 },
        { id: "k8", title: "Push notification permissions", projectId: "p3", status: "todo", priority: "low", assignee: "t5", due: "2027-01-05", points: 2 },
        { id: "k9", title: "Fix nav overflow on tablet", projectId: "p3", status: "review", priority: "medium", assignee: "t5", due: "2026-12-10", points: 2 },
        { id: "k10", title: "Stream ingestion backpressure", projectId: "p4", status: "inprogress", priority: "urgent", assignee: "t4", due: "2026-12-07", points: 8 },
        { id: "k11", title: "Schema registry integration", projectId: "p4", status: "todo", priority: "medium", assignee: "t4", due: "2026-12-22", points: 5 },
        { id: "k12", title: "Data quality alerts", projectId: "p4", status: "done", priority: "medium", assignee: "t4", due: "2026-11-27", points: 3 },
        { id: "k13", title: "Audit log retention policy", projectId: "p1", status: "done", priority: "low", assignee: "t5", due: "2026-11-25", points: 2 },
        { id: "k14", title: "SLO dashboard for API", projectId: "p1", status: "todo", priority: "high", assignee: "t5", due: "2026-12-13", points: 5 }
      ]
    };
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.tasks && parsed.projects && parsed.team) return parsed;
      }
    } catch (e) { /* fall through to seed */ }
    return seed();
  }
  function save() { localStorage.setItem(KEY, JSON.stringify(db)); }

  var ui = { view: "command", search: "", statusFilter: "", board: true, editId: null };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function proj(id) { return db.projects.find(function (p) { return p.id === id; }) || { name: "—", code: "—" }; }
  function person(id) { return db.team.find(function (t) { return t.id === id; }) || { name: "Unassigned", role: "" }; }
  function fmt(d) {
    if (!d) return "—";
    var dt = new Date(d + "T00:00:00");
    return isNaN(dt) ? d : dt.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  }

  function metrics() {
    var ts = db.tasks;
    var open = ts.filter(function (t) { return t.status !== "done"; }).length;
    var progress = ts.filter(function (t) { return t.status === "inprogress"; }).length;
    var review = ts.filter(function (t) { return t.status === "review"; }).length;
    var done = ts.filter(function (t) { return t.status === "done"; }).length;
    var urgent = ts.filter(function (t) { return t.status !== "done" && t.priority === "urgent"; }).length;
    return { open: open, progress: progress, review: review, done: done, urgent: urgent };
  }

  function throughputSeries() {
    var base = [18, 26, 21, 34, 30, 41, 37, 46];
    return base.map(function (v, i) { return v + (db.tasks.filter(function (t) { return t.status === "done"; }).length * 2) % (i + 3) - i % 2; });
  }

  function areaChart(series) {
    var w = 520, h = 200, pad = 18;
    var max = Math.max.apply(null, series) * 1.15;
    var pts = series.map(function (v, i) {
      var x = pad + (i * (w - pad * 2)) / (series.length - 1);
      var y = h - pad - (v / max) * (h - pad * 2);
      return [Math.round(x), Math.round(y)];
    });
    var line = pts.map(function (p, i) { return (i ? "L" : "M") + p[0] + " " + p[1]; }).join(" ");
    var area = line + " L" + pts[pts.length - 1][0] + " " + (h - pad) + " L" + pts[0][0] + " " + (h - pad) + " Z";
    var grid = [0.25, 0.5, 0.75].map(function (f) {
      var y = Math.round(h - pad - f * (h - pad * 2));
      return '<line x1="' + pad + '" y1="' + y + '" x2="' + (w - pad) + '" y2="' + y + '" stroke="#e8edf6" stroke-width="1"/>';
    }).join("");
    var labels = ["W1", "W2", "W3", "W4", "W5", "W6", "W7", "W8"].map(function (l, i) {
      var x = pts[i][0];
      return '<text x="' + x + '" y="' + (h - 4) + '" text-anchor="middle" font-size="10" fill="#52607a">' + l + "</text>";
    }).join("");
    return '<svg class="chart-svg" viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="Throughput trend for the last eight weeks">' +
      '<defs><linearGradient id="fillA" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0%" stop-color="#2563eb" stop-opacity=".30"/><stop offset="100%" stop-color="#2563eb" stop-opacity="0"/></linearGradient></defs>' +
      grid +
      '<path d="' + area + '" fill="url(#fillA)"/>' +
      '<path d="' + line + '" fill="none" stroke="#2563eb" stroke-width="2.5" stroke-linecap="round"/>' +
      pts.map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="3" fill="#fff" stroke="#2563eb" stroke-width="2"/>'; }).join("") +
      labels +
      "</svg>";
  }

  function barChart() {
    var counts = STATUSES.map(function (s) { return db.tasks.filter(function (t) { return t.status === s; }).length; });
    var colors = ["#93c5fd", "#2563eb", "#f59e0b", "#059669"];
    var short = { todo: "To do", inprogress: "Doing", review: "Review", done: "Done" };
    var w = 260, h = 160, bw = 42, gap = (w - bw * 4) / 5;
    var max = Math.max.apply(null, counts.concat([1]));
    var bars = counts.map(function (c, i) {
      var bh = Math.round((c / max) * (h - 40));
      var x = Math.round(gap + i * (bw + gap));
      return '<rect x="' + x + '" y="' + (h - 24 - bh) + '" width="' + bw + '" height="' + bh + '" rx="5" fill="' + colors[i] + '"/>' +
        '<text x="' + (x + bw / 2) + '" y="' + (h - 8) + '" text-anchor="middle" font-size="11" fill="#3f4c63">' + short[STATUSES[i]] + "</text>" +
        '<text x="' + (x + bw / 2) + '" y="' + (h - 30 - bh) + '" text-anchor="middle" font-size="11" font-weight="700" fill="#0f172a">' + c + "</text>";
    }).join("");
    return '<svg class="chart-svg" viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="Tasks per status">' + bars + "</svg>";
  }

  function donut(loads) {
    var total = loads.reduce(function (a, b) { return a + b; }, 0) || 1;
    var colors = ["#2563eb", "#7c3aed", "#059669", "#f59e0b", "#dc2626"];
    var r = 54, cx = 70, cy = 70, stroke = 20, off = 0;
    var circ = 2 * Math.PI * r;
    var segs = loads.map(function (v, i) {
      var len = (v / total) * circ;
      var s = '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="' + colors[i % colors.length] +
        '" stroke-width="' + stroke + '" stroke-dasharray="' + len + " " + (circ - len) +
        '" stroke-dashoffset="' + (-off) + '" transform="rotate(-90 ' + cx + " " + cy + ')"/>';
      off += len;
      return s;
    }).join("");
    var legend = db.team.map(function (t, i) {
      return '<li><i style="background:' + colors[i % colors.length] + '"></i>' + esc(t.name.split(" ")[0]) +
        "<b>" + loads[i] + "</b></li>";
    }).join("");
    return '<div class="donut-wrap"><svg class="chart-svg donut" viewBox="0 0 140 140" role="img" aria-label="Open task load by teammate">' + segs +
      '<text x="70" y="66" text-anchor="middle" font-size="20" font-weight="800" fill="#0f172a">' + total + "</text>" +
      '<text x="70" y="84" text-anchor="middle" font-size="10" fill="#3f4c63">open tasks</text></svg>' +
      '<ul class="donut-legend">' + legend + "</ul></div>";
  }

  function renderCommand() {
    var m = metrics();
    var series = throughputSeries();
    var risk = db.tasks.filter(function (t) { return t.status !== "done" && (t.priority === "urgent" || t.priority === "high"); })
      .sort(function (a, b) { return PRIORITIES.indexOf(a.priority) - PRIORITIES.indexOf(b.priority); }).slice(0, 6);
    var loads = db.team.map(function (t) {
      return db.tasks.filter(function (k) { return k.assignee === t.id && k.status !== "done"; }).length;
    });
    return '<h1>Command Center</h1><p class="sub">Delivery health across projects, people and risk.</p>' +
      '<div class="kpis">' +
      kpi("Open tasks", m.open, m.urgent + " urgent", "warn") +
      kpi("In progress", m.progress, "across " + db.projects.length + " projects") +
      kpi("In review", m.review, "awaiting sign-off", "warn") +
      kpi("Done", m.done, "this cycle") +
      "</div>" +
      '<div class="grid-2">' +
      '<section class="panel"><h3>Throughput (points per week)</h3>' + areaChart(series) + "</section>" +
      '<section class="panel"><h3>Open load by teammate</h3>' + donut(loads) + "</section>" +
      "</div>" +
      '<div class="grid-2">' +
      '<section class="panel"><h3>At-risk work</h3><ul class="risk-list">' +
      (risk.length ? risk.map(function (t) {
        return "<li><span class=\"tag " + t.priority + '">' + t.priority + '</span><span class="title">' + esc(t.title) +
          '</span><span class="who">' + esc(person(t.assignee).name) + "</span></li>";
      }).join("") : '<li style="color:#52607a">No at-risk work right now.</li>') +
      "</ul></section>" +
      '<section class="panel"><h3>Status mix</h3>' + barChart() + "</section>" +
      "</div>" +
      '<h3 style="margin:0 0 12px;font-size:16px">Active projects</h3>' +
      '<div class="cards">' + db.projects.slice(0, 3).map(projectCard).join("") + "</div>";
  }
  function kpi(label, value, hint, tone) {
    return '<div class="kpi"><div class="label">' + label + '</div><div class="value">' + value +
      '</div><div class="hint' + (tone === "warn" ? " warn" : "") + '">' + hint + "</div></div>";
  }
  function projectCard(p) {
    return '<article class="card" data-goto="projects" tabindex="0"><h4>' + esc(p.name) + '</h4><div class="meta">' + p.code + " · " + esc(person(p.owner).name) + "</div>" +
      '<div class="bar"><i style="width:' + p.progress + '%"></i></div>' +
      '<div class="card-foot"><span>' + p.progress + "% complete</span><span>Due " + fmt(p.due) + "</span></div></article>";
  }

  function renderProjects() {
    return '<h1>Projects</h1><p class="sub">' + db.projects.length + " active delivery streams.</p>" +
      '<div class="cards">' + db.projects.map(function (p) {
        var count = db.tasks.filter(function (t) { return t.projectId === p.id; }).length;
        return '<article class="card" data-goto="tasks" tabindex="0"><h4>' + esc(p.name) + '</h4><div class="meta">' + p.code +
          " · " + count + " tasks · owner " + esc(person(p.owner).name) + "</div>" +
          '<div class="bar"><i style="width:' + p.progress + '%"></i></div>' +
          '<div class="card-foot"><span>' + p.progress + "% complete</span><span>Due " + fmt(p.due) + "</span></div></article>";
      }).join("") + "</div>";
  }

  function filteredTasks() {
    var q = ui.search.toLowerCase();
    return db.tasks.filter(function (t) {
      var okStatus = !ui.statusFilter || t.status === ui.statusFilter;
      var hay = (t.title + " " + proj(t.projectId).name + " " + person(t.assignee).name).toLowerCase();
      return okStatus && (!q || hay.indexOf(q) !== -1);
    });
  }

  function renderTasks() {
    var ts = filteredTasks();
    var toolbar = '<div class="toolbar">' +
      '<input id="taskSearch" type="search" placeholder="Search tasks" value="' + esc(ui.search) + '" aria-label="Search tasks" />' +
      '<select id="statusFilter" aria-label="Filter by status"><option value="">All statuses</option>' +
      STATUSES.map(function (s) {
        return '<option value="' + s + '"' + (ui.statusFilter === s ? " selected" : "") + ">" + STATUS_LABEL[s] + "</option>";
      }).join("") + "</select>" +
      '<select id="projFilter" aria-label="Filter by project"><option value="">All projects</option>' +
      db.projects.map(function (p) { return '<option value="' + p.id + '">' + esc(p.name) + "</option>"; }).join("") + "</select>" +
      '<span class="spacer"></span>' +
      '<button class="btn ghost" id="toggleBoard" type="button">' + (ui.board ? "Table view" : "Board view") + "</button>" +
      '<button class="btn primary" id="newTask" type="button">New task</button>' +
      "</div>";
    var body;
    if (!ts.length) {
      body = '<div class="empty"><b>No tasks match.</b><br/>Adjust the search or filters, or create a new task.<br/>' +
        '<button class="btn primary" id="emptyNew" style="margin-top:14px" type="button">Create a task</button></div>';
    } else if (ui.board) {
      body = '<div class="board">' + STATUSES.map(function (s) {
        var col = ts.filter(function (t) { return t.status === s; });
        return '<section class="column"><h4>' + STATUS_LABEL[s] + " (" + col.length + ")</h4>" +
          col.map(function (t) {
            return '<div class="ticket" data-id="' + t.id + '" tabindex="0" role="button">' +
              '<div class="t-title">' + esc(t.title) + "</div>" +
              '<div class="t-meta"><span class="tag ' + t.priority + '">' + t.priority + "</span><span>" +
              esc(person(t.assignee).name) + "</span><span>·</span><span>" + fmt(t.due) + "</span></div></div>";
          }).join("") + "</section>";
      }).join("") + "</div>";
    } else {
      body = '<div class="table-wrap"><table><thead><tr><th>Task</th><th>Project</th><th>Status</th><th>Priority</th><th>Assignee</th><th>Due</th></tr></thead><tbody>' +
        ts.map(function (t) {
          return '<tr data-id="' + t.id + '"><td>' + esc(t.title) + "</td><td>" + esc(proj(t.projectId).name) +
            '</td><td><span class="tag ' + t.status + '">' + STATUS_LABEL[t.status] + '</span></td>' +
            '<td><span class="tag ' + t.priority + '">' + t.priority + '</span></td><td>' + esc(person(t.assignee).name) +
            "</td><td>" + fmt(t.due) + "</td></tr>";
        }).join("") + "</tbody></table></div>";
    }
    return '<h1>Tasks</h1><p class="sub">' + db.tasks.length + " tasks · " + ts.length + " shown</p>" + toolbar + body;
  }

  function renderTeam() {
    return '<h1>Team</h1><p class="sub">Current workload by teammate.</p><div class="team-grid">' +
      db.team.map(function (t) {
        var open = db.tasks.filter(function (k) { return k.assignee === t.id && k.status !== "done"; });
        var pts = open.reduce(function (a, k) { return a + k.points; }, 0);
        var pct = Math.min(100, pts * 8);
        return '<article class="member"><span class="avatar">' + t.name.split(" ").map(function (n) { return n[0]; }).join("") + "</span>" +
          '<div style="flex:1;min-width:0"><h4>' + esc(t.name) + '</h4><div class="role">' + esc(t.role) + " · " + open.length + " open" +
          '<div class="bar"><i style="width:' + pct + '%;background:' + (pct > 80 ? "#dc2626" : "#2563eb") + '"></i></div>' +
          '<div class="load"><span>' + pts + " points assigned</span><span>" + pct + "% of weekly capacity</span></div></div></article>";
      }).join("") + "</div>";
  }

  function render() {
    var el = document.getElementById("view");
    el.innerHTML = ui.view === "projects" ? renderProjects() : ui.view === "tasks" ? renderTasks() : ui.view === "team" ? renderTeam() : renderCommand();
    document.querySelectorAll("#nav a").forEach(function (a) {
      a.classList.toggle("active", a.getAttribute("data-view") === ui.view);
    });
    wireView();
  }

  function wireView() {
    var search = document.getElementById("taskSearch");
    if (search) search.addEventListener("input", function () { ui.search = this.value; render(); document.getElementById("taskSearch").focus(); });
    var sf = document.getElementById("statusFilter");
    if (sf) sf.addEventListener("change", function () { ui.statusFilter = this.value; render(); });
    var toggle = document.getElementById("toggleBoard");
    if (toggle) toggle.addEventListener("click", function () { ui.board = !ui.board; render(); });
    var nt = document.getElementById("newTask");
    if (nt) nt.addEventListener("click", function () { openModal(); });
    var en = document.getElementById("emptyNew");
    if (en) en.addEventListener("click", function () { openModal(); });
    document.querySelectorAll("[data-id]").forEach(function (n) {
      n.addEventListener("click", function () { openModal(this.getAttribute("data-id")); });
      n.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openModal(this.getAttribute("data-id")); } });
    });
    document.querySelectorAll("[data-goto]").forEach(function (n) {
      n.addEventListener("click", function () { location.hash = "/" + this.getAttribute("data-goto"); });
    });
  }

  var backdrop = document.getElementById("modalBackdrop");
  var form = document.getElementById("taskForm");
  var formError = document.getElementById("formError");
  var deleteBtn = document.getElementById("deleteTask");

  function fillSelects() {
    form.projectId.innerHTML = db.projects.map(function (p) { return '<option value="' + p.id + '">' + esc(p.name) + "</option>"; }).join("");
    form.assignee.innerHTML = db.team.map(function (t) { return '<option value="' + t.id + '">' + esc(t.name) + "</option>"; }).join("");
  }

  function openModal(id) {
    ui.editId = id || null;
    fillSelects();
    formError.hidden = true;
    document.getElementById("modalTitle").textContent = id ? "Edit task" : "New task";
    deleteBtn.hidden = !id;
    if (id) {
      var t = db.tasks.find(function (k) { return k.id === id; });
      form.title.value = t.title;
      form.projectId.value = t.projectId;
      form.assignee.value = t.assignee;
      form.status.value = t.status;
      form.priority.value = t.priority;
      form.due.value = t.due;
      form.points.value = t.points;
    } else {
      form.reset();
      form.points.value = 3;
      form.due.value = new Date().toISOString().slice(0, 10);
    }
    backdrop.hidden = false;
    form.title.focus();
  }
  function closeModal() { backdrop.hidden = true; ui.editId = null; }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var title = form.title.value.trim();
    if (title.length < 3) {
      formError.textContent = "Please give the task a title with at least 3 characters.";
      formError.hidden = false;
      form.title.focus();
      return;
    }
    var data = {
      title: title,
      projectId: form.projectId.value,
      assignee: form.assignee.value,
      status: form.status.value,
      priority: form.priority.value,
      due: form.due.value,
      points: Math.max(1, Math.min(21, parseInt(form.points.value, 10) || 3))
    };
    if (ui.editId) {
      var t = db.tasks.find(function (k) { return k.id === ui.editId; });
      Object.keys(data).forEach(function (k) { t[k] = data[k]; });
    } else {
      data.id = "k" + Date.now().toString(36);
      db.tasks.unshift(data);
    }
    save();
    closeModal();
    render();
  });

  deleteBtn.addEventListener("click", function () {
    if (!ui.editId) return;
    db.tasks = db.tasks.filter(function (k) { return k.id !== ui.editId; });
    save();
    closeModal();
    render();
  });
  document.getElementById("cancelModal").addEventListener("click", closeModal);
  document.getElementById("cancelModal2").addEventListener("click", closeModal);
  backdrop.addEventListener("click", function (e) { if (e.target === backdrop) closeModal(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !backdrop.hidden) closeModal(); });

  document.getElementById("globalSearch").addEventListener("input", function () {
    var q = this.value;
    if (!q) return;
    ui.search = q;
    if (ui.view !== "tasks") location.hash = "/tasks";
    else render();
  });

  function route() {
    var h = location.hash.replace(/^#\/?/, "") || "command";
    ui.view = ["command", "projects", "tasks", "team"].indexOf(h) !== -1 ? h : "command";
    render();
  }
  window.addEventListener("hashchange", route);
  route();

  // loading shimmer on first paint
  if (!sessionStorage.getItem(KEY + ".loaded")) {
    sessionStorage.setItem(KEY + ".loaded", "1");
    var el = document.getElementById("view");
    el.innerHTML = '<div class="empty" aria-busy="true">Loading ATLAS workspace…</div>';
    setTimeout(render, 120);
  }
})();
