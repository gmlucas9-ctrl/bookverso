// BOOKVERSO — app de leitura pessoal (versão standalone)
// Dados iniciais em data/books.json; alterações ficam no localStorage do aparelho.
const MONTHS = ["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];
const STATUS = { "lido":"Lido", "lendo":"Lendo", "quero-ler":"Quero ler", "pausado":"Pausado" };
let books = [];
let view = "inicio", query = "", filter = "todos";

async function load() {
  const saved = localStorage.getItem("bookverso-books");
  if (saved) { books = JSON.parse(saved); }
  else {
    books = await (await fetch("data/books.json")).json();
    save();
  }
  render();
}
function save() { localStorage.setItem("bookverso-books", JSON.stringify(books)); }
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

function card(b) {
  const pct = b.progressPercent ?? (b.totalPages && b.currentPage ? Math.round(b.currentPage / b.totalPages * 100) : null);
  return `<article class="card" data-book-id="${b.id}"><h3>${esc(b.title)}</h3>
    <div class="muted">${esc(b.author || "Autor não registrado")} · ${STATUS[b.status] || b.status}
    ${b.startedAt ? " · início em " + b.startedAt.split("-").reverse().join("/") : ""}${b.finishedAt ? " · terminado em " + b.finishedAt.split("-").reverse().join("/") : ""}
    ${b.plannedYear ? " · plano " + (b.plannedMonth ? MONTHS[b.plannedMonth-1] + "/" : "") + b.plannedYear : ""}</div>
    ${pct != null && b.status === "lendo" ? `<div class="bar"><i style="width:${pct}%"></i></div><div class="muted">${pct}%${b.totalPages ? ` · página ${b.currentPage || 0} de ${b.totalPages}` : ""}</div>` : ""}
  </article>`;
}

function render() {
  document.querySelectorAll("#tabs button").forEach(btn =>
    btn.classList.toggle("active", btn.dataset.view === view));
  const app = document.getElementById("app");
  const lidos = books.filter(b => b.status === "lido");
  const lendo = books.filter(b => b.status === "lendo");
  const fila = books.filter(b => b.status === "quero-ler");

  if (view === "inicio") {
    app.innerHTML = `<div class="stats">
      <div class="stat"><b>${lidos.length}</b>lidos</div>
      <div class="stat"><b>${lendo.length}</b>lendo agora</div>
      <div class="stat"><b>${fila.length}</b>na fila</div></div>
      <h2>Lendo agora</h2>${lendo.map(card).join("")}`;
  }
  if (view === "estante") {
    const list = books.filter(b =>
      (filter === "todos" || b.status === filter) &&
      (b.title + " " + (b.author || "")).toLowerCase().includes(query.toLowerCase()));
    app.innerHTML = `<input id="q" placeholder="Buscar título ou autor" value="${esc(query)}">
      <select id="f">${["todos","lido","lendo","quero-ler"].map(s =>
        `<option value="${s}" ${filter===s?"selected":""}>${s==="todos"?"Todos":STATUS[s]}</option>`).join("")}</select>
      <p class="muted">${list.length} livros</p>${list.map(card).join("")}`;
    document.getElementById("q").oninput = e => { query = e.target.value; render(); document.getElementById("q").focus(); };
    document.getElementById("f").onchange = e => { filter = e.target.value; render(); };
  }
  if (view === "plano") {
    app.innerHTML = "<h2>Plano de leitura 2027</h2>" + MONTHS.map((m, i) => {
      const list = books.filter(b => b.plannedYear === 2027 && b.plannedMonth === i + 1)
        .sort((a, b) => (a.plannedOrder || 0) - (b.plannedOrder || 0));
      return list.length ? `<h2>${m}</h2>${list.map(card).join("")}` : "";
    }).join("");
  }
  if (view === "estantes") {
    let html = "<h2>Estantes por ano</h2><p class=\"muted\">Suas leituras organizadas em estantes separadas, de 2010 a 2027. Toque num ano para abrir a estante.</p>";
    for (let y = 2027; y >= 2010; y--) {
      const list = y === 2027
        ? books.filter(b => b.plannedYear === 2027)
            .sort((a, b) => (a.plannedMonth || 0) - (b.plannedMonth || 0) || (a.plannedOrder || 0) - (b.plannedOrder || 0))
        : lidos.filter(b => b.finishedYear === y);
      html += `<details ${y === 2027 ? "open" : ""}><summary>Estante ${y} · ${list.length} livros</summary>`;
      html += list.length ? list.map(card).join("")
        : `<p class="muted">Nenhum livro nesta estante ainda.</p>`;
      html += "</details>";
    }
    app.innerHTML = html;
  }
  if (view === "historico") {
    let html = "<h2>Histórico 2010–2026</h2>";
    for (let y = 2026; y >= 2010; y--) {
      const year = lidos.filter(b => b.finishedYear === y);
      html += `<details ${y === 2026 ? "open" : ""}><summary>${y} · ${year.length} livros</summary>`;
      if (!year.length) html += `<p class="muted">Nenhum livro registrado neste ano.</p>`;
      for (let m = 1; m <= 12; m++) {
        const list = year.filter(b => b.finishedAt && +b.finishedAt.slice(5, 7) === m);
        if (list.length) html += `<h3>${MONTHS[m-1]} · ${list.length}</h3>${list.map(card).join("")}`;
      }
      const noMonth = year.filter(b => !b.finishedAt);
      if (noMonth.length) html += `<h3>Mês não registrado · ${noMonth.length}</h3>${noMonth.map(card).join("")}`;
      html += "</details>";
    }
    app.innerHTML = html;
  }
}
// Telas de comunidade e conta são desenhadas por auth-community.js
// (login com Google + Firestore). Aqui só avisamos a troca de tela.
function setView(v) {
  view = v;
  document.querySelectorAll("#tabs button").forEach(btn =>
    btn.classList.toggle("active", btn.dataset.view === view));
  if (view === "comunidade" || view === "conta") {
    document.getElementById("app").innerHTML = "<p class=\"muted\">Carregando…</p>";
    document.dispatchEvent(new CustomEvent("bv:view", { detail: view }));
  } else {
    document.dispatchEvent(new CustomEvent("bv:view", { detail: view }));
    render();
  }
  window.scrollTo(0, 0);
}
window.__bvSetView = setView;
document.getElementById("tabs").onclick = e => {
  if (e.target.dataset.view) setView(e.target.dataset.view);
};

// --- Menu lateral (gaveta) ---
const drawer = document.getElementById("drawer");
const overlay = document.getElementById("drawer-overlay");
const menuBtn = document.getElementById("menu-btn");
function openDrawer(open) {
  drawer.classList.toggle("open", open);
  drawer.setAttribute("aria-hidden", String(!open));
  menuBtn.setAttribute("aria-expanded", String(open));
  overlay.hidden = !open;
}
menuBtn.onclick = () => openDrawer(true);
document.getElementById("drawer-close").onclick = () => openDrawer(false);
overlay.onclick = () => openDrawer(false);
drawer.querySelector(".drawer-nav").onclick = e => {
  if (e.target.dataset.view) { openDrawer(false); setView(e.target.dataset.view); }
};
load();

// --- Edição de leitura (toque num livro para atualizar) ---
let editingId = null;
document.getElementById("app").addEventListener("click", e => {
  const cardEl = e.target.closest("[data-book-id]");
  if (!cardEl || e.target.closest("#editor")) return;
  editingId = +cardEl.dataset.bookId;
  renderEditor();
});
function renderEditor() {
  const b = books.find(x => x.id === editingId);
  if (!b) return;
  document.getElementById("editor")?.remove();
  const el = document.createElement("section");
  el.id = "editor"; el.className = "card";
  el.innerHTML = `<h3>Atualizar leitura</h3><p><b>${esc(b.title)}</b></p>
    <label>Status</label><select id="ed-status">${Object.entries(STATUS).map(([v,l]) =>
      `<option value="${v}" ${b.status===v?"selected":""}>${l}</option>`).join("")}</select>
    <label>Página atual</label><input id="ed-page" type="number" min="0" value="${b.currentPage || 0}">
    <label>Total de páginas</label><input id="ed-total" type="number" min="0" value="${b.totalPages || ""}">
    <label>Data de início de leitura</label><input id="ed-started" type="date" value="${b.startedAt || ""}">
    <label>Data de fim de leitura</label><input id="ed-finished" type="date" value="${b.finishedAt || ""}">
    <label>Nota (1 a 5)</label><input id="ed-rating" type="number" min="1" max="5" value="${b.rating || ""}">
    <label>Anotações</label><input id="ed-notes" value="${esc(b.notes || "")}">
    <button id="ed-save" style="width:100%;padding:14px;border:0;border-radius:12px;background:#d9a441;color:#171208;font-weight:700;font-size:16px">Salvar</button>
    <button id="ed-close" style="width:100%;padding:12px;margin-top:8px;border:1px solid #4a3a1e;border-radius:12px;background:none;color:#f3ead8">Fechar</button>`;
  document.getElementById("app").prepend(el);
  el.scrollIntoView({ behavior: "smooth" });
  document.getElementById("ed-close").onclick = () => el.remove();
  document.getElementById("ed-save").onclick = () => {
    b.status = document.getElementById("ed-status").value;
    b.currentPage = +document.getElementById("ed-page").value || 0;
    b.totalPages = +document.getElementById("ed-total").value || null;
    b.rating = +document.getElementById("ed-rating").value || null;
    b.notes = document.getElementById("ed-notes").value;
    b.progressPercent = b.totalPages ? Math.min(100, Math.round(b.currentPage / b.totalPages * 100)) : b.progressPercent;
    b.startedAt = document.getElementById("ed-started").value || null;
    const finished = document.getElementById("ed-finished").value;
    if (finished) {
      b.finishedAt = finished;
      b.finishedYear = +finished.slice(0, 4);
    } else if (b.status !== "lido") {
      b.finishedAt = null;
      b.finishedYear = null;
    }
    if (b.status === "lido") {
      if (!b.finishedAt) {
        const now = new Date();
        b.finishedAt = now.toISOString().slice(0, 10);
        b.finishedYear = now.getFullYear();
      }
      b.progressPercent = 100;
    }
    save(); render();
  };
}
