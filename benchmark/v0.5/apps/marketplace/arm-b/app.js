"use strict";
const KEY = "kiln.v05.armB";
const $ = (s, r = document) => r.querySelector(s);

const SEED = [
  { id: "p1", name: "Ridgeline Carafe", maker: "Mira Okafor", material: "Stoneware", price: 128, edition: "Edition of 24 · 15 remaining", c1: "#ddb39c", c2: "#8c3d22" },
  { id: "p2", name: "Basalt Serving Bowl", maker: "Tomas Lind", material: "Stoneware", price: 96, edition: "Edition of 18 · 6 remaining", c1: "#b9bcc0", c2: "#33383f" },
  { id: "p3", name: "Salt Cellar No. 2", maker: "Juno Park", material: "Porcelain", price: 54, edition: "Edition of 40 · 19 remaining", c1: "#ece7dd", c2: "#b4a894" },
  { id: "p4", name: "Oak Handplane", maker: "Ash & Rei", material: "Oak", price: 210, edition: "Edition of 8 · 5 remaining", c1: "#cfb490", c2: "#7a4f2a" },
  { id: "p5", name: "Cobalt Tumbler Set", maker: "Mira Okafor", material: "Glass", price: 86, edition: "Edition of 30 · 13 remaining", c1: "#9db6d6", c2: "#1e3660" },
  { id: "p6", name: "Field Vase", maker: "Noor Haddad", material: "Stoneware", price: 142, edition: "Edition of 12 · sold out", c1: "#b3bf9c", c2: "#4d5c31" }
];

function load() { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch { return null; } }
let state = load() || { products: SEED.slice(), cart: 0 };
function save() { localStorage.setItem(KEY, JSON.stringify(state)); }
let route = location.hash || "#/discover";
let search = "";
let material = "All";

const money = n => "$" + n;

function art(p) {
  return `<div class="art" style="background:${p.c1};--c2:${p.c2}"><span></span></div>`;
}

function productCard(p) {
  return `<a class="card" data-item href="#/product/${p.id}">${art(p)}
    <div class="name"><span>${p.name}</span><span class="price">${money(p.price)}</span></div>
    <p class="meta">${p.maker} · ${p.material}</p>
    <p class="meta">${p.edition}</p></a>`;
}

function filtered() {
  const q = search.trim().toLowerCase();
  return state.products.filter(p =>
    (material === "All" || p.material === material) &&
    (!q || (p.name + " " + p.maker + " " + p.material).toLowerCase().includes(q)));
}

function renderDiscover() {
  const list = filtered();
  return `
    <h1>Objects with a maker.</h1>
    <p class="sub">Small-batch ceramics, glass, and wood from independent studios. Each piece is made in an edition and signed.</p>
    <div class="row">
      <div class="chips">${["All", "Stoneware", "Porcelain", "Glass", "Oak"].map(m => `<button class="chip ${material === m ? "on" : ""}" data-mat="${m}">${m}</button>`).join("")}</div>
      <button id="primaryAction" class="btn primary">Add listing</button>
    </div>
    <h2 class="meta" style="margin-bottom:10px">${list.length} objects</h2>
    <div class="grid">${list.length ? list.map(productCard).join("") : `<p class="empty">Nothing matches “${search}”.</p>`}</div>`;
}

function renderProduct(id) {
  const p = state.products.find(x => x.id === id) || state.products[0];
  if (!p) return `<h1>Not found</h1><p class="sub">That listing no longer exists.</p><a href="#/discover" class="btn">Back to discover</a>`;
  return `<p class="meta" style="margin-bottom:14px"><a href="#/discover">← Discover</a></p>
    <div class="detail">
      <div>${art(p)}</div>
      <section class="panel">
        <h2>${p.name}</h2>
        <p class="meta">${p.maker}</p>
        <p><span class="tag">${p.material}</span><span class="tag">${p.edition}</span></p>
        <p style="font-size:26px;font-family:Georgia,serif">${money(p.price)}</p>
        <p class="meta">Ships in 3–5 days, insured. A signed certificate accompanies every piece.</p>
        <button class="btn primary wide" id="addCart">Add to cart</button>
      </section>
    </div>`;
}

function renderStudio() {
  return `<h1>Studio</h1><p class="sub">Listings you have published this session.</p>
    <div class="row"><span class="meta">${state.products.length} listings</span><button id="primaryAction" class="btn primary">Add listing</button></div>
    <section class="panel"><table><thead><tr><th>Object</th><th>Maker</th><th>Material</th><th>Price</th></tr></thead><tbody>
      ${state.products.map(p => `<tr data-item><td>${p.name}<br><span class="meta">${p.edition}</span></td><td>${p.maker}</td><td>${p.material}</td><td>${money(p.price)}</td></tr>`).join("")}
    </tbody></table></section>`;
}

function render() {
  closeNav();
  const main = $("#appMain");
  const m = route.match(/^#\/product(?:\/(.+))?$/);
  if (m) main.innerHTML = renderProduct(m[1]);
  else if (route === "#/studio") main.innerHTML = renderStudio();
  else main.innerHTML = renderDiscover();

  $("#globalSearch").value = search;
  $("#cartCount").textContent = state.cart;
  main.querySelectorAll("[data-mat]").forEach(b => b.addEventListener("click", () => { material = b.dataset.mat; render(); }));
  const add = $("#addCart");
  if (add) add.addEventListener("click", () => { state.cart++; save(); $("#cartCount").textContent = state.cart; toast("Added to cart"); });
  const p = $("#primaryAction");
  if (p) p.addEventListener("click", openDialog);
}

function openNav() { $(".nav").classList.add("open"); $("#navToggle").setAttribute("aria-expanded", "true"); }
function closeNav() { $(".nav").classList.remove("open"); $("#navToggle").setAttribute("aria-expanded", "false"); }
$("#navToggle").addEventListener("click", () => $(".nav").classList.contains("open") ? closeNav() : openNav());

function toast(m) { const e = $("#appStatus"); e.textContent = m; e.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove("show"), 1800); }

$("#globalSearch").addEventListener("input", e => {
  search = e.target.value;
  if (!route.startsWith("#/discover")) location.hash = "#/discover"; else render();
});

let restoreFocus = null;
function openDialog() {
  restoreFocus = document.activeElement;
  $("#appDialog").hidden = false;
  $("#listingTitle").value = "";
  $("#listingPrice").value = "";
  $("#listingTitle").focus();
}
function closeDialog() { $("#appDialog").hidden = true; if (restoreFocus) restoreFocus.focus(); }
$("#cancelDialog").addEventListener("click", closeDialog);
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("#appDialog").hidden) closeDialog(); });

$("#appForm").addEventListener("submit", e => {
  e.preventDefault();
  const name = $("#listingTitle").value.trim();
  if (name.length < 3) return;
  const price = Number($("#listingPrice").value) || 120;
  const palettes = [["#ddc7ae", "#8a5a33"], ["#c9d3c0", "#4c5d3f"], ["#d8c3c8", "#7b4450"]];
  const [c1, c2] = palettes[state.products.length % palettes.length];
  state.products.unshift({ id: "p" + Date.now(), name, maker: "You", material: "Stoneware", price, edition: "Edition of 1 · 1 remaining", c1, c2 });
  save();
  closeDialog();
  render();
  toast("Published “" + name + "”");
});

window.addEventListener("hashchange", () => { route = location.hash || "#/discover"; render(); });
if (!location.hash) location.hash = "#/discover";
render();
