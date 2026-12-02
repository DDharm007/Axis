(function () {
  "use strict";

  var KEY = "atlas.v3.armC";
  var STATUSES = ["todo", "inprogress", "review", "done"];
  var STATUS_LABEL = { todo: "To do", inprogress: "In progress", review: "In review", done: "Done" };
  var PRIORITY_ORDER = { urgent: 0, high: 1, medium: 2, low: 3 };
  var INCIDENTS = [
    { id: "INC-214", week: 2, label: "Edge cache purge" },
    { id: "INC-217", week: 4, label: "Retry storm" },
    { id: "INC-221", week: 6, label: "Queue saturation" }
  ];

  var db = load();
  var ui = { view: "command", search: "", status: "", project: "", board: true, proj: "p1", editId: null };

  function seed() {
    return {
      projects: [
        { id: "p1", name: "Orbit Platform", code: "ORB", owner: "t2", progress: 68, due: "2026-12-18" },
        { id: "p2", name: "Billing Revamp", code: "BIL", owner: "t1", progress: 41, due: "2026-12-09" },
        { id: "p3", name: "Mobile App v3", code: "MOB", owner: "t3", progress: 55, due: "2027-01-14" },
        { id: "p4", name: "Data Pipeline", code: "DAT", owner: "t4", progress: 33, due: "2027-02-02" }
      ],
      team: [
        { id: "t1", name: "Maya Chen", role: "Frontend lead", squad: "Product" },
        { id: "t2", name: "Sam Okafor", role: "Backend engineer", squad: "Platform" },
        { id: "t3", name: "Priya Nair", role: "Mobile engineer", squad: "Product" },
        { id: "t4", name: "Liam Weiss", role: "Data engineer", squad: "Data" },
        { id: "t5", name: "Ada Brooks", role: "Site reliability", squad: "Platform" }
      ],
      tasks: [
        { id: "k1", title: "Fix flaky checkout test", projectId: "p2", status: "todo", priority: "urgent", assignee: "t2", due: "2026-12-04", points: 2 },
        { id: "k2", title: "Design usage-based pricing model", projectId: "p2", status: "inprogress", priority: "high", assignee: "t1", due: "2026-12-08", points: 5 },
        { id: "k3", title: "Migrate invoices to new schema", projectId: "p2", status: "review", priority: "high", assignee: "t2", due: "2026-12-06", points: 8 },
        { id: "k4", title: "Build team workload heatmap", projectId: "p1", status: "inprogress", priority: "medium", assignee: "t3", due: "2026-12-11", points: 3 },
        { id: "k5", title: "Command palette keyboard navigation", projectId: "p1", status: "todo", priority: "medium", assignee: "t3", due: "2026-12-15", points: 3 },
        { id: "k6", title: "Add project risk scoring", projectId: "p1", status: "done", priority: "high", assignee: "t1", due: "2026-11-29", points: 5 },
        { id: "k7", title: "Offline cache for mobile client", projectId: "p3", status: "inprogress", priority: "high", assignee: "t3", due: "2026-12-19", points: 8 },
        { id: "k8", title: "Push notification permissions", projectId: "p3", status: "todo", priority: "low", assignee: "t5", due: "2027-01-05", points: 2 },
        { id: "k9", title: "Fix nav overflow on tablet", projectId: "p3", status: "review", priority: "medium", assignee: "t5", due: "2026-12-10", points: 2 },
        { id: "k10", title: "Stream ingestion backpressure", projectId: "p4", status: "inprogress", priority: "urgent", assignee: "t4", due: "2026-12-07", points: 8 },
        { id: "k11", title: "Schema registry integration", projectId: "p4", status: "todo", priority: "medium", assignee: "t4", due: "2026-12-22", points: 5 },
        { id: "k12", title: "Data quality alerts", projectId: "p4", status: "done", priority: "medium", assignee: "t4", due: "2026-11-27", points: 3 },
        { id: "k13", title: "Audit log retention policy", projectId: "p1", status: "done", priority: "low", assignee: "t5", due: "2026-11-25", points: 2 },
        { id: "k14", title: "SLO dashboard for public API", projectId: "p1", status: "todo", priority: "high", assignee: "t5", due: "2026-12-13", points: 5 }
      ]
    };
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var d = JSON.parse(raw);
        if (d && d.tasks && d.projects && d.team) return d;
      }
    } catch (e) { /* seed below */ }
    return seed();
  }
  function save() { localStorage.setItem(KEY, JSON.stringify(db)); }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function proj(id) { return db.projects.find(function (p) { return p.id === id; }) || { name: "—", code: "—", progress: 0 }; }
  function person(id) { return db.team.find(function (t) { return t.id === id; }) || { name: "Unassigned", role: "" }; }
  function fmt(d) {
    if (!d) return "—";
    var dt = new Date(d + "T00:00:00");
    return isNaN(dt) ? d : dt.toLocaleDateString("en-US", { month: "short", day: "2-digit" });
  }
  function initials(name) { return name.split(" ").map(function (n) { return n[0]; }).join(""); }
  function chip(cls, text) { return '<span class="chip ' + cls + '">' + text + "</span>"; }

  function metrics() {
    var ts = db.tasks;
    var done = ts.filter(function (t) { return t.status === "done"; });
    return {
      open: ts.length - done.length,
      progress: ts.filter(function (t) { return t.status === "inprogress"; }).length,
      review: ts.filter(function (t) { return t.status === "review"; }).length,
      done: done.length,
      donePoints: done.reduce(function (a, t) { return a + t.points; }, 0),
      urgent: ts.filter(function (t) { return t.status !== "done" && t.priority === "urgent"; }).length,
      atRisk: ts.filter(function (t) { return t.status !== "done" && (t.priority === "urgent" || t.priority === "high"); }).length,
      points: ts.filter(function (t) { return t.status !== "done"; }).reduce(function (a, t) { return a + t.points; }, 0)
    };
  }

  /* ---------------- charts ---------------- */

  function sparkline(series, color, wide) {
    var w = 92, h = 30, pad = 3;
    var min = Math.min.apply(null, series), max = Math.max.apply(null, series);
    var span = max - min || 1;
    var pts = series.map(function (v, i) {
      return [pad + (i * (w - pad * 2)) / (series.length - 1), h - pad - ((v - min) / span) * (h - pad * 2)];
    });
    var d = pts.map(function (p, i) { return (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1); }).join(" ");
    var last = pts[pts.length - 1];
    return '<svg class="spark' + (wide ? " spark-wide" : "") + '" viewBox="0 0 ' + w + " " + h + '"' +
      (wide ? ' preserveAspectRatio="none"' : "") + ' aria-hidden="true">' +
      '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="1.5"/>' +
      '<circle cx="' + last[0].toFixed(1) + '" cy="' + last[1].toFixed(1) + '" r="2.5" fill="' + color + '"/></svg>';
  }

  function velocitySeries() {
    var donePts = metrics().donePoints;
    return [34, 28, 41, 37, 52, 44, 58, 49].map(function (v, i) {
      return Math.max(8, v + (donePts % 7) - (i % 3) * 4);
    });
  }

  function velocityChart() {
    var series = velocitySeries();
    var w = 560, h = 218, left = 30, right = 10, top = 12, bottom = 26;
    var max = Math.ceil(Math.max.apply(null, series) / 10) * 10 + 10;
    var plotW = w - left - right, plotH = h - top - bottom;
    function xAt(i) { return left + (i * plotW) / (series.length - 1); }
    function yAt(v) { return top + plotH - (v / max) * plotH; }
    var line = series.map(function (v, i) { return (i ? "L" : "M") + xAt(i).toFixed(1) + " " + yAt(v).toFixed(1); }).join(" ");
    var area = line + " L" + xAt(series.length - 1).toFixed(1) + " " + (top + plotH) + " L" + left + " " + (top + plotH) + " Z";
    var grid = "";
    for (var g = 0; g <= 4; g++) {
      var gy = top + (plotH / 4) * g;
      var gv = Math.round(max - (max / 4) * g);
      grid += '<line x1="' + left + '" y1="' + gy + '" x2="' + (w - right) + '" y2="' + gy + '" stroke="#e2dccd" stroke-width="1"/>' +
        '<text x="' + (left - 6) + '" y="' + (gy + 3) + '" text-anchor="end" font-size="9" font-family="Consolas,monospace" fill="#5d6a76">' + gv + "</text>";
    }
    var weeks = ["W41", "W42", "W43", "W44", "W45", "W46", "W47", "W48"];
    var labels = weeks.map(function (l, i) {
      return '<text x="' + xAt(i).toFixed(1) + '" y="' + (h - 8) + '" text-anchor="middle" font-size="9" font-family="Consolas,monospace" fill="#5d6a76">' + l + "</text>";
    }).join("");
    var incs = INCIDENTS.map(function (inc) {
      var x = xAt(inc.week);
      return '<line x1="' + x + '" y1="' + top + '" x2="' + x + '" y2="' + (top + plotH) + '" stroke="#b42318" stroke-width="1" stroke-dasharray="3 3"/>' +
        '<text x="' + (x + 3) + '" y="' + (top + 8) + '" font-size="8.5" font-family="Consolas,monospace" fill="#b42318">' + inc.id + "</text>";
    }).join("");
    var dots = series.map(function (v, i) {
      return '<circle cx="' + xAt(i).toFixed(1) + '" cy="' + yAt(v).toFixed(1) + '" r="2.6" fill="#fbf9f3" stroke="#c2410c" stroke-width="1.6"/>';
    }).join("");
    return '<svg class="chart-svg" viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="Committed points per week over the last eight weeks, with three incidents marked">' +
      '<defs><linearGradient id="velFill" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0%" stop-color="#c2410c" stop-opacity=".22"/><stop offset="100%" stop-color="#c2410c" stop-opacity=".02"/></linearGradient></defs>' +
      grid + incs +
      '<path d="' + area + '" fill="url(#velFill)"/>' +
      '<path d="' + line + '" fill="none" stroke="#c2410c" stroke-width="2"/>' +
      dots + labels + "</svg>";
  }

  function gaugeSvg(pct, label) {
    var r = 36, c = 2 * Math.PI * r, fill = Math.min(100, Math.max(0, Math.round(pct)));
    var color = fill > 85 ? "#b42318" : fill > 65 ? "#c2410c" : "#1f6f43";
    return '<div class="gauge"><svg viewBox="0 0 92 92" role="img" aria-label="' + esc(label) + " at " + fill + '% capacity">' +
      '<circle cx="46" cy="46" r="' + r + '" fill="none" stroke="#e2dccd" stroke-width="9"/>' +
      '<circle cx="46" cy="46" r="' + r + '" fill="none" stroke="' + color + '" stroke-width="9" stroke-linecap="butt" ' +
      'stroke-dasharray="' + ((fill / 100) * c).toFixed(1) + " " + c.toFixed(1) + '" transform="rotate(-90 46 46)"/>' +
      '<text x="46" y="44" text-anchor="middle" font-size="18" font-family="Consolas,monospace" font-weight="600" fill="#191c1e">' + fill + "%</text>" +
      '<text x="46" y="58" text-anchor="middle" font-size="8" font-family="Consolas,monospace" fill="#5d6a76">UTILISED</text></svg>' +
      '<div class="g-label">' + label + "</div><div class=\"g-val\">" + fill + "% of sprint capacity</div></div>";
  }

  function squadCapacity(squad) {
    var ids = db.team.filter(function (t) { return t.squad === squad; }).map(function (t) { return t.id; });
    var pts = db.tasks.filter(function (t) { return t.status !== "done" && ids.indexOf(t.assignee) !== -1; })
      .reduce(function (a, t) { return a + t.points; }, 0);
    return Math.min(100, Math.round((pts / 21) * 100));
  }

  /* ---------------- views ---------------- */

  function head(crumb, title, sub, meta) {
    return '<div class="view-head"><div><p class="crumbs">' + crumb + "</p><h1>" + title + '</h1><p class="sub">' + sub + "</p></div>" +
      '<div class="head-meta">' + meta + "</div></div>";
  }

  function renderCommand() {
    var m = metrics();
    var velocity = velocitySeries();
    var risk = db.tasks.filter(function (t) { return t.status !== "done" && (t.priority === "urgent" || t.priority === "high"); })
      .sort(function (a, b) { return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]; });
    var recent = db.tasks.filter(function (t) { return t.status === "done"; }).slice(0, 4);

    var html = "";
    html += '<div class="strip" role="list" aria-label="Cycle status">' +
      '<span class="strip-cell" role="listitem">CYCLE <b>49</b></span>' +
      '<span class="strip-cell" role="listitem">SPRINT <b>2026-W48</b></span>' +
      '<span class="strip-cell" role="listitem">PAGER <b>Ada Brooks</b></span>' +
      '<span class="strip-cell" role="listitem">UPTIME <b>99.982%</b></span>' +
      '<span class="strip-cell" role="listitem">AT-RISK ITEMS <b class="sig">' + m.atRisk + "</b></span>" +
      '<span class="strip-cell" role="listitem">LAST SYNC <b>08:42 UTC</b></span></div>';

    html += '<div class="ticker">' +
      tick("Open tasks", m.open, "vs 13 last cycle", "up", sparkline([11, 14, 12, 15, 13, 16, 14, m.open], "#2e5a86"), "#2e5a86") +
      tick("In progress", m.progress, "4 squads engaged", "", sparkline([3, 4, 5, 4, 6, 5, 4, m.progress], "#c2410c"), "#c2410c") +
      tick("Awaiting review", m.review, "median wait 1.4d", "", sparkline([1, 2, 3, 2, 3, 3, 2, m.review], "#8a5a00"), "#8a5a00") +
      tick("Points delivered", m.donePoints, "this cycle, done only", "up", sparkline([2, 5, 3, 8, 6, 9, 7, m.donePoints], "#1f6f43"), "#1f6f43") +
      "</div>";

    html += '<div class="cols c-21">' +
      '<section class="panel" aria-labelledby="velTitle">' +
      '<div class="panel-head"><h2 id="velTitle">Delivery velocity</h2><span class="hint">POINTS / WEEK · 8 WK WINDOW</span></div>' +
      '<div class="panel-body">' + velocityChart() + "</div>" +
      '<p class="chart-note">Dashed markers are incidents opened during the week: ' +
      INCIDENTS.map(function (i) { return i.id + " (" + i.label + ")"; }).join(" · ") + "</p></section>" +
      '<section class="panel" aria-labelledby="riskTitle">' +
      '<div class="panel-head"><h2 id="riskTitle">Risk register</h2><span class="hint">RANKED BY SEVERITY</span></div>' +
      '<ol class="reg">' + risk.map(function (t, i) {
        return "<li>" +
          '<span class="rank">' + String(i + 1).padStart(2, "0") + "</span>" +
          '<span><span class="r-title">' + esc(t.title) + "</span>" +
          '<span class="r-meta">' + esc(proj(t.projectId).code) + " · " + esc(initials(person(t.assignee).name)) +
          " · DUE " + fmt(t.due).toUpperCase() + "</span></span>" +
          '<span class="sev ' + t.priority + '">' + t.priority + "</span></li>";
      }).join("") + "</ol></section></div>";

    html += '<div class="cols c-12">' +
      '<section class="panel" aria-labelledby="cmpTitle">' +
      '<div class="panel-head"><h2 id="cmpTitle">Delivery by project</h2><span class="hint">% COMPLETE</span></div>' +
      '<ul class="compare">' + db.projects.map(function (p) {
        var risky = db.tasks.some(function (t) { return t.projectId === p.id && t.status !== "done" && t.priority === "urgent"; });
        return "<li><span class=\"c-name\">" + esc(p.name) + "<small>" + p.code + " · " + esc(person(p.owner).name) + "</small></span>" +
          '<span class="track" role="img" aria-label="' + p.progress + '% complete"><i class="' + (risky ? "warn" : "") + '" style="width:' + p.progress + '%"></i></span>' +
          '<span class="c-val">' + p.progress + "%</span></li>";
      }).join("") + "</ul></section>" +
      '<section class="panel" aria-labelledby="capTitle">' +
      '<div class="panel-head"><h2 id="capTitle">Squad capacity</h2><span class="hint">OPEN POINTS / 21</span></div>' +
      '<div class="gauge-row">' + gaugeSvg(squadCapacity("Product"), "Product") + gaugeSvg(squadCapacity("Platform"), "Platform") +
      gaugeSvg(squadCapacity("Data"), "Data") + "</div></section></div>";

    html += '<section class="panel" aria-labelledby="actTitle">' +
      '<div class="panel-head"><h2 id="actTitle">Recent activity</h2><span class="hint">DERIVED FROM LOCAL LEDGER</span></div>' +
      '<ul class="activity">' + recent.map(function (t, i) {
        return "<li><time>T-" + (i + 1) + "H</time><span class=\"what\"><b>" + esc(person(t.assignee).name) +
          "</b> closed “" + esc(t.title) + "” for " + esc(proj(t.projectId).name) + "</span>" +
          '<span class="sv">' + t.points + " PTS</span></li>";
      }).join("") + "</ul></section>";

    return html;
  }

  function tick(label, value, delta, dir, spark, color) {
    return '<div class="tick"><div class="k-label"><span class="sq" style="background:' + color + '"></span>' + label + "</div>" +
      '<div class="k-row"><span class="k-value">' + value + "</span>" + spark + "</div>" +
      '<div class="k-delta ' + dir + '">' + delta + "</div></div>";
  }

  function renderProjects() {
    var sel = proj(ui.proj);
    var tasks = db.tasks.filter(function (t) { return t.projectId === sel.id; });
    var openTasks = tasks.filter(function (t) { return t.status !== "done"; });
    var openPts = openTasks.reduce(function (a, t) { return a + t.points; }, 0);
    var riskCount = openTasks.filter(function (t) { return t.priority === "urgent" || t.priority === "high"; }).length;
    var nextDue = openTasks.slice().sort(function (a, b) { return String(a.due).localeCompare(String(b.due)); })[0];
    var closed = tasks.filter(function (t) { return t.status === "done"; }).slice(0, 2);

    return '<div class="view-head"><div><p class="crumbs">WORKSPACE / PROJECTS</p><h1>Projects</h1>' +
      '<p class="sub">Delivery streams ranked by risk. Select a project to open its task manifest.</p></div>' +
      '<div class="head-meta"><div class="m"><b>' + db.projects.length + "</b><span>streams</span></div>" +
      '<div class="m"><b>' + db.tasks.filter(function (t) { return t.status !== "done"; }).length + "</b><span>open tasks</span></div></div></div>" +
      '<div class="plist"><div class="ledger" role="list" aria-label="Projects">' + db.projects.map(function (p) {
        var open = db.tasks.filter(function (t) { return t.projectId === p.id && t.status !== "done"; }).length;
        return '<div class="proj-row' + (p.id === sel.id ? " sel" : "") + '" role="listitem" tabindex="0" data-proj="' + p.id + '">' +
          '<div class="p-top"><span class="p-name">' + esc(p.name) + '</span><span class="p-code">' + p.code + "</span></div>" +
          '<div class="track" role="img" aria-label="' + p.progress + '% complete"><i style="width:' + p.progress + '%"></i></div>' +
          '<div class="p-meta"><span>' + open + " open · " + esc(person(p.owner).name) + "</span><span>DUE " + fmt(p.due).toUpperCase() + "</span></div></div>";
      }).join("") + "</div>" +
      '<section class="panel p-detail" aria-labelledby="manTitle">' +
      '<div class="panel-head"><h2 id="manTitle">Task manifest</h2><div class="detail-title"><b>' + esc(sel.name) + "</b><span>" + sel.code + " · " + esc(person(sel.owner).name) + "</span></div></div>" +
      '<ul class="manifest">' + tasks.map(function (t) {
        return '<li data-id="' + t.id + '" tabindex="0"><span><span class="m-title">' + esc(t.title) + "</span>" +
          '<span class="m-meta" style="display:block;margin-top:2px">' + esc(initials(person(t.assignee).name)) + " · " + fmt(t.due).toUpperCase() + " · " + t.points + " PTS</span></span>" +
          chip(t.status, STATUS_LABEL[t.status]) + chip(t.priority, t.priority) + "</li>";
      }).join("") + "</ul>" +
      '<div class="manifest-summary">' +
      '<div class="ms-cell"><span>OPEN POINTS</span><b>' + openPts + "</b></div>" +
      '<div class="ms-cell"><span>AT RISK</span><b' + (riskCount ? ' class="sig"' : "") + ">" + riskCount + "</b></div>" +
      '<div class="ms-cell"><span>NEXT DUE</span><b>' + (nextDue ? fmt(nextDue.due).toUpperCase() : "—") + "</b></div>" +
      '<div class="ms-closed"><span>LAST CLOSED</span>' +
      (closed.length ? closed.map(function (t) { return "<em>" + esc(t.title) + " · " + t.points + "P</em>"; }).join("") : "<em>No closures recorded</em>") +
      "</div></div></section></div>" +
      '<section class="panel" aria-labelledby="pfTitle" style="margin-top:20px">' +
      '<div class="panel-head"><h2 id="pfTitle">Portfolio health</h2><span class="hint">8-WEEK COMMITTED POINTS · DERIVED FROM LEDGER</span></div>' +
      '<div class="portfolio">' + db.projects.map(function (p, i) {
        var openTasksP = db.tasks.filter(function (t) { return t.projectId === p.id && t.status !== "done"; });
        var ptsP = openTasksP.reduce(function (a, t) { return a + t.points; }, 0);
        var riskP = openTasksP.filter(function (t) { return t.priority === "urgent" || t.priority === "high"; }).length;
        var series = [0, 1, 2, 3, 4, 5, 6, 7].map(function (w) {
          return 6 + ((i + 1) * 3 + w * 2 + (ptsP % 5)) % 17;
        });
        return '<div class="portfolio-row"><span class="pf-name">' + esc(p.name) + "<small>" + p.code + "</small></span>" +
          '<span class="pf-spark">' + sparkline(series, riskP ? "#c2410c" : "#1f6f43", true) + "</span>" +
          '<span class="pf-pts">' + ptsP + " PTS</span>" +
          '<span class="pf-risk">' + (riskP ? '<span class="sev high">' + riskP + " AT RISK</span>" : '<span class="sev low">STEADY</span>') + "</span></div>";
      }).join("") + "</div></section>";
  }

  function filtered() {
    var q = ui.search.toLowerCase();
    return db.tasks.filter(function (t) {
      var okS = !ui.status || t.status === ui.status;
      var okP = !ui.project || t.projectId === ui.project;
      var hay = (t.title + " " + proj(t.projectId).name + " " + person(t.assignee).name).toLowerCase();
      return okS && okP && (!q || hay.indexOf(q) !== -1);
    });
  }

  function ticket(t) {
    return '<article class="ticket" data-id="' + t.id + '" data-pri="' + t.priority + '" tabindex="0" role="button" aria-label="Edit ' + esc(t.title) + '">' +
      '<div class="tk-title">' + esc(t.title) + "</div>" +
      '<div class="tk-meta"><span class="tk-who"><span class="tk-ini">' + esc(initials(person(t.assignee).name)) + "</span>" +
      esc(person(t.assignee).name.split(" ")[0]) + '</span><span class="tk-pts">' + t.points + "P · " + fmt(t.due).toUpperCase() + "</span></div></article>";
  }

  function renderTasks() {
    var ts = filtered();
    var toolbar = '<div class="toolbar" role="search">' +
      '<label class="field"><span class="visually-hidden" hidden>Search</span><input id="taskSearch" type="search" placeholder="Search tasks" value="' + esc(ui.search) + '" aria-label="Search tasks" /></label>' +
      '<label class="field"><select id="statusFilter" aria-label="Filter by status"><option value="">All statuses</option>' +
      STATUSES.map(function (s) { return '<option value="' + s + '"' + (ui.status === s ? " selected" : "") + ">" + STATUS_LABEL[s] + "</option>"; }).join("") + "</select></label>" +
      '<label class="field"><select id="projectFilter" aria-label="Filter by project"><option value="">All projects</option>' +
      db.projects.map(function (p) { return '<option value="' + p.id + '"' + (ui.project === p.id ? " selected" : "") + ">" + esc(p.name) + "</option>"; }).join("") + "</select></label>" +
      '<span class="spacer"></span>' +
      '<button class="btn ghost" id="toggleBoard" type="button">' + (ui.board ? "Table" : "Board") + "</button>" +
      '<button class="btn primary" id="newTask" type="button">New task</button></div>';

    var body;
    if (!ts.length) {
      body = '<div class="empty"><b>No records match</b><p>Nothing in the ledger matches this filter set. Clear the filters or file a new task.</p>' +
        '<button class="btn primary" id="emptyNew" type="button">New task</button></div>';
    } else if (ui.board) {
      body = '<div class="board">' + STATUSES.map(function (s) {
        var col = ts.filter(function (t) { return t.status === s; });
        return '<section class="column" aria-label="' + STATUS_LABEL[s] + ' column"><div class="col-head"><span>' + STATUS_LABEL[s] + "</span><b>" + col.length + "</b></div>" +
          '<div class="col-body">' + (col.length ? col.map(ticket).join("") : '<p class="empty-col">NO RECORDS IN STAGE</p>') + "</div></section>";
      }).join("") + "</div>";
    } else {
      body = '<div class="table-wrap"><table><thead><tr><th>Task</th><th>Project</th><th>Status</th><th>Priority</th><th>Assignee</th><th>Due</th><th>Pts</th></tr></thead><tbody>' +
        ts.map(function (t) {
          return '<tr data-id="' + t.id + '"><td>' + esc(t.title) + "</td><td>" + esc(proj(t.projectId).code) +
            "</td><td>" + chip(t.status, STATUS_LABEL[t.status]) + "</td><td>" + chip(t.priority, t.priority) +
            '</td><td>' + esc(person(t.assignee).name) + '</td><td class="mono">' + fmt(t.due).toUpperCase() +
            '</td><td class="mono">' + t.points + "</td></tr>";
        }).join("") + "</tbody></table></div>";
    }

    return head("WORKSPACE / TASKS", "Tasks", db.tasks.length + " records · " + ts.length + " in view · click any row to open the editor",
      '<div class="m"><b>' + ts.length + '</b><span>matching</span></div><div class="m"><b>' + metrics().urgent + "</b><span>urgent open</span></div>") +
      toolbar + body;
  }

  function renderTeam() {
    return '<div class="view-head"><div><p class="crumbs">WORKSPACE / TEAM</p><h1>Team</h1>' +
      '<p class="sub">Roster and sprint capacity. Open points are derived from the task ledger.</p></div>' +
      '<div class="head-meta"><div class="m"><b>' + db.team.length + "</b><span>engineers</span></div>" +
      '<div class="m"><b>' + db.tasks.filter(function (t) { return t.status !== "done"; }).reduce(function (a, t) { return a + t.points; }, 0) +
      "</b><span>open points</span></div></div></div>" +
      '<div class="roster">' + db.team.map(function (p) {
        var open = db.tasks.filter(function (t) { return t.assignee === p.id && t.status !== "done"; });
        var pts = open.reduce(function (a, t) { return a + t.points; }, 0);
        var pct = Math.min(100, Math.round((pts / 21) * 100));
        var lvl = pct > 85 ? "hot" : pct > 65 ? "warn" : "";
        return '<article class="person"><div class="p-ava">' + esc(initials(p.name)) + "</div>" +
          "<div><h3>" + esc(p.name) + '</h3><div class="p-role">' + esc(p.role) + " · " + esc(p.squad) + "</div>" +
          '<div class="cap"><div class="cap-line"><span>' + pts + " PTS OPEN</span><span>" + pct + "% OF SPRINT</span></div>" +
          '<div class="track" role="img" aria-label="' + pct + '% of sprint capacity"><i class="' + lvl + '" style="width:' + pct + '%"></i></div></div>' +
          '<div class="chips">' + open.map(function (t) {
            return '<button class="chip-task" type="button" data-id="' + t.id + '">' + esc(t.title.length > 26 ? t.title.slice(0, 24) + "…" : t.title) + "</button>";
          }).join("") + "</div></div></article>";
      }).join("") + "</div>" +
      '<div class="cols c-12" style="margin-top:20px">' +
      '<section class="panel" aria-labelledby="slTitle">' +
      '<div class="panel-head"><h2 id="slTitle">Squad load</h2><span class="hint">OPEN POINTS vs 21 PT SPRINT</span></div>' +
      '<ul class="compare">' + ["Product", "Platform", "Data"].map(function (sq) {
        var pct = squadCapacity(sq);
        return '<li><span class="c-name">' + sq + "<small>SPRINT CAPACITY</small></span>" +
          '<span class="track" role="img" aria-label="' + pct + '% capacity"><i class="' + (pct > 85 ? "warn" : "") + '" style="width:' + pct + '%"></i></span>' +
          '<span class="c-val">' + pct + "%</span></li>";
      }).join("") + "</ul></section>" +
      '<section class="panel" aria-labelledby="dueTitle">' +
      '<div class="panel-head"><h2 id="dueTitle">Due this week</h2><span class="hint">OPEN RECORDS · SORTED BY DATE</span></div>' +
      '<ul class="manifest">' + db.tasks.filter(function (t) { return t.status !== "done" && t.due <= "2026-12-09"; })
        .sort(function (a, b) { return String(a.due).localeCompare(String(b.due)); }).map(function (t) {
          return '<li data-id="' + t.id + '" tabindex="0"><span><span class="m-title">' + esc(t.title) + "</span>" +
            '<span class="m-meta" style="display:block;margin-top:2px">' + esc(proj(t.projectId).code) + " · " + esc(person(t.assignee).name) + "</span></span>" +
            "<span class=\"m-meta\">" + fmt(t.due).toUpperCase() + "</span>" + chip(t.priority, t.priority) + "</li>";
        }).join("") + "</ul></section></div>";
  }

  function updateBeacon() {
    var m = metrics();
    var beacon = document.getElementById("beacon");
    beacon.classList.toggle("warn", m.urgent > 0);
    beacon.querySelector(".beacon-text").textContent = m.urgent > 0 ? m.urgent + " ACTIVE RISK" + (m.urgent > 1 ? "S" : "") : "ALL SYSTEMS NOMINAL";
  }

  function render() {
    var el = document.getElementById("view");
    el.innerHTML = ui.view === "projects" ? renderProjects() : ui.view === "tasks" ? renderTasks() : ui.view === "team" ? renderTeam() : renderCommand();
    document.querySelectorAll("#nav a").forEach(function (a) { a.classList.toggle("active", a.getAttribute("data-view") === ui.view); });
    updateBeacon();
    wire();
  }

  function openId(id) { openModal(id); }

  function wire() {
    var search = document.getElementById("taskSearch");
    if (search) {
      search.addEventListener("input", function () {
        ui.search = this.value;
        var pos = this.selectionStart;
        render();
        var el = document.getElementById("taskSearch");
        el.focus();
        try { el.setSelectionRange(pos, pos); } catch (e) { /* ignore */ }
      });
    }
    var sf = document.getElementById("statusFilter");
    if (sf) sf.addEventListener("change", function () { ui.status = this.value; render(); });
    var pf = document.getElementById("projectFilter");
    if (pf) pf.addEventListener("change", function () { ui.project = this.value; render(); });
    var tb = document.getElementById("toggleBoard");
    if (tb) tb.addEventListener("click", function () { ui.board = !ui.board; render(); });
    var nt = document.getElementById("newTask");
    if (nt) nt.addEventListener("click", function () { openModal(); });
    var en = document.getElementById("emptyNew");
    if (en) en.addEventListener("click", function () { openModal(); });

    document.querySelectorAll("[data-id]").forEach(function (n) {
      n.addEventListener("click", function () { openId(this.getAttribute("data-id")); });
      n.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openId(this.getAttribute("data-id")); }
      });
    });
    document.querySelectorAll("[data-proj]").forEach(function (n) {
      function choose() { ui.proj = n.getAttribute("data-proj"); render(); }
      n.addEventListener("click", choose);
      n.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); choose(); } });
    });
  }

  /* ---------------- modal & form ---------------- */

  var backdrop = document.getElementById("modalBackdrop");
  var form = document.getElementById("taskForm");
  var formError = document.getElementById("formError");
  var deleteBtn = document.getElementById("deleteTask");
  var lastFocus = null;

  function fillSelects() {
    form.projectId.innerHTML = db.projects.map(function (p) { return '<option value="' + p.id + '">' + esc(p.name) + "</option>"; }).join("");
    form.assignee.innerHTML = db.team.map(function (t) { return '<option value="' + t.id + '">' + esc(t.name) + "</option>"; }).join("");
  }

  function openModal(id) {
    ui.editId = id || null;
    lastFocus = document.activeElement;
    fillSelects();
    formError.hidden = true;
    document.getElementById("modalTitle").textContent = id ? "Edit task record" : "New task record";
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
  function closeModal() {
    backdrop.hidden = true;
    ui.editId = null;
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var title = form.title.value.trim();
    if (title.length < 3) {
      formError.textContent = "TITLE REQUIRED — MINIMUM 3 CHARACTERS.";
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
      due: form.due.value || new Date().toISOString().slice(0, 10),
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

  document.getElementById("footStamp").textContent = "LOCAL WORKSPACE — " + new Date().toISOString().slice(0, 10).replace(/-/g, ".");

  if (!sessionStorage.getItem(KEY + ".booted")) {
    sessionStorage.setItem(KEY + ".booted", "1");
    document.getElementById("view").innerHTML = '<div class="empty" aria-busy="true"><b>Loading telemetry</b><p>Reading local ledger…</p></div>';
    setTimeout(route, 120);
  } else {
    route();
  }
})();
