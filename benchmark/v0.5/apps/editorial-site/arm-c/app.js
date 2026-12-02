const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));
const KEY = "broadside.v05.armC";
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

function toast(msg) {
  const el = $("#appStatus");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toast.t);
  toast.t = setTimeout(() => el.classList.remove("show"), 2100);
}

const STORIES = [
  { kicker: "Reportage · the working port", title: "The last shift before the cranes go quiet", dek: "For forty years the night gang has read the weather by the sound of the gantries. A winter on the water with the people who will hand over the harbour.", byline: "M. Aldana", place: "Pier 9" },
  { kicker: "Dispatch · tide tables", title: "A harbour that keeps its own clock", dek: "The tide book at the pilot office is still ruled by hand. Its margins hold a century of arrivals.", byline: "J. Okonjo", place: "Pilot office" },
  { kicker: "Portrait · the chandlery", title: "Everything a boat needs, nothing it doesn't", dek: "Third-generation counter staff on why the brass hooks outlast the boats that bought them.", byline: "R. Teague", place: "Quay lane" },
  { kicker: "Notes · weather", title: "Fog protocol, in the words of the watch", dek: "Six sentences that govern the harbour when the visibility drops below a cable.", byline: "The watch", place: "Signal tower" },
  { kicker: "Archive · 1962", title: "The strike that redrew the waterfront", dek: "Photographs from the picket lines, and the ledger that counted the boats at anchor.", byline: "Archive desk", place: "Reading room" }
];
const ESSAY_TOC = [
  "The sound of the gantry", "A clock ruled by hand", "The brass hook economy", "Fog protocol", "What the archive kept", "Handover at dawn"
];
const LETTERS = [
  { subj: "On the cranes at dawn", author: "A. Fenwick", place: "Portland", date: "04 Dec", body: "The night gang piece reads true. My father called the gantry horn the town's second bell — one for school, one for weather.", reply: "The horn is still sounded manually at 05:40. We checked twice." },
  { subj: "The tide book belongs in a museum", author: "K. Sorensen", place: "Oslo", date: "03 Dec", body: "Please photograph every page before it is digitised. The margins are the archive, not the entries.", reply: null },
  { subj: "A correction on the 1962 ledger", author: "T. Marsh", place: "Leeds", date: "02 Dec", body: "The count of boats at anchor was 214, not 241 — the columns were misread in the print edition.", reply: "Corrected online; the print errata runs Friday." },
  { subj: "Fog, from the signal tower", author: "Watch keeper", place: "Signal tower", date: "30 Nov", body: "You printed six sentences. The seventh is the one that matters: wait for the second horn.", reply: null }
];

let state = { letters: null };
let search = "";
let route = "#/front";

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "null");
    if (raw && Array.isArray(raw.letters)) { state = raw; return; }
  } catch (e) {}
  state = { letters: LETTERS.map((l) => ({ ...l })) };
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
load();

const hit = (t) => !search || t.toLowerCase().includes(search.toLowerCase());
const stories = () => STORIES.filter((s) => hit(s.title + " " + s.kicker + " " + s.dek + " " + s.byline));
const letters = () => state.letters.filter((l) => hit(l.subj + " " + l.author + " " + l.place + " " + l.body));
const dateline = `<div class="dateline"><span><b>Friday, 5 December 2025</b> · issue 214 · two sections</span><span>high tide 16:40 · 4.2 m</span></div><div class="double-rule"></div>`;
const writeBtn = `<button id="primaryAction" class="btn">Write a letter</button>`;

function renderFront() {
  const lead = STORIES[0];
  const rest = stories().filter((s) => s !== lead);
  return `${dateline}
    <div class="head-row"><div><span class="kicker">${lead.kicker}</span><h1>${esc(lead.title)}</h1><p class="standfirst">${esc(lead.dek)}</p></div>${writeBtn}</div>
    <div class="lead-grid">
      <div class="lead-body">
        <p>The gantry horn sounds twice before the first container moves. Nobody at the pilot office can say when the habit started; the log only records that it has always been done. On the night shift the crew reads the weather by ear — the pitch of the horn against the fog, the interval between the second and third.</p>
        <p>“You can hear a northerly coming an hour before the forecast,” the night foreman says, standing under the leg of crane four. “It changes the way the wire sings.” He has worked this quay for thirty-one years and is the last of the gang who learned the harbour before the screens arrived.</p>
        <p>What the screens cannot show is the handover. At 05:40 the horn sounds for the day gang, and the night crew walks the length of the pier in silence, checking the lashings they already checked, because that is the ritual and the ritual is the point.</p>
        <p class="byline">By <b>${esc(lead.byline)}</b> · ${esc(lead.place)} · 14 min read</p>
      </div>
      <aside aria-label="Most read and tides">
        <h2 class="rail-h">Most read this week</h2>
        <ol class="ranked">${STORIES.slice(1, 4).map((s) => `<li data-item><div><h3>${esc(s.title)}</h3><span>${esc(s.byline)} · ${esc(s.place)}</span></div></li>`).join("")}</ol>
        <h2 class="rail-h">Tide table</h2>
        <table class="tides"><tbody>
          <tr><td>High water</td><td>04:12 · 16:40</td></tr>
          <tr><td>Low water</td><td>10:26 · 22:58</td></tr>
          <tr><td>Wind</td><td>NW 4 · gusting 6</td></tr>
          <tr><td>Visibility</td><td>good, fog after 03:00</td></tr>
        </tbody></table>
        <p class="byline" style="margin-top:18px">Letters desk opens Friday. Corrections run on page two.</p>
      </aside>
    </div>
    <section class="river" aria-label="More stories">
      ${rest.length ? rest.map((s) => `<article class="story" data-item><span class="kicker">${esc(s.kicker)}</span><h2>${esc(s.title)}</h2><p>${esc(s.dek)}</p><span class="byline">${esc(s.byline)} · ${esc(s.place)}</span></article>`).join("") : `<div class="empty"><b>No stories match</b>Clear the search to see the full page.</div>`}
    </section>`;
}

function renderEssay() {
  const toc = ESSAY_TOC.filter((t) => hit(t));
  return `${dateline}
    <div class="head-row"><div><span class="kicker">Long read · the harbour at night</span><h1 class="small">A clock ruled by hand</h1><p class="standfirst">The tide book, the horn, and the margin notes that keep a port honest.</p></div>${writeBtn}</div>
    <p class="byline" style="border-top:1px solid var(--hair);margin-bottom:24px">By <b>J. Okonjo</b> · illustrated from the archive · 22 min read</p>
    <div class="essay-grid">
      <article class="essay">
        <p>The pilot office keeps a tide book the size of a door. It is ruled by hand, in pencil, and corrected in ink when the pencil turns out to be wrong. Every arrival for a century has a margin note: the wind at the time, the draught, the name of the master.</p>
        <p>Digitisation was proposed in 2009 and again in 2016. Both times the keepers argued that the margins were the archive — that a tide table without its annotations is only arithmetic.</p>
        <div class="pull">“Wait for the second horn. The first one is only the promise of weather.”<span>The watch, fog protocol</span></div>
        <h2>The brass hook economy</h2>
        <p>The chandlery on quay lane still sells hooks cast in the same foundry as the ones in the 1962 photographs. They cost more than the imported copies and outlast them by a decade. The counter staff can tell you which boats bought which hooks, and which of those boats are still afloat.</p>
        <p>This is the economy of the waterfront: not what is cheapest, but what survives the crossing. The same logic governs the horn, the book, and the handover at dawn.</p>
      </article>
      <aside class="toc" aria-label="Essay contents">
        <h2 class="rail-h">Contents</h2>
        <ol>${toc.length ? toc.map((t, i) => `<li data-item class="${i === 0 ? "now" : ""}">${esc(t)}</li>`).join("") : `<li data-item>Nothing matches “${esc(search)}”</li>`}</ol>
      </aside>
    </div>`;
}

function renderLetters() {
  const list = letters();
  return `${dateline}
    <div class="head-row"><div><span class="kicker">The letters desk</span><h1 class="small">Letters to the editor</h1><p class="standfirst">On the cranes, the tide book, and one correction that matters.</p></div>${writeBtn}</div>
    <div class="letters-grid">
      <section aria-label="Published letters">
        ${list.length ? list.map((l) => `<article class="letter" data-item>
          <div class="lh"><h2>${esc(l.subj)}</h2><span class="who">${esc(l.date)}</span></div>
          <span class="who">${esc(l.author)} · ${esc(l.place)}</span>
          <p>${esc(l.body)}</p>
          ${l.reply ? `<div class="reply"><b>Editor</b>${esc(l.reply)}</div>` : ""}
        </article>`).join("") : `<div class="empty"><b>No letters match</b>Clear the search or write the first one.</div>`}
      </section>
      <aside class="ednote" aria-label="Editor's note">
        <h2 class="rail-h">From the desk</h2>
        <p>We print letters that correct us, and we print the corrections beside them. The count in the 1962 ledger was 214.</p>
        <p>Letters run edited for length and clarity. Include your place — the dateline is part of the record.</p>
        <p class="sig">— The editor, issue 214</p>
      </aside>
    </div>`;
}

function render() {
  closeDrawer();
  const main = $("#appMain");
  if (route === "#/essay") main.innerHTML = renderEssay();
  else if (route === "#/letters") main.innerHTML = renderLetters();
  else main.innerHTML = renderFront();

  $$(".nav a, .drawer a").forEach((a) => {
    const on = a.getAttribute("href") === route;
    a.classList.toggle("active", on);
    if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  });
  const p = $("#primaryAction");
  if (p) p.addEventListener("click", openDialog);
}

let returnFocus = null;
function openDialog() {
  returnFocus = document.activeElement;
  $("#appDialog").hidden = false;
  $("#letterTitle").value = "";
  $("#letterName").value = "";
  $("#letterPlace").value = "";
  $("#letterBody").value = "";
  $("#letterTitle").focus();
}
function closeDialog() {
  $("#appDialog").hidden = true;
  if (returnFocus && document.contains(returnFocus)) returnFocus.focus();
}
function trapFocus(e) {
  const f = $$("#appForm input, #appForm textarea, #appForm button");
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
  const subj = $("#letterTitle").value.trim();
  if (subj.length < 3) { $("#letterTitle").focus(); return; }
  const body = $("#letterBody").value.trim() || "The editor may print this in full.";
  state.letters.unshift({ subj, author: $("#letterName").value.trim() || "A reader", place: $("#letterPlace").value.trim() || "The waterfront", date: "Today", body, reply: null });
  save(); closeDialog();
  search = ""; $("#globalSearch").value = "";
  route = "#/letters"; if (location.hash !== route) location.hash = route;
  render();
  toast(`letter posted — ${subj}`);
});
document.addEventListener("keydown", (e) => {
  if ($("#appDialog").hidden) return;
  if (e.key === "Escape") { e.preventDefault(); closeDialog(); }
  else trapFocus(e);
});
window.addEventListener("hashchange", () => { route = location.hash || "#/front"; render(); });

route = location.hash || "#/front";
render();
