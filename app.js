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
  return `<article class="card"><h3>${esc(b.title)}</h3>
    <div class="muted">${esc(b.author || "Autor não registrado")} · ${STATUS[b.status] || b.status}
    ${b.finishedAt ? " · terminado em " + b.finishedAt.split("-").reverse().join("/") : ""}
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
document.getElementById("tabs").onclick = e => {
  if (e.target.dataset.view) { view = e.target.dataset.view; render(); }
};
load();
