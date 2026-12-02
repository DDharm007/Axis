"use strict";
const KEY = "relay.v05.armC";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

const SERVICES = [
  { name: "chat-gateway", region: "us-east-1", owner: "Priya Nair", status: "healthy", req: 182400, p95: 240, err: 0.4, cost: 148.2 },
  { name: "embeddings", region: "us-west-2", owner: "Sam Okafor", status: "healthy", req: 96400, p95: 180, err: 0.2, cost: 92.6 },
  { name: "rerank-v2", region: "eu-west-1", owner: "Maya Chen", status: "degraded", req: 41200, p95: 610, err: 2.8, cost: 61.4 },
  { name: "batch-ingest", region: "us-east-1", owner: "Liam Weiss", status: "healthy", req: 28700, p95: 990, err: 0.1, cost: 44.9 },
  { name: "stream-relay", region: "ap-south-1", owner: "Ada Brooks", status: "maintenance", req: 15300, p95: 320, err: 1.1, cost: 33.7 },
  { name: "vector-cache", region: "us-east-1", owner: "Priya Nair", status: "healthy", req: 312800, p95: 95, err: 0.05, cost: 21.3 }
];
const HOURLY = [42,36,31,28,26,25,29,38,52,61,68,73,79,84,88,91,94,92,86,78,66,55,47,43];
const LATENCY = [210,224,238,232,240,252,246,239,244,238,250,242];
const SEED_KEYS = [
  { id: "k1", name: "production-worker", prefix: "rk_live_7f2a", scopes: "read, write", created: "2025-08-14", used: "2 min ago", status: "active" },
  { id: "k2", name: "dashboard-readonly", prefix: "rk_live_91cd", scopes: "read", created: "2025-09-02", used: "14 min ago", status: "active" },
  { id: "k3", name: "ci-batch", prefix: "rk_live_2b4e", scopes: "read, write", created: "2025-06-21", used: "3 h ago", status: "active" }
];

function load() { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch { return null; } }
let state = load() || { keys: SEED_KEYS.slice() };
function save() { localStorage.setItem(KEY, JSON.stringify(state)); }
let route = location.hash || "#/overview";
let search = "";
let dialogReturn = null;

const nf = new Intl.NumberFormat("en-US");

function toast(msg) {
  const el = $("#appStatus");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toast.t);
  toast.t = setTimeout(() => el.classList.remove("show"), 2100);
}

function ledFor(status) {
  const cls = status === "healthy" ? "" : status === "degraded" ? " amber" : status === "maintenance" ? " red" : " amber";
  return `<span class="led${cls}" aria-hidden="true"></span>`;
}

function badgeFor(status) {
  const cls = status === "healthy" ? "ok" : status === "degraded" ? "warn" : status === "maintenance" ? "bad" : "dim";
  return `<span class="badge ${cls}">${ledFor(status)}${status}</span>`;
}

function chartSVG() {
  const w = 700, h = 230, padL = 40, padR = 10, padT = 10, padB = 26;
  const max = Math.ceil(Math.max(...HOURLY) / 20) * 20;
  const bw = (w - padL - padR) / HOURLY.length;
  const grid = [0, .25, .5, .75, 1].map(f => {
    const y = h - padB - f * (h - padT - padB);
    return `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${w - padR}" y2="${y.toFixed(1)}" stroke="#1d2730"></line>
      <text x="${padL - 6}" y="${(y + 3).toFixed(1)}" text-anchor="end" font-size="11" fill="#9db0a6" font-family="Cascadia Mono, monospace">${Math.round(max * f)}k</text>`;
  }).join("");
  const bars = HOURLY.map((v, i) => {
    const bh = (v / max) * (h - padT - padB);
    return `<rect x="${(padL + i * bw + 2).toFixed(1)}" y="${(h - padB - bh).toFixed(1)}" width="${(bw - 4).toFixed(1)}" height="${bh.toFixed(1)}" fill="${i === 15 ? "#c4f24e" : "#3f5a2a"}"></rect>`;
  }).join("");
  const labels = [0, 8, 16, 23].map(i => `<text x="${(padL + i * bw + 2).toFixed(1)}" y="${h - 8}" font-size="9" fill="#9db0a6" font-family="Cascadia Mono, monospace">${String(i).padStart(2, "0")}:00</text>`).join("");
  return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Requests per hour, peak 94 thousand at 16:00">${grid}${bars}${labels}
    <line x1="${(padL + 15 * bw).toFixed(1)}" y1="${padT}" x2="${(padL + 15 * bw).toFixed(1)}" y2="${h - padB}" stroke="#c4f24e" stroke-dasharray="2 3" opacity=".55"></line></svg>`;
}

function sparkSVG(values, label) {
  const w = 220, h = 54, pad = 4;
  const min = Math.min(...values), max = Math.max(...values);
  const d = values.map((v, i) => `${i ? "L" : "M"}${(pad + i / (values.length - 1) * (w - pad * 2)).toFixed(1)} ${(h - pad - (v - min) / (max - min || 1) * (h - pad * 2)).toFixed(1)}`).join(" ");
  return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${d ? `<path d="${d}" fill="none" stroke="#c4f24e" stroke-width="1.6"></path>` : ""}</svg>`;
}

function matches(s) {
  const q = search.trim().toLowerCase();
  return !q || (s.name + " " + s.region + " " + s.owner + " " + s.status).toLowerCase().includes(q);
}

function serviceTable(rows) {
  return `<div class="svc-view"><table><thead><tr><th>Service</th><th>Owner</th><th>Status</th><th class="num">Requests</th><th class="num">p95</th><th class="num">Errors</th><th class="num">Cost</th></tr></thead><tbody>
    ${rows.map(s => `<tr data-item>
      <td><div class="svc-name">${ledFor(s.status)}${s.name}</div><div class="svc-region">${s.region}</div></td>
      <td>${s.owner}</td><td>${badgeFor(s.status)}</td>
      <td class="num">${nf.format(s.req)}</td><td class="num">${s.p95} ms</td><td class="num">${s.err.toFixed(2)}%</td><td class="num">$${s.cost.toFixed(2)}</td>
    </tr>`).join("") || `<tr><td colspan="7" class="empty">No services match <code>${search}</code>. Clear the query to see all six.</td></tr>`}
  </tbody></table></div>
  <div class="cards">${rows.map(s => `<article class="svc-card" data-item>
    <div class="top"><div class="svc-name">${ledFor(s.status)}${s.name}</div>${badgeFor(s.status)}</div>
    <div class="meta"><span>${s.owner}</span><span>${s.region}</span></div>
    <div class="meta" style="margin-top:8px"><span>req <b>${nf.format(s.req)}</b></span><span>p95 <b>${s.p95} ms</b></span><span>err <b>${s.err.toFixed(2)}%</b></span><span>cost <b>$${s.cost.toFixed(2)}</b></span></div>
  </article>`).join("") || `<p class="empty">No services match “${search}”.</p>`}</div>`;
}

function renderOverview() {
  const rows = SERVICES.filter(matches);
  const totals = SERVICES.reduce((a, s) => ({ req: a.req + s.req, err: a.err + s.err }), { req: 0, err: 0 });
  const recent = state.keys.slice(0, 3);
  return `
    <div class="head">
      <div><div class="crumb">edge / overview</div><h1>Gateway <span class="accent">health</span></h1></div>
      <button id="primaryAction" class="btn lime">Create API key</button>
    </div>
    <div class="kpis-inline" style="margin-bottom:14px">
      <span>requests <b>${nf.format(totals.req)}</b></span>
      <span>services <b>${SERVICES.length}</b></span>
      <span>degraded <b>${SERVICES.filter(s => s.status === "degraded").length}</b></span>
      <span>spend <b>$${SERVICES.reduce((a, s) => a + s.cost, 0).toFixed(0)}</b></span>
      <span class="live"><span class="led" aria-hidden="true"></span>live · us-east-1</span>
    </div>
    <div class="grid">
      <div class="col" style="display:grid;gap:14px;min-width:0">
        <section class="panel">
          <div class="panel-h"><h2>Request volume / 24h</h2><span class="tag">peak 94k · 16:00</span></div>
          <div class="panel-b">${chartSVG()}<div class="axis-note"><span>UTC · 15 min buckets</span><span>lime mark = shift handover</span></div></div>
        </section>
        <section class="panel">
          <div class="panel-h"><h2>Services</h2><span class="tag">${rows.length} shown · ${SERVICES.length} total</span></div>
          ${serviceTable(rows)}
        </section>
      </div>
      <aside class="panel sig" aria-label="Signal rail">
        <div class="sig-row"><div><div class="k">p95 latency</div><div class="v">240<small>ms</small></div><div class="sub">target &lt; 300 ms · ${sparkSVG(LATENCY, "p95 latency over last 12 intervals")}</div></div></div>
        <div class="sig-row"><div><div class="k">error rate</div><div class="v">0.9<small>%</small></div><div class="sub">2 services need a look</div></div></div>
        <div class="sig-row"><div><div class="k">spend today</div><div class="v">$412<small>/ $600</small></div><div class="sub">69% of daily budget</div></div></div>
        <div class="sig-row"><div><div class="k">recent keys</div>${recent.map(k => `<div class="sub" style="display:flex;justify-content:space-between;gap:8px;margin-top:4px"><span class="mono">${k.name}</span><span class="mono">${k.used}</span></div>`).join("")}</div></div>
      </aside>
    </div>
    <div class="logbar" aria-hidden="true"><span class="t">16:28:41</span> <b>chat-gateway</b> 200 241ms · <span class="t">16:28:41</span> <b>embeddings</b> 200 180ms · <span class="t">16:28:40</span> <b>rerank-v2</b> 503 612ms · <span class="t">16:28:40</span> <b>vector-cache</b> 200 95ms</div>`;
}

function keyTable() {
  return `<div class="scrollx"><table><thead><tr><th>Name</th><th>Prefix</th><th>Scopes</th><th>Created</th><th>Last used</th><th>Status</th><th></th></tr></thead><tbody>
    ${state.keys.map(k => `<tr data-item>
      <td class="mono">${k.name}</td><td class="mono">${k.prefix}…</td>
      <td>${k.scopes.split(",").map(s => `<span class="scope">${s.trim()}</span>`).join("")}</td>
      <td class="mono">${k.created}</td><td class="mono">${k.used}</td>
      <td>${k.status === "active" ? `<span class="badge ok">${ledFor("healthy")}active</span>` : `<span class="badge dim">revoked</span>`}</td>
      <td style="white-space:nowrap"><button class="btn small" data-rotate="${k.id}" ${k.status !== "active" ? "disabled" : ""}>Rotate</button> <button class="btn small" data-revoke="${k.id}" ${k.status !== "active" ? "disabled" : ""}>Revoke</button></td>
    </tr>`).join("")}
  </tbody></table></div>`;
}

function renderKeys() {
  return `
    <div class="head"><div><div class="crumb">edge / keys</div><h1>API <span class="accent">keys</span></h1></div>
      <button id="primaryAction" class="btn lime">Create API key</button></div>
    <p class="hint" style="margin:-6px 0 14px">Secrets are shown once at creation; rotate replaces the secret and keeps the name.</p>
    <section class="panel"><div class="panel-h"><h2>Keys</h2><span class="tag">${state.keys.filter(k => k.status === "active").length} active</span></div>
      <div class="panel-b" style="padding:0">${keyTable()}<p class="axis-note" style="padding:10px 12px">scope changes are reviewed in audit · rotate invalidates old secret immediately</p></div>
    </section>`;
}

function usageBars() {
  const groups = [0, 1, 2, 3, 4, 5].map(g => SERVICES.slice(0, 4).map((s, i) => Math.round(s.req / 6 * (0.75 + .1 * ((g + i) % 3)))));
  const max = Math.max(...groups.flat());
  const tones = ["#c4f24e", "#7fa544", "#a8bfb2", "#3b4a52"];
  return `<div class="bars" role="img" aria-label="Requests by service across four-hour blocks">
    ${groups.map((vals, gi) => `<div class="bar-g"><div class="bar-set">${vals.map((v, si) => `<i style="height:${(v / max * 100).toFixed(1)}%;background:${tones[si]}"></i>`).join("")}</div><span class="bar-l">${String(gi * 4).padStart(2, "0")}h</span></div>`).join("")}
  </div>
  <div class="bar-key">${SERVICES.slice(0, 4).map((s, i) => `<span><i style="background:${tones[i]}"></i>${s.name}</span>`).join("")}</div>`;
}

function renderUsage() {
  const codes = [
    { code: "200 OK", n: 1284000, share: 94.1 },
    { code: "429 Rate limit", n: 41200, share: 3.0 },
    { code: "503 Unavailable", n: 28700, share: 2.1 },
    { code: "400 Bad request", n: 10600, share: 0.8 }
  ];
  const log = [
    ["16:28:41", "chat-gateway", "200", "241 ms"],
    ["16:28:41", "embeddings", "200", "180 ms"],
    ["16:28:40", "rerank-v2", "503", "612 ms"],
    ["16:28:40", "vector-cache", "200", "95 ms"],
    ["16:28:39", "batch-ingest", "200", "988 ms"],
    ["16:28:39", "stream-relay", "429", "318 ms"]
  ];
  return `
    <div class="head"><div><div class="crumb">edge / usage</div><h1>Usage <span class="accent">signal</span></h1></div>
      <button id="primaryAction" class="btn lime">Create API key</button></div>
    <div class="grid">
      <div class="col" style="display:grid;gap:14px;min-width:0">
        <section class="panel"><div class="panel-h"><h2>Volume by service</h2><span class="tag">4h blocks · UTC</span></div><div class="panel-b">${usageBars()}</div></section>
        <section class="panel"><div class="panel-h"><h2>Recent requests</h2><span class="tag">live tail</span></div>
          <div class="panel-b" style="padding:0">${log.map(r => `<div class="sig-row" data-item style="padding:9px 14px"><span class="mono">${r[0]}</span><span class="mono">${r[1]}</span><span class="mono" style="color:${r[2] === "200" ? "#c4f24e" : "#ff8a7a"}">${r[2]}</span><span class="mono">${r[3]}</span></div>`).join("")}</div>
        </section>
      </div>
      <aside class="panel sig" aria-label="Latency and errors">
        <div class="sig-row"><div><div class="k">p50 / p95</div><div class="v">142<small>/ 240 ms</small></div><div class="sub">p95 target 300 ms · 12% headroom</div></div></div>
        <div class="sig-row"><div><div class="k">error codes</div>${codes.map(c => `<div class="sub" style="display:flex;justify-content:space-between;gap:8px;margin-top:5px"><span class="mono">${c.code}</span><span class="mono">${(c.n / 1000000).toFixed(2)}M · ${c.share}%</span></div>`).join("")}</div></div>
        <div class="sig-row"><div><div class="k">note</div><div class="sub">rerank-v2 accounts for 2.1% error share while rolling deploys finish at 17:00 UTC.</div></div></div>
      </aside>
    </div>`;
}

function render() {
  closeDrawer();
  const main = $("#appMain");
  if (route === "#/keys") main.innerHTML = renderKeys();
  else if (route === "#/usage") main.innerHTML = renderUsage();
  else main.innerHTML = renderOverview();

  $$(".nav a").forEach(a => {
    const active = a.getAttribute("href") === route;
    a.classList.toggle("active", active);
    if (active) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  });
  $("#globalSearch").value = search;
  const p = $("#primaryAction");
  if (p) p.addEventListener("click", openDialog);
  $$("[data-rotate]").forEach(b => b.addEventListener("click", () => rotateKey(b.dataset.rotate)));
  $$("[data-revoke]").forEach(b => b.addEventListener("click", () => revokeKey(b.dataset.revoke)));
}

function rotateKey(id) {
  const k = state.keys.find(x => x.id === id);
  if (!k) return;
  k.prefix = "rk_live_" + Math.random().toString(16).slice(2, 6);
  k.used = "just now";
  save(); render();
  toast(`${k.name} rotated — old secret invalidated`);
}
function revokeKey(id) {
  const k = state.keys.find(x => x.id === id);
  if (!k) return;
  k.status = "revoked"; k.used = "—";
  save(); render();
  toast(`${k.name} revoked`);
}

function openDialog() {
  dialogReturn = document.activeElement;
  const d = $("#appDialog");
  d.hidden = false;
  $("#keyName").value = "";
  $("#keyName").focus();
}
function closeDialog() {
  $("#appDialog").hidden = true;
  if (dialogReturn) dialogReturn.focus();
}
function trapFocus(e) {
  if (e.key !== "Tab") return;
  const f = $$("#appForm input, #appForm select, #appForm button").filter(el => !el.disabled);
  if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}
function openDrawer() { $("#navDrawer").classList.add("open"); $("#navToggle").setAttribute("aria-expanded", "true"); }
function closeDrawer() { $("#navDrawer").classList.remove("open"); $("#navToggle").setAttribute("aria-expanded", "false"); }

$("#navToggle").addEventListener("click", () => $("#navDrawer").classList.contains("open") ? closeDrawer() : openDrawer());
$("#globalSearch").addEventListener("input", e => {
  search = e.target.value;
  if (route !== "#/overview") { location.hash = "#/overview"; }
  else render();
});
$("#cancelDialog").addEventListener("click", closeDialog);
$("#appDialog").addEventListener("click", e => { if (e.target.id === "appDialog") closeDialog(); });
$("#appForm").addEventListener("submit", e => {
  e.preventDefault();
  const name = $("#keyName").value.trim();
  if (name.length < 3) { $("#keyName").focus(); return; }
  const scopes = $("#keyScopes").value;
  state.keys.unshift({ id: "k" + Date.now(), name, prefix: "rk_live_" + Math.random().toString(16).slice(2, 6), scopes, created: new Date().toISOString().slice(0, 10), used: "just now", status: "active" });
  save(); closeDialog(); render();
  toast(`key ${name} created — copy the secret now`);
});
document.addEventListener("keydown", e => {
  if ($("#appDialog").hidden) return;
  if (e.key === "Escape") { e.preventDefault(); closeDialog(); }
  else trapFocus(e);
});
window.addEventListener("hashchange", () => { route = location.hash || "#/overview"; render(); });

route = location.hash || "#/overview";
render();
