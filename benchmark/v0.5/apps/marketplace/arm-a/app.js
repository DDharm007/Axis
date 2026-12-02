(function () {
  "use strict";
  const KEY = "kiln.v05.armA";
  const SEED = [
    { id: "p1", name: "Ridgeline Carafe", maker: "Mira Okafor", price: 128, material: "Stoneware", edition: 24, sold: 9, status: "live", c: ["#c97b5a", "#efd9c2", "#8f4a30"] },
    { id: "p2", name: "Basalt Serving Bowl", maker: "Tomas Lind", price: 96, material: "Stoneware", edition: 18, sold: 12, status: "live", c: ["#6b6f73", "#d9d5cc", "#3e4246"] },
    { id: "p3", name: "Salt Cellar No. 2", maker: "Juno Park", price: 54, material: "Porcelain", edition: 40, sold: 21, status: "live", c: ["#e8e1d4", "#fbf7ef", "#b9ae9b"] },
    { id: "p4", name: "Oak Handplane", maker: "Ash & Rei", price: 210, material: "Oak", edition: 8, sold: 3, status: "live", c: ["#a97e52", "#e6d3b7", "#6f4f2e"] },
    { id: "p5", name: "Cobalt Tumbler Set", maker: "Mira Okafor", price: 86, material: "Glass", edition: 30, sold: 17, status: "live", c: ["#2e4e7a", "#cfe0f0", "#1c3354"] },
    { id: "p6", name: "Field Vase", maker: "Noor Haddad", price: 142, material: "Stoneware", edition: 12, sold: 12, status: "sold-out", c: ["#7d8a5c", "#e6e3cf", "#57633c"] }
  ];
  const state = load();
  let route = "discover", term = "", material = "All", sort = "featured", lastFocus = null;
  const el = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  function load() {
    try { const s = JSON.parse(localStorage.getItem(KEY) || "null"); return { products: s && s.products ? s.products : SEED.slice(), cart: s && s.cart ? s.cart : 0 }; }
    catch { return { products: SEED.slice(), cart: 0 }; }
  }
  function save() { localStorage.setItem(KEY, JSON.stringify({ products: state.products, cart: state.cart })); }
  const money = (n) => "$" + n.toLocaleString("en-US");
  const match = (p) => (!term || (p.name + " " + p.maker + " " + p.material).toLowerCase().includes(term.toLowerCase())) && (material === "All" || p.material === material);

  function art(p, large) {
    return `<div class="art" style="background:linear-gradient(145deg,${p.c[0]},${p.c[1]})${large ? ";aspect-ratio:1/1.1" : ""}"><span class="art-shape" style="background:${p.c[2]}"></span>${p.status === "new" ? '<span class="newbadge">NEW</span>' : ""}</div>`;
  }

  function renderDiscover() {
    let list = state.products.filter(match);
    if (sort === "low") list = list.slice().sort((a, b) => a.price - b.price);
    if (sort === "high") list = list.slice().sort((a, b) => b.price - a.price);
    el("appMain").innerHTML = `
      <h1>Objects with a maker.</h1>
      <p class="lede">Small-batch ceramics, glass, and wood from independent studios. Each piece is made in an edition and signed.</p>
      <div class="filters">
        ${["All", "Stoneware", "Porcelain", "Glass", "Oak"].map((m) => `<button class="chip ${material === m ? "on" : ""}" data-mat="${m}">${m}</button>`).join("")}
        <select class="sort" id="sortSel" aria-label="Sort products"><option value="featured">Featured</option><option value="low"${sort === "low" ? " selected" : ""}>Price: low to high</option><option value="high"${sort === "high" ? " selected" : ""}>Price: high to low</option></select>
        <button class="btn primary" id="primaryAction" style="margin-left:auto">Add listing</button>
      </div>
      <p class="item tagline" style="margin:0 0 12px">${list.length} objects</p>
      <div class="grid">
        ${list.map((p) => `<a class="item" data-item data-name="${esc(p.name)}" href="#/product/${p.id}">${art(p)}
          <div class="meta"><div><h3>${esc(p.name)}</h3><div class="maker">${esc(p.maker)} · ${esc(p.material)}</div></div><div class="price">${money(p.price)}</div></div>
          <div class="tagline">Edition of ${p.edition} · ${p.sold >= p.edition ? "Sold out" : (p.edition - p.sold) + " remaining"}</div></a>`).join("") || '<p class="empty">No objects match this search.</p>'}
      </div>`;
    el("primaryAction").addEventListener("click", openDialog);
    el("appMain").querySelectorAll("[data-mat]").forEach((b) => b.addEventListener("click", () => { material = b.dataset.mat; render(); }));
    el("sortSel").addEventListener("change", (e) => { sort = e.target.value; render(); });
  }

  function renderProduct() {
    const id = (location.hash.split("/")[2] || state.products[0].id);
    const p = state.products.find((x) => x.id === id) || state.products[0];
    el("appMain").innerHTML = `
      <div class="product">
        <div>${art(p, true)}</div>
        <div>
          <p class="tagline">${esc(p.material)} · Edition of ${p.edition}</p>
          <h1>${esc(p.name)}</h1>
          <div class="maker" style="color:var(--muted)">Made by ${esc(p.maker)}</div>
          <div class="price-lg">${money(p.price)}</div>
          <p>Thrown and finished by hand in small runs. Each piece carries the variation of the kiln — slight shifts in glaze, weight, and silhouette are part of the object, not a defect.</p>
          <div class="specs">
            <div><span>Edition</span><span>${p.sold} of ${p.edition} claimed</span></div>
            <div><span>Material</span><span>${esc(p.material)}</span></div>
            <div><span>Ships</span><span>3–5 business days</span></div>
            <div><span>Returns</span><span>14 days, buyer pays return</span></div>
          </div>
          <div class="qty"><label for="qty">Quantity</label><input id="qty" type="number" min="1" max="5" value="1"><button class="btn primary" id="addCart">Add to cart</button></div>
          ${p.sold >= p.edition ? '<p class="note">This edition is fully claimed. Join the waitlist for a second run.</p>' : '<p class="note">' + (p.edition - p.sold) + ' pieces remain in this edition.</p>'}
          <p><a class="btn" href="#/discover">← Back to discover</a></p>
        </div>
      </div>`;
    el("addCart").addEventListener("click", () => {
      if (p.sold >= p.edition) { notify("Edition sold out"); return; }
      const q = Math.max(1, Math.min(5, parseInt(el("qty").value || "1", 10)));
      state.cart += q; save(); updateCart(); notify(`${q} × ${p.name} added to cart`);
    });
  }

  function renderStudio() {
    const list = state.products.filter((p) => !term || (p.name + " " + p.maker).toLowerCase().includes(term.toLowerCase()));
    el("appMain").innerHTML = `
      <div class="toolbar"><h2>Studio</h2><button class="btn primary" id="primaryAction">Add listing</button></div>
      <p class="lede">Your listings and edition availability.</p>
      <section class="card" style="background:var(--paper);border:1px solid var(--line);padding:16px">
        <div class="table-wrap"><table><thead><tr><th>Object</th><th>Material</th><th>Status</th><th class="num">Price</th><th class="num">Sold</th><th>Actions</th></tr></thead>
        <tbody>${list.map((p) => `<tr data-item data-name="${esc(p.name)}"><td><strong>${esc(p.name)}</strong><div style="font-size:12px;color:var(--muted)">${esc(p.maker)}</div></td>
          <td>${esc(p.material)}</td><td>${p.status === "new" ? "Draft" : p.status === "sold-out" ? "Sold out" : "Live"}</td><td class="num">${money(p.price)}</td><td class="num">${p.sold}/${p.edition}</td>
          <td><a class="btn small" href="#/product/${p.id}">View</a> <button class="btn small" data-remove="${p.id}">Remove</button></td></tr>`).join("") || '<tr><td colspan="6" class="empty">No listings match.</td></tr>'}</tbody></table></div>
      </section>`;
    el("primaryAction").addEventListener("click", openDialog);
    el("appMain").querySelectorAll("[data-remove]").forEach((b) => b.addEventListener("click", () => {
      state.products = state.products.filter((p) => p.id !== b.dataset.remove); save(); render(); notify("Listing removed");
    }));
  }

  function updateCart() { el("cartCount").textContent = "Cart · " + state.cart; }
  function render() {
    if (route === "product") renderProduct(); else if (route === "studio") renderStudio(); else renderDiscover();
    document.querySelectorAll("a[data-nav]").forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#/" + route));
    updateCart();
  }
  function notify(msg) { const s = el("appStatus"); s.textContent = msg; s.classList.add("show"); clearTimeout(notify.t); notify.t = setTimeout(() => s.classList.remove("show"), 2200); }

  function openDialog() {
    lastFocus = document.activeElement; el("appDialog").hidden = false; el("listingName").value = ""; el("listingName").focus();
  }
  function closeDialog() { el("appDialog").hidden = true; if (lastFocus) lastFocus.focus(); }

  el("appForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = el("listingName").value.trim();
    if (name.length < 3) { el("listingName").focus(); return; }
    const id = "p" + Date.now();
    state.products.unshift({ id, name, maker: "You · Studio", price: parseInt(el("listingPrice").value || "120", 10), material: el("listingMaterial").value, edition: 10, sold: 0, status: "new", c: ["#b98b5f", "#efe3cf", "#7a5636"] });
    save(); closeDialog(); render(); notify("Listing published");
  });
  el("cancelDialog").addEventListener("click", closeDialog);
  el("appDialog").addEventListener("click", (e) => { if (e.target.id === "appDialog") closeDialog(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !el("appDialog").hidden) { e.preventDefault(); closeDialog(); } });
  el("globalSearch").addEventListener("input", (e) => { term = e.target.value.trim(); render(); });
  el("navToggle").addEventListener("click", () => { const open = el("navDrawer").classList.toggle("open"); el("navToggle").setAttribute("aria-expanded", String(open)); });
  el("navDrawer").addEventListener("click", (e) => { if (e.target.matches("a")) { el("navDrawer").classList.remove("open"); el("navToggle").setAttribute("aria-expanded", "false"); } });
  function go() {
    const parts = (location.hash || "#/discover").replace(/^#\//, "").split("/");
    route = ["discover", "product", "studio"].includes(parts[0]) ? parts[0] : "discover";
    term = el("globalSearch").value.trim(); render();
  }
  window.addEventListener("hashchange", go);
  go();
})();
