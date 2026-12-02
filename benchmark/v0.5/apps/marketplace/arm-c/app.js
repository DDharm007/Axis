const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));
const KEY = "depot.v05.armC";
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

function toast(msg) {
  const el = $("#appStatus");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toast.t);
  toast.t = setTimeout(() => el.classList.remove("show"), 2100);
}

const SEED = [
  { name: "Shipwright's brace, 1930s", maker: "H. Aldous & Sons", cat: "Tools", price: 180, city: "Portland", cond: "Good, original jaws", desc: "Beech body with brass fittings, sweeps clean and holds a bit true." },
  { name: "Ludwig snare, brass shell", maker: "Ludwig, Chicago", cat: "Instruments", price: 420, city: "Chicago", cond: "Excellent, re-headed", desc: "14×6.5 brass shell with a dry, cutting tone. Throw-off rebuilt last year." },
  { name: "Drafting stool, swivel", maker: "Viking workshop", cat: "Furniture", price: 240, city: "Oslo", cond: "Fair, patinated", desc: "Maple seat on a cast base. Height screw stiff but complete." },
  { name: "Enamel pendant lamp", maker: "Workshop no. 4", cat: "Lighting", price: 95, city: "Lisbon", cond: "Good, rewired", desc: "Deep green enamel with cream interior. New cloth flex and plug." },
  { name: "Cooper's plane, long sole", maker: "Unstamped", cat: "Tools", price: 160, city: "Bristol", cond: "Fair, honest wear", desc: "Oak sole, forged iron. Cuts well after a light sharpening." },
  { name: "Field recorder, reel to reel", maker: "Tandberg", cat: "Instruments", price: 520, city: "Bergen", cond: "Serviced 2024", desc: "Model 15 with two reels and a spare belt. Heads show light use." },
  { name: "Workbench, ash top", maker: "Joinery run", cat: "Furniture", price: 680, city: "Leeds", cond: "Very good", desc: "1.8m ash top, three vices, shelf below. Dismantles for transport." },
  { name: "Workshop task lamp", maker: "Anglepoise", cat: "Lighting", price: 130, city: "London", cond: "Good, original switch", desc: "Black articulated arm, weighted base, spring tension correct." },
  { name: "Boatbuilder's adze", maker: "Hewn & Co.", cat: "Tools", price: 210, city: "Portland", cond: "Good, sharpened", desc: "Single-bevel head on a curved ash handle. Light pitting on the poll." }
];
const SELLERS = [
  { name: "H. Aldous & Sons", craft: "Tool dealers", city: "Portland", rating: 4.9, sales: 312, verified: true },
  { name: "K. Mbeki", craft: "Instrument repair", city: "Chicago", rating: 4.8, sales: 187, verified: true },
  { name: "Viking workshop", craft: "Furniture makers", city: "Oslo", rating: 4.7, sales: 96, verified: true },
  { name: "Casa Enamel", craft: "Lighting salvage", city: "Lisbon", rating: 4.6, sales: 241, verified: false },
  { name: "Hewn & Co.", craft: "Tool dealers", city: "Portland", rating: 5.0, sales: 58, verified: true },
  { name: "Northern Sound", craft: "Studio gear", city: "Bergen", rating: 4.5, sales: 134, verified: false }
];
const SEED_TRAY = [
  { name: "Cooper's mallet, lignum", cat: "Tools", price: 64, status: "live" },
  { name: "Map cabinet, 12 drawer", cat: "Furniture", price: 350, status: "review" }
];

let state = { listings: null, tray: null };
let catFilter = "All";
let search = "";
let route = "#/browse";

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "null");
    if (raw && Array.isArray(raw.listings)) { state.listings = raw.listings; state.tray = raw.tray || SEED_TRAY; return; }
  } catch (e) {}
  state.listings = SEED.map((x, i) => ({ ...x, plate: i + 1 }));
  state.tray = SEED_TRAY.map((x) => ({ ...x }));
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
load();

const pad = (n) => String(n).padStart(2, "0");
const visible = (l) => (!search || (l.name + " " + l.maker + " " + l.city + " " + l.cat).toLowerCase().includes(search.toLowerCase())) && (catFilter === "All" || l.cat === catFilter);

function card(l) {
  return `<article class="card" data-item>
    <div class="rownum"><span>NO. ${pad(l.plate)}</span><span class="cat">${l.cat}</span></div>
    <h3>${esc(l.name)}</h3>
    <span class="maker">${esc(l.maker)} · ${l.city}</span>
    <p class="desc">${esc(l.desc || "")}</p>
    <div class="foot"><span class="price">$${l.price}</span><span class="city">${esc(l.cond || "Good")}</span><a class="view" href="#/browse" aria-label="View ${esc(l.name)}">View →</a></div>
  </article>`;
}

function renderBrowse() {
  const list = state.listings.filter(visible);
  const feature = state.listings[0];
  return `<section class="mast" aria-label="Catalogue masthead">
      <div><div class="kicker">Catalogue 04 · autumn drop</div><h1>The market for <em>working objects</em></h1>
        <p class="lede">Tools, instruments, furniture and light from small workshops and honest salvage. Every listing inspected, every seller rated.</p></div>
      <button id="primaryAction" class="btn solid">List an item</button>
    </section>
    <p class="factstrip"><span><b>142</b> listings</span><span><b>18</b> cities</span><span><b>96%</b> ship within two days</span><span>curator <b>M. Reyes</b></span></p>
    <div class="feature">
      <div class="plate">
        <span class="no">FEATURED · NO. ${pad(feature.plate)}</span>
        <div><h2>${esc(feature.name)}</h2><span class="maker">${esc(feature.maker)} · ${feature.city}</span></div>
        <span class="price">$${feature.price}</span>
      </div>
      <div class="notes"><h3>Curator's note</h3><p>${esc(feature.desc)}</p>
        <div class="kv"><span>Condition</span><span>${esc(feature.cond)}</span></div>
        <div class="kv"><span>Category</span><span>${feature.cat}</span></div>
        <div class="kv"><span>Ships from</span><span>${feature.city}</span></div>
        <div class="kv"><span>Returns</span><span>14 days</span></div>
      </div>
    </div>
    <div class="toolbar"><h2>Catalogue</h2><span class="count">${list.length} of ${state.listings.length} shown</span></div>
    <div class="chips" role="group" aria-label="Filter by category">
      ${["All", "Tools", "Instruments", "Furniture", "Lighting"].map((c) => `<button class="chip" data-cat="${c}" aria-pressed="${catFilter === c}">${c}</button>`).join("")}
    </div>
    <div class="grid">${list.length ? list.map(card).join("") : `<div class="empty"><b>Nothing in this tray</b>Try another category or clear the search.</div>`}</div>`;
}

function renderSellers() {
  const list = SELLERS.filter((s) => !search || (s.name + " " + s.craft + " " + s.city).toLowerCase().includes(search.toLowerCase()));
  return `<section class="mast"><div><div class="kicker">Directory</div><h1>Sellers we <em>vouch for</em></h1>
      <p class="lede">Dealers, repairers and makers with a record of accurate listings and fair returns. Ratings are buyer-verified.</p></div>
      <button id="primaryAction" class="btn solid">List an item</button></section>
    <p class="factstrip"><span><b>38</b> sellers</span><span><b>6</b> featured this drop</span><span>avg rating <b>4.7</b></span></p>
    <div class="toolbar"><h2>Verified roster</h2><span class="count">${list.length} shown</span></div>
    <table class="ledger"><thead><tr><th>Rank</th><th>Seller</th><th>Craft</th><th class="num">Rating</th><th class="num">Sales</th></tr></thead>
      <tbody>${list.map((s, i) => `<tr data-item><td class="rank">${pad(i + 1)}</td><td><span class="nm">${esc(s.name)}</span>${s.verified ? `<span class="verified">Verified</span>` : ""}<span class="sub">${esc(s.city)}</span></td><td>${esc(s.craft)}</td><td class="num">${s.rating.toFixed(1)}</td><td class="num">${s.sales}</td></tr>`).join("")}</tbody></table>`;
}

function renderSell() {
  const tray = state.tray;
  return `<section class="mast"><div><div class="kicker">Seller desk</div><h1>Put an object <em>into the market</em></h1>
      <p class="lede">Photograph, describe, price. A curator checks condition claims before the listing goes live — usually within a day.</p></div>
      <button id="primaryAction" class="btn solid">List an item</button></section>
    <p class="factstrip"><span>fees <b>6%</b> after sale</span><span>payout <b>2 days</b></span><span>photos <b>3–8</b></span><span>you are <b>verified</b></span></p>
    <div class="two">
      <section aria-label="How listing works"><ol class="steps">
        <li><div><h3>Photograph honestly</h3><p>Daylight, whole object, then any wear up close. Phone photos are fine.</p></div></li>
        <li><div><h3>Describe the condition</h3><p>Name what works, name what doesn't. Original parts raise the price.</p></div></li>
        <li><div><h3>Set the price</h3><p>Look at sold listings, not asking prices. The fee is 6% after sale.</p></div></li>
        <li><div><h3>Curator review</h3><p>We verify the listing against the photos. Rejected claims come back with notes.</p></div></li>
      </ol></section>
      <aside class="aside"><h2>Your tray · ${tray.length}</h2>
        <div class="tray">${tray.map((t) => `<div class="tray-item" data-item><div><span class="nm">${esc(t.name)}</span><span class="meta">${esc(t.cat)} · ${t.status}</span></div><span class="price">$${t.price}</span></div>`).join("") || `<p>No listings yet.</p>`}</div>
        <p style="margin-top:14px">Payouts land two days after delivery. Questions? Curator desk, 09:00–17:00.</p>
      </aside>
    </div>`;
}

function render() {
  closeDrawer();
  const main = $("#appMain");
  if (route === "#/sellers") main.innerHTML = renderSellers();
  else if (route === "#/sell") main.innerHTML = renderSell();
  else main.innerHTML = renderBrowse();

  $$(".nav a, .drawer a").forEach((a) => {
    const on = a.getAttribute("href") === route;
    a.classList.toggle("active", on);
    if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  });
  $$("[data-cat]").forEach((b) => b.addEventListener("click", () => { catFilter = b.dataset.cat; render(); }));
  const p = $("#primaryAction");
  if (p) p.addEventListener("click", openDialog);
}

let returnFocus = null;
function openDialog() {
  returnFocus = document.activeElement;
  $("#appDialog").hidden = false;
  $("#itemTitle").value = "";
  $("#itemPrice").value = "";
  $("#itemTitle").focus();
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
  const name = $("#itemTitle").value.trim();
  if (name.length < 3) { $("#itemTitle").focus(); return; }
  const cat = $("#itemCat").value;
  const raw = $("#itemPrice").value.replace(/[^0-9]/g, "");
  const price = raw ? Number(raw) : 80;
  const plate = Math.max(...state.listings.map((l) => l.plate)) + 1;
  state.listings.unshift({ plate, name, maker: "You", cat, price, city: "Your city", cond: "As described", desc: "Queued for curator review this drop." });
  state.tray.unshift({ name, cat, price, status: "review" });
  save(); closeDialog();
  catFilter = "All"; search = ""; $("#globalSearch").value = "";
  route = "#/browse"; if (location.hash !== route) location.hash = route;
  render();
  toast(`listing queued — ${name}`);
});
document.addEventListener("keydown", (e) => {
  if ($("#appDialog").hidden) return;
  if (e.key === "Escape") { e.preventDefault(); closeDialog(); }
  else trapFocus(e);
});
window.addEventListener("hashchange", () => { route = location.hash || "#/browse"; render(); });

route = location.hash || "#/browse";
render();
