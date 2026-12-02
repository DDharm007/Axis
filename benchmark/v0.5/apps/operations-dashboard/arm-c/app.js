const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));
const KEY = "harbor.v05.armC";

function toast(msg) {
  const el = $("#appStatus");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toast.t);
  toast.t = setTimeout(() => el.classList.remove("show"), 2100);
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

const TICKETS = [
  { id: "HZ-1042", subj: "Reefer plug out — Bay 4", zone: "Quay A", owner: "M. Okafor", p: "P1", sla: 6, note: "reefer unit 2 · temp rising" },
  { id: "HZ-1041", subj: "Gate 3 OCR lane misreads", zone: "Gate 3", owner: "S. Brandt", p: "P1", sla: -14, note: "lane 2 · 9 trucks queued" },
  { id: "HZ-1039", subj: "Twistlock shortage at rail yard", zone: "Rail yard", owner: "A. Voss", p: "P2", sla: 34, note: "42 of 60 in use" },
  { id: "HZ-1038", subj: "Spreader hydraulics slow — QC 7", zone: "Quay B", owner: "T. Iversen", p: "P2", sla: 48, note: "cycle +40s" },
  { id: "HZ-1036", subj: "Floodlight outage — apron 2", zone: "Quay A", owner: "M. Okafor", p: "P3", sla: 88, note: "temporary lighting set" },
  { id: "HZ-1035", subj: "Yard stacking height audit", zone: "Rail yard", owner: "A. Voss", p: "P3", sla: 74, note: "block C, rows 12–18" },
  { id: "HZ-1033", subj: "Handheld terminal sync lag", zone: "Gate 3", owner: "S. Brandt", p: "P2", sla: 41, note: "18 units affected" }
];
const CREW = [
  { name: "M. Okafor", role: "Quay A lead", load: 62 },
  { name: "S. Brandt", role: "Gate & OCR", load: 94 },
  { name: "A. Voss", role: "Rail yard", load: 38 },
  { name: "T. Iversen", role: "Quay B cranes", load: 71 },
  { name: "L. Duarte", role: "Floating relief", load: 22 }
];
const INCIDENTS = [
  { sev: "P1", title: "OCR lane 2 offline at Gate 3", body: "Recognition service restarted twice; manual check-in running. Trucks backing to the slip road.", opened: "17:04", age: "38 min", owner: "S. Brandt" },
  { sev: "P2", title: "Reefer bank 4 dropping temperature control", body: "Two units above setpoint after plug fault. Generator cable being run from bay 5.", opened: "16:41", age: "61 min", owner: "M. Okafor" },
  { sev: "P2", title: "QC 7 spreader pressure low", body: "Maintenance on station. Crane held from vessel 214E until 18:10 estimate.", opened: "16:12", age: "90 min", owner: "T. Iversen" },
  { sev: "P3", title: "Apron floodlight circuit 2 open", body: "Electrician assigned; temporary towers cover lanes 6–8. No operational impact logged.", opened: "14:58", age: "164 min", owner: "M. Okafor" }
];

let state = { tickets: null, incidents: INCIDENTS.map((x) => ({ ...x })), crew: CREW.map((x) => ({ ...x })) };
let filter = "All";
let search = "";
let route = "#/queues";

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "null");
    if (raw && Array.isArray(raw.tickets)) { state.tickets = raw.tickets; state.crew = raw.crew || state.crew; return; }
  } catch (e) {}
  state.tickets = TICKETS.map((x) => ({ ...x }));
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify({ tickets: state.tickets, crew: state.crew })); } catch (e) {}
}
load();

const matches = (t) => !search || (t.id + " " + t.subj + " " + t.zone + " " + t.owner + " " + (t.note || "")).toLowerCase().includes(search.toLowerCase());
const prio = (p) => `<span class="flag ${p.toLowerCase()}" aria-hidden="true"></span>${p}`;
function slaCell(m) {
  const pct = Math.max(4, Math.min(100, Math.round(((m + 20) / 110) * 100)));
  const cls = m < 0 ? "out" : m < 20 ? "low" : "";
  const label = m < 0 ? `${Math.abs(m)}m over` : `${m}m`;
  return `<span class="meter"><span class="bar"><i class="${cls}" style="width:${pct}%"></i></span><b>${label}</b></span>`;
}

function head(title, accent, lede, action) {
  return `<div class="head"><div><div class="crumb">shift b / ${route.replace("#/", "")}</div><h1>${title} <span class="accent">${accent}</span></h1>${lede ? `<p class="lede">${lede}</p>` : ""}</div><button id="primaryAction" class="btn solid">${action}</button></div>`;
}

function renderQueues() {
  const list = state.tickets.filter(matches).filter((t) => filter === "All" || t.p === filter);
  const rows = list.map((t) => `
    <tr data-item>
      <td><span class="id">${t.id}</span></td>
      <td><span class="flag ${t.p.toLowerCase()}" aria-hidden="true"></span><span class="sr">${t.p}</span></td>
      <td><span class="subj">${esc(t.subj)}</span><span class="meta">${esc(t.zone)} · ${esc(t.owner)}${t.note ? " · " + esc(t.note) : ""}</span></td>
      <td>${slaCell(t.sla)}</td>
    </tr>`).join("");
  const stubs = list.map((t) => `
    <article class="stub" data-item>
      <div class="top"><span class="id">${t.id} · ${t.zone}</span><span class="p">${prio(t.p)}</span></div>
      <h3>${esc(t.subj)}</h3>
      <div class="meta"><span>${esc(t.owner)}</span>${t.note ? `<span>${esc(t.note)}</span>` : ""}</div>
      ${slaCell(t.sla)}
    </article>`).join("");
  const breach = state.tickets.filter((t) => t.sla < 20).sort((a, b) => a.sla - b.sla);
  const crew = state.crew.map((c) => `
    <div class="crew-row"><div><span class="who">${esc(c.name)}</span><span class="role">${esc(c.role)}</span></div>
      <span class="cap" aria-label="capacity ${c.load}%"><i class="${c.load > 85 ? "high" : ""}" style="width:${c.load}%"></i></span></div>`).join("");
  const gates = [64, 82, 58, 90, 47, 72];
  return `${head("Dispatch", "queue", "Every open ticket against its SLA clock. Breaches rise to the top of the rail.", "New ticket")}
    <div class="ticker"><span>cut-off <b>17:40 UTC</b></span><span><b>${state.tickets.length}</b> open</span><span class="hot">${breach.length} inside 20 min</span><span>gate avg <b>11 min</b></span><span>sync <b>12 s ago</b></span></div>
    <div class="grid">
      <div class="col">
        <section class="panel" aria-label="Open tickets">
          <div class="panel-h"><h2>Open tickets</h2><span class="tag">${list.length} shown of ${state.tickets.length}</span></div>
          <div class="filters" role="group" aria-label="Filter by priority">
            ${["All", "P1", "P2", "P3"].map((f) => `<button class="chip" data-filter="${f}" aria-pressed="${filter === f}">${f}</button>`).join("")}
          </div>
          ${list.length ? `
          <table class="ledger ledger-view"><thead><tr><th>ID</th><th>Pri</th><th>Subject / owner</th><th>SLA clock</th></tr></thead><tbody>${rows}</tbody></table>
          <div class="stubs">${stubs}</div>` : `<div class="empty"><b>No tickets match</b>Clear the search or switch priority filter.</div>`}
        </section>
      </div>
      <aside class="rail">
        <section class="panel rail-panel"><div class="panel-h"><h2>Shift board</h2><span class="tag">load</span></div><div class="panel-b crew">${crew}</div></section>
        <section class="panel rail-panel"><div class="panel-h"><h2>Breach warnings</h2><span class="tag">SLA</span></div><div class="panel-b">
          ${breach.slice(0, 4).map((t) => `<div class="breach"><span>${t.id} · ${esc(t.zone)}</span><time>${t.sla < 0 ? Math.abs(t.sla) + "m over" : t.sla + "m"}</time></div>`).join("") || `<div class="breach"><span>Nothing inside 20 min</span><time>clear</time></div>`}
        </div></section>
        <section class="panel rail-panel"><div class="panel-h"><h2>Gate throughput</h2><span class="tag">trucks / 10m</span></div><div class="panel-b">
          <div class="gates" role="img" aria-label="Gate throughput across the last hour">${gates.map((g, i) => `<div class="gate"><i style="height:${g}%"></i><span>${String(i * 10).padStart(2, "0")}</span></div>`).join("")}</div>
        </div></section>
      </aside>
    </div>`;
}

function renderIncidents() {
  const list = state.incidents.filter(matches);
  return `${head("Live", "incidents", "Open incidents ordered by severity, with the response clock running from first report.", "Log incident")}
    <div class="ticker"><span>open <b>${list.length}</b></span><span>oldest <b>164 min</b></span><span>on-call <b>M. Okafor</b></span><span>handover <b>18:30 UTC</b></span></div>
    <div class="grid">
      <div class="col"><section class="panel">
        <div class="panel-h"><h2>Incident register</h2><span class="tag">shift B</span></div>
        ${list.length ? list.map((x) => `<article class="inc" data-item><div class="sev ${x.sev === "P1" ? "crit" : ""}">${x.sev}<div style="font:10.5px var(--mono);color:var(--dim);margin-top:2px">${x.age}</div></div>
          <div><h3>${esc(x.title)}</h3><p>${esc(x.body)}</p><div class="stamp"><span>opened ${x.opened}</span><span>owner ${esc(x.owner)}</span></div></div></article>`).join("") : `<div class="empty"><b>No incidents match</b>Try a different term.</div>`}
      </section></div>
      <aside class="rail">
        <section class="panel rail-panel"><div class="panel-h"><h2>Response log</h2><span class="tag">last 2 h</span></div><div class="panel-b"><ol class="timeline">
          <li><time>17:04</time>OCR lane 2 service restart, failed recognition loop</li>
          <li><time>16:52</time>Manual check-in opened, two clerks moved from lane 1</li>
          <li><time>16:41</time>Reefer bank 4 alarm acknowledged</li>
          <li><time>16:12</time>QC 7 held, maintenance dispatched</li>
        </ol></div></section>
        <section class="panel rail-panel"><div class="panel-h"><h2>Escalation path</h2><span class="tag">on call</span></div><div class="panel-b">
          <div class="roster-row"><span>Duty manager</span><span class="t">K. Salas</span></div>
          <div class="roster-row"><span>Engineering</span><span class="t">R. Mensah</span></div>
          <div class="roster-row"><span>Port police</span><span class="t">ext. 4411</span></div>
        </div></section>
      </aside>
    </div>`;
}

function renderShifts() {
  const list = state.crew.filter((c) => !search || (c.name + " " + c.role).toLowerCase().includes(search.toLowerCase()));
  const zones = ["Quay A", "Quay B", "Gate 3", "Rail yard"];
  const blocks = ["06–10", "10–14", "14–18", "18–22"];
  const grid = [3, 2, 2, 1, 2, 3, 2, 1, 3, 2, 3, 2, 1, 2, 2, 3];
  return `${head("Shift", "handover", "Coverage before the 18:30 handover. Red cells are single-person exposure.", "New ticket")}
    <div class="ticker"><span>shift <b>B</b></span><span>handover <b>18:30 UTC</b></span><span>crew on <b>${state.crew.length}</b></span><span>relief booked <b>1</b></span></div>
    <div class="grid">
      <div class="col">
        <section class="panel"><div class="panel-h"><h2>Coverage by zone</h2><span class="tag">people per block</span></div>
          <div class="panel-b"><table class="matrix"><thead><tr><th>Zone</th>${blocks.map((b) => `<th>${b}</th>`).join("")}</tr></thead>
          <tbody>${zones.map((z, r) => `<tr data-item><td>${z}</td>${blocks.map((_, c) => { const n = grid[r * 4 + c]; return `<td class="n${n}">${n}</td>`; }).join("")}</tr>`).join("")}</tbody></table></div>
        </section>
        <section class="panel"><div class="panel-h"><h2>Crew</h2><span class="tag">${list.length} shown</span></div><div class="panel-b">
          ${list.length ? list.map((c) => `<div class="roster-row" data-item><span>${esc(c.name)}</span><span class="t">${esc(c.role)} · ${c.load}%</span></div>`).join("") : `<div class="empty"><b>No crew match</b>Clear the search.</div>`}
        </div></section>
      </div>
      <aside class="rail">
        <section class="panel rail-panel"><div class="panel-h"><h2>Handover notes</h2><span class="tag">shift B → C</span></div><div class="panel-b"><ul class="notes">
          <li>Two reefer units in bank 4 on generator — carry across to shift C.</li>
          <li>Gate 3 lane 2 stays manual until OCR vendor confirms.</li>
          <li>QC 7 release estimate 18:10; keep vessel 214E on the priority board.</li>
          <li>Relief clerk booked for 18:00, check in at gate office.</li>
        </ul></div></section>
        <section class="panel rail-panel"><div class="panel-h"><h2>Open actions</h2><span class="tag">owner</span></div><div class="panel-b">
          <div class="roster-row"><span>Twistlock count</span><span class="t">A. Voss</span></div>
          <div class="roster-row"><span>Floodlight repair</span><span class="t">M. Okafor</span></div>
          <div class="roster-row"><span>Stack audit block C</span><span class="t">A. Voss</span></div>
        </div></section>
      </aside>
    </div>`;
}

function render() {
  closeDrawer();
  const main = $("#appMain");
  if (route === "#/incidents") main.innerHTML = renderIncidents();
  else if (route === "#/shifts") main.innerHTML = renderShifts();
  else main.innerHTML = renderQueues();
  $$(".nav a, .drawer a").forEach((a) => {
    const on = a.getAttribute("href") === route;
    a.classList.toggle("active", on);
    if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  });
  $$("[data-filter]").forEach((b) => b.addEventListener("click", () => { filter = b.dataset.filter; render(); }));
  const p = $("#primaryAction");
  if (p) p.addEventListener("click", openDialog);
}

let dialogReturn = null;
function openDialog() {
  dialogReturn = document.activeElement;
  const d = $("#appDialog");
  d.hidden = false;
  $("#ticketTitle").value = "";
  $("#ticketTitle").focus();
}
function closeDialog() {
  $("#appDialog").hidden = true;
  if (dialogReturn && document.contains(dialogReturn)) dialogReturn.focus();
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
  const subj = $("#ticketTitle").value.trim();
  if (subj.length < 3) { $("#ticketTitle").focus(); return; }
  const zone = $("#ticketZone").value;
  const p = $("#ticketPriority").value;
  state.tickets.unshift({ id: "HZ-" + (1043 + state.tickets.length), subj, zone, owner: "You", p, sla: 90, note: "raised this shift" });
  save(); closeDialog();
  filter = "All"; search = ""; $("#globalSearch").value = "";
  route = "#/queues"; if (location.hash !== route) location.hash = route;
  render();
  toast(`ticket posted — ${subj}`);
});
document.addEventListener("keydown", (e) => {
  if ($("#appDialog").hidden) return;
  if (e.key === "Escape") { e.preventDefault(); closeDialog(); }
  else trapFocus(e);
});
window.addEventListener("hashchange", () => { route = location.hash || "#/queues"; render(); });

route = location.hash || "#/queues";
render();
