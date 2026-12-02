(function () {
  "use strict";
  const KEY = "relay.v05.armA";
  const SEED = {
    services: [
      { id: "chat-gateway", region: "us-east-1", owner: "Priya Nair", status: "healthy", requests: 182400, p95: 240, err: 0.4 },
      { id: "embeddings", region: "us-west-2", owner: "Sam Okafor", status: "healthy", requests: 96400, p95: 180, err: 0.2 },
      { id: "rerank-v2", region: "eu-west-1", owner: "Maya Chen", status: "degraded", requests: 41200, p95: 610, err: 2.8 },
      { id: "batch-ingest", region: "us-east-1", owner: "Liam Weiss", status: "healthy", requests: 28700, p95: 990, err: 0.1 },
      { id: "stream-relay", region: "ap-south-1", owner: "Ada Brooks", status: "maintenance", requests: 15300, p95: 320, err: 1.1 }
    ],
    keys: [
      { id: "k1", name: "production-worker", prefix: "rk_live_7f2a", scopes: "read,write", created: "2026-11-02", lastUsed: "2 min ago", status: "active" },
      { id: "k2", name: "dashboard-readonly", prefix: "rk_live_91cd", scopes: "read", created: "2026-10-18", lastUsed: "14 min ago", status: "active" },
      { id: "k3", name: "ci-batch", prefix: "rk_live_2b4e", scopes: "read,write", created: "2026-09-30", lastUsed: "3 h ago", status: "active" }
    ],
    hours: [1200, 980, 760, 640, 720, 1180, 1900, 2600, 3100, 3400, 3550, 3680, 3410, 3620, 3900, 4100, 3980, 3700, 3400, 3100, 2700, 2200, 1800, 1400],
    latency: [ { label: "p50", chat: 96, emb: 64, rerank: 210 }, { label: "p95", chat: 240, emb: 180, rerank: 610 }, { label: "p99", chat: 410, emb: 300, rerank: 940 } ],
    errors: [ { code: "429", count: 4120, share: "58%" }, { code: "503", count: 1780, share: "25%" }, { code: "400", count: 820, share: "12%" }, { code: "504", count: 360, share: "5%" } ],
    log: [
      { t: "12:41:09", service: "chat-gateway", status: 200, ms: 188 },
      { t: "12:41:02", service: "rerank-v2", status: 200, ms: 604 },
      { t: "12:40:58", service: "chat-gateway", status: 429, ms: 12 },
      { t: "12:40:51", service: "embeddings", status: 200, ms: 71 },
      { t: "12:40:44", service: "batch-ingest", status: 503, ms: 1204 }
    ]
  };
  const state = load();
  let route = "overview";
  let term = "";
  let lastFocus = null;

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || "null");
      return saved ? { keys: saved.keys || SEED.keys } : { keys: SEED.keys.slice() };
    } catch { return { keys: SEED.keys.slice() }; }
  }
  function save() { localStorage.setItem(KEY, JSON.stringify({ keys: state.keys })); }
  const el = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const match = (s) => !term || s.toLowerCase().includes(term.toLowerCase());

  function totalRequests() { return SEED.services.reduce((n, s) => n + s.requests, 0); }
  function fmt(n) { return n.toLocaleString("en-US"); }

  function barsSvg(values, labels, color) {
    const w = 640, h = 180, pad = 18, bw = (w - pad * 2) / values.length;
    const max = Math.max(...values);
    const bars = values.map((v, i) => {
      const bh = Math.round((v / max) * (h - 40));
      return `<rect x="${pad + i * bw + 2}" y="${h - 24 - bh}" width="${bw - 4}" height="${bh}" fill="${color}" opacity="${i === values.length - 1 ? 1 : 0.62}"/>`;
    }).join("");
    const ticks = [0, 6, 12, 18].map((p, i) => `<text x="${pad + p * bw + 4}" y="${h - 8}" fill="#9aa8c2" font-size="10">${labels[i] || ""}</text>`).join("");
    return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Request volume by hour">${bars}${ticks}</svg>`;
  }

  function renderOverview() {
    const services = SEED.services.filter((s) => match(s.id + " " + s.owner + " " + s.region));
    const recent = state.keys.filter((k) => match(k.name)).slice(-3);
    const rows = services.map((s) => `<tr data-item data-name="${esc(s.id)}">
      <td><strong>${esc(s.id)}</strong><div class="muted" style="font-size:12px">${esc(s.region)}</div></td>
      <td>${esc(s.owner)}</td>
      <td><span class="badge ${s.status}">${esc(s.status)}</span></td>
      <td class="num">${fmt(s.requests)}</td>
      <td class="num">${s.p95} ms</td>
      <td class="num">${s.err}%</td></tr>`).join("");
    const keyRows = recent.map((k) => `<tr data-item data-name="${esc(k.name)}"><td>${esc(k.name)}</td><td class="log">${esc(k.prefix)}…</td><td class="num">${esc(k.lastUsed)}</td></tr>`).join("");
    el("appMain").innerHTML = `
      <h1>Overview</h1>
      <p class="sub">Gateway traffic and service health for the last 24 hours.</p>
      <div class="grid kpis">
        <div class="card kpi"><div class="lab">Requests today</div><div class="val">${fmt(totalRequests())}</div><div class="hint">+8.4% vs yesterday</div></div>
        <div class="card kpi"><div class="lab">p95 latency</div><div class="val">240 ms</div><div class="hint">target &lt; 300 ms</div></div>
        <div class="card kpi"><div class="lab">Error rate</div><div class="val">0.9%</div><div class="hint">2 services degraded</div></div>
        <div class="card kpi"><div class="lab">Spend today</div><div class="val">$412</div><div class="hint">budget $600</div></div>
      </div>
      <div class="two">
        <section class="card"><h2 class="panel-title">Requests by hour <span>24h</span></h2>${barsSvg(SEED.hours, ["00", "06", "12", "18"], "#a3e635")}</section>
        <section class="card"><h2 class="panel-title">Recent keys <span>${recent.length}</span></h2>
          <table><thead><tr><th>Name</th><th>Prefix</th><th class="num">Last used</th></tr></thead><tbody>${keyRows || '<tr><td colspan="3" class="empty">No keys match.</td></tr>'}</tbody></table>
          <div style="margin-top:12px"><button class="btn primary" id="primaryAction">Create API key</button></div>
        </section>
      </div>
      <section class="card"><h2 class="panel-title">Services <span>${services.length} shown</span></h2>
        <div class="table-wrap"><table><thead><tr><th>Service</th><th>Owner</th><th>Status</th><th class="num">Requests</th><th class="num">p95</th><th class="num">Errors</th></tr></thead>
        <tbody>${rows || '<tr><td colspan="6" class="empty">No services match your search.</td></tr>'}</tbody></table></div>
      </section>`;
    el("primaryAction").addEventListener("click", openDialog);
  }

  function renderKeys() {
    const rows = state.keys.filter((k) => match(k.name + " " + k.scopes)).map((k) => `<tr data-item data-name="${esc(k.name)}">
      <td><strong>${esc(k.name)}</strong></td><td class="log">${esc(k.prefix)}…</td><td>${esc(k.scopes)}</td>
      <td>${esc(k.created)}</td><td>${esc(k.lastUsed)}</td><td><span class="badge ${k.status}">${esc(k.status)}</span></td>
      <td><button class="btn small" data-rotate="${k.id}">Rotate</button> <button class="btn small" data-revoke="${k.id}">Revoke</button></td></tr>`).join("");
    el("appMain").innerHTML = `
      <h1>API Keys</h1><p class="sub">Manage gateway credentials. Secrets are shown once at creation.</p>
      <div class="toolbar"><div class="chips"><span class="chip on">All keys</span><span class="chip">Active</span></div><button class="btn primary" id="primaryAction">Create API key</button></div>
      <section class="card"><div class="table-wrap"><table><thead><tr><th>Name</th><th>Prefix</th><th>Scopes</th><th>Created</th><th>Last used</th><th>Status</th><th>Actions</th></tr></thead>
      <tbody>${rows || '<tr><td colspan="7" class="empty">No keys match.</td></tr>'}</tbody></table></div></section>`;
    el("primaryAction").addEventListener("click", openDialog);
    el("appMain").querySelectorAll("[data-rotate]").forEach((b) => b.addEventListener("click", () => {
      const k = state.keys.find((x) => x.id === b.dataset.rotate);
      if (k) { k.lastUsed = "just now"; save(); render(); notify(`Rotated ${k.name}`); }
    }));
    el("appMain").querySelectorAll("[data-revoke]").forEach((b) => b.addEventListener("click", () => {
      state.keys = state.keys.filter((x) => x.id !== b.dataset.revoke); save(); render(); notify("Key revoked");
    }));
  }

  function renderUsage() {
    const log = SEED.log.filter((r) => match(r.service + " " + r.status));
    el("appMain").innerHTML = `
      <h1>Usage</h1><p class="sub">Per-hour volume, latency, and error composition.</p>
      <div class="two">
        <section class="card"><h2 class="panel-title">Volume by service <span>24h</span></h2>${barsSvg([4200, 3900, 3600, 3100, 2800, 3300, 4100, 4600, 4900, 4700, 5100, 5300], ["00", "06", "12", "18"], "#60a5fa")}</section>
        <section class="card"><h2 class="panel-title">Error codes <span>this week</span></h2>
          ${SEED.errors.map((e) => `<div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--line)"><span class="log">${e.code}</span><span class="num">${fmt(e.count)} · ${e.share}</span></div>`).join("")}
        </section>
      </div>
      <section class="card" style="margin-bottom:16px"><h2 class="panel-title">Latency comparison <span>ms</span></h2>
        <table><thead><tr><th>Percentile</th><th class="num">chat-gateway</th><th class="num">embeddings</th><th class="num">rerank-v2</th></tr></thead>
        <tbody>${SEED.latency.map((r) => `<tr><td>${r.label}</td><td class="num">${r.chat}</td><td class="num">${r.emb}</td><td class="num">${r.rerank}</td></tr>`).join("")}</tbody></table>
      </section>
      <section class="card"><h2 class="panel-title">Recent requests <span>live sample</span></h2>
        <div class="table-wrap"><table class="log"><thead><tr><th>Time</th><th>Service</th><th class="num">Status</th><th class="num">Latency</th></tr></thead>
        <tbody>${log.map((r) => `<tr data-item><td>${r.t}</td><td>${r.service}</td><td class="num">${r.status}</td><td class="num">${r.ms} ms</td></tr>`).join("") || '<tr><td colspan="4" class="empty">No requests match.</td></tr>'}</tbody></table></div>
      </section>`;
  }

  function render() {
    if (route === "keys") renderKeys(); else if (route === "usage") renderUsage(); else renderOverview();
    document.querySelectorAll("a[data-nav]").forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#/" + route));
  }

  function notify(msg) {
    const s = el("appStatus"); s.textContent = msg; s.classList.add("show");
    clearTimeout(notify.t); notify.t = setTimeout(() => s.classList.remove("show"), 2200);
  }

  function openDialog() {
    lastFocus = document.activeElement;
    const d = el("appDialog"); d.hidden = false;
    el("keyName").value = ""; el("keyName").focus();
  }
  function closeDialog() {
    el("appDialog").hidden = true;
    if (lastFocus) lastFocus.focus();
  }

  el("appForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = el("keyName").value.trim();
    if (name.length < 3) { el("keyName").focus(); return; }
    const id = "k" + Date.now();
    state.keys.push({ id, name, prefix: "rk_live_" + Math.random().toString(16).slice(2, 6), scopes: el("keyScope").value, created: "2026-12-02", lastUsed: "never", status: "active" });
    save(); closeDialog(); render(); notify("API key created");
  });
  el("cancelDialog").addEventListener("click", closeDialog);
  el("appDialog").addEventListener("click", (e) => { if (e.target.id === "appDialog") closeDialog(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !el("appDialog").hidden) { e.preventDefault(); closeDialog(); } });

  el("globalSearch").addEventListener("input", (e) => { term = e.target.value.trim(); render(); });

  el("navToggle").addEventListener("click", () => {
    const nav = el("navDrawer");
    const open = nav.classList.toggle("open");
    el("navToggle").setAttribute("aria-expanded", String(open));
  });
  el("navDrawer").addEventListener("click", (e) => {
    if (e.target.matches("a")) { el("navDrawer").classList.remove("open"); el("navToggle").setAttribute("aria-expanded", "false"); }
  });

  function go() {
    const h = (location.hash || "#/overview").replace(/^#\//, "").split("/")[0];
    route = ["overview", "keys", "usage"].includes(h) ? h : "overview";
    term = el("globalSearch").value.trim();
    render();
  }
  window.addEventListener("hashchange", go);
  go();
})();
