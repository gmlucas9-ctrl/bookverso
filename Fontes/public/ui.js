import { STATUS, MONTHS, displayDate, yearOf, percent, normalize } from "./model.js";
import { artwork, catalog, findSaved } from "./catalog.js";
export const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
export const icon = (name, size = 20) =>
  `<svg class="icon" width="${size}" height="${size}" aria-hidden="true" focusable="false"><use href="./assets/icons.svg#${name}"/></svg>`;
export const action = (key, label, symbol = "", cls = "soft", value = "") =>
  `<button type="button" class="btn ${cls}" data-do="${key}" data-id="${esc(value)}">${symbol ? icon(symbol, 18) : ""}${esc(label)}</button>`;
export const round = (key, label, symbol, value = "", cls = "") =>
  `<button type="button" class="round ${cls}" data-do="${key}" data-id="${esc(value)}" title="${esc(label)}" aria-label="${esc(label)}">${icon(symbol)}</button>`;
export const numberBooks = (n) => n + " " + (n === 1 ? "livro" : "livros");
export const options = (values, selected) =>
  Object.entries(values)
    .map(
      ([k, v]) =>
        `<option value="${esc(k)}" ${String(selected) === k ? "selected" : ""}>${esc(v)}</option>`,
    )
    .join("");
export const months = (selected) =>
  options({ "": "Sem mês definido" }, selected) +
  options(Object.fromEntries(MONTHS.map((m, i) => [i + 1, m])), selected);
export const input = (key, label, value = "", attrs = "") =>
  `<label>${label}<input name="${key}" value="${esc(value)}" ${attrs}></label>`;
export const rating = (value) =>
  `<label>Nota<select name="rating"><option value="">Sem nota</option>${options({ 1: "1 de 5", 2: "2 de 5", 3: "3 de 5", 4: "4 de 5", 5: "5 de 5" }, value)}</select></label>`;
export const stars = (n) =>
  n >= 1 && n <= 5
    ? `<span class="stars" aria-label="Nota ${+n} de 5">${icon("Star", 15)} ${+n}/5</span>`
    : "";
export const note = (text, symbol = "Info") =>
  `<p class="note">${icon(symbol, 17)}<span>${esc(text)}</span></p>`;
export const emptyBox = (title, desc, actions = "", symbol = "BookOpen") =>
  `<div class="glass blank">${icon(symbol, 34)}<h2>${esc(title)}</h2><p>${esc(desc)}</p><div class="row center">${actions}</div></div>`;
export const routes = {
  inicio: ["Início", "House"],
  estante: ["Estante", "LibraryBig"],
  planos: ["Planos", "CalendarDays"],
  historico: ["Histórico", "History"],
  comunidade: ["Comunidade", "UsersRound"],
};
export const nav = (view) =>
  Object.entries(routes)
    .map(
      ([id, [label, symbol]]) =>
        `<a href="#${id}" ${id === view ? 'aria-current="page"' : ""}>${icon(symbol, 18)}${label}</a>`,
    )
    .join("");
export const statusLabel = (book) => `<span class="status ${book.status}">${STATUS[book.status]}</span>`;
export const headings = (name, desc, right = "") =>
  `<div class="heading"><div><h1>${esc(name)}</h1><p>${esc(desc)}</p></div><div class="row">${right}</div></div>`;
export const section = (name, right = "") =>
  `<div class="section"><h2>${esc(name)}</h2><div class="row">${right}</div></div>`;
export function cover(book) {
  const art = artwork(book);
  const tint = Array.from(book.title).reduce((a, c) => a + c.charCodeAt(0), 0) % 7;
  return `<span class="cover ${art ? "art" : "cloth color" + tint}" aria-hidden="true">${
    art
      ? `<img src="./assets/covers/${art}.webp" alt="" decoding="async">`
      : `<b>${esc(book.title)}</b><img alt="" src="./assets/brand.svg"><small>${esc(book.author || "Bookverso")}</small>`
  }</span>`;
}
export function progress(book, compact = false) {
  const p = percent(book);
  return `<div class="progress">${p !== null ? `<progress value="${p}" max="100" aria-label="Progresso de leitura"></progress>` : ""}<small>${p !== null ? `<strong>${p}%</strong>` : ""}${!compact || p === null ? `<span>${book.totalPages ? `${book.currentPage} de ${book.totalPages} páginas` : `Página ${book.currentPage}`}</span>` : ""}</small></div>`;
}
export function slider(items, index, lib) {
  const b = items[index],
    personal = !!b.id;
  const saved = personal ? b : findSaved(lib.books, b);
  const label = personal ? "Atualizar progresso" : saved ? "Ver na estante" : "Quero ler";
  const more = personal ? "Editar livro" : "Ver detalhes";
  return `<div class="spot-content" aria-live="polite">
   <button class="hero-cover" type="button" data-do="${personal ? "edit" : "details"}" data-id="${b.id || b.art}" aria-label="${more}">${cover(b)}</button>
   <div class="spot-text">
    <h1 class="${b.title.length > 38 ? "long" : ""}">${esc(b.title)}</h1>
    <p class="by">${esc(b.author || "Autoria não informada")}</p>
    ${personal ? progress(b) : `<p class="synopsis">${esc(b.description)}</p>`}
    <div class="row">${action(personal ? "progress" : saved ? "edit" : "want", label, personal ? "PencilLine" : saved ? "BookMarked" : "Bookmark", "gold", saved?.id || b.art)}${action(personal ? "edit" : "details", more, personal ? "BookOpen" : "", "glaze", b.id || b.art)}</div>
   </div></div>${
     items.length > 1
       ? `<div class="switcher">${round("slide", "Anterior", "ChevronLeft", -1)}
   <div class="dots">${items.length <= 7 ? items.map((_, i) => `<button aria-label="Destaque ${i + 1}" type="button" data-do="go-slide" data-id="${i}" aria-pressed="${index === i}"></button>`).join("") : `${index + 1} / ${items.length}`}</div>${round("slide", "Próximo", "ChevronRight", 1)}</div>`
       : ""
   }`;
}
export function tile(b, books) {
  const saved = b.id ? b : findSaved(books, b);
  const reading = b.id && ["lendo", "pausado"].includes(b.status);
  return `<article class="tile">
  <button type="button" class="open-book" data-do="${b.id ? "edit" : "details"}" data-id="${b.id || b.art}">${cover(b)}<b>${esc(b.title)}</b><small>${esc(b.author || "Autoria não informada")}</small></button>
  ${
    b.id
      ? `<div class="meta">${statusLabel(b)}${reading ? progress(b, true) : stars(b.rating)}</div>`
      : round(
          saved ? "edit" : "want",
          saved ? "Na estante · " + b.title : "Quero ler · " + b.title,
          saved ? "BookmarkCheck" : "Bookmark",
          saved?.id || b.art,
          "pin" + (saved ? " saved" : ""),
        )
  }
 </article>`;
}
export function strip(title, items, books) {
  return `<section class="shelf">${section(title, round("scroll", "Livros anteriores", "ChevronLeft", -1) + round("scroll", "Próximos livros", "ChevronRight", 1))}<div class="strip" role="region" aria-label="${title}">${items.map((b) => tile(b, books)).join("")}</div></section>`;
}
export function listRow(b, extra = "", date = false) {
  return `<article class="listrow">
   <button type="button" class="list-main" data-do="edit" data-id="${esc(b.id)}">${cover(b)}<span class="row-info"><b>${esc(b.title)}</b><small>${esc(b.author || "Autoria não informada")}</small>${date ? `<small>${displayDate(b.finishedAt) || yearOf(b) || "Sem data"}</small>` : ""}</span>
   <span class="row-end">${statusLabel(b)}${b.status === "lendo" ? progress(b, true) : stars(b.rating)}</span></button>${extra || round("edit", "Editar " + b.title, "ChevronRight", b.id)}</article>`;
}
export const stats = (books) =>
  `<div class="glass stats">${[
    ["", "Todos os livros", "LibraryBig"],
    ["lendo", "Lendo agora", "BookOpen"],
    ["lido", "Lidos", "BookOpenCheck"],
    ["quero-ler", "Quero ler", "Bookmark"],
  ]
    .map(
      ([s, l, i]) =>
        `<button type="button" data-do="filter" data-id="${s}">${icon(i, 26)}<span><b>${books.filter((b) => !s || b.status === s).length}</b><small>${l}</small></span></button>`,
    )
    .join("")}</div>`;
export function plansView(lib, selected) {
  const plan = lib.plans.find((p) => p.id === selected) ?? lib.plans[0];
  let html = headings(
    "Planos de leitura",
    "Organize os livros que você quer ler em cada mês.",
    action("new-plan", "Criar plano", "Plus", "gold"),
  );
  if (!plan)
    return (
      html +
      emptyBox(
        "Seu primeiro plano",
        "Dê um nome ao plano e selecione os livros da sua estante.",
        action("new-plan", "Criar plano", "CalendarPlus"),
        "CalendarDays",
      )
    );
  const books = new Map(lib.books.map((b) => [b.id, b]));
  const done = plan.items.filter((i) => books.get(i.bookId)?.status === "lido").length;
  html += `<div class="glass plan-menu"><select aria-label="Escolher plano" id="plan-choice">${lib.plans.map((p) => `<option value="${p.id}" ${plan === p ? "selected" : ""}>${esc(p.name)}${p.year && !p.name.includes(p.year) ? " · " + p.year : ""}</option>`).join("")}</select>
 <span>${done} de ${plan.items.length} concluídos</span><div class="row">${round("edit-plan", "Editar plano", "PencilLine", plan.id)}${round("remove-plan", "Excluir plano", "Trash2", plan.id)}${action("schedule", "Incluir livro", "Plus", "soft", plan.id)}</div></div>`;
  if (!plan.items.length)
    return (
      html +
      emptyBox(
        "Escolha as próximas leituras",
        "Inclua livros novos ou selecione um título que já está na estante.",
        action("schedule", "Incluir livro", "BookPlus", "soft", plan.id),
        "BookMarked",
      )
    );
  for (const m of [...MONTHS.keys()].map((n) => n + 1).concat([null])) {
    const items = plan.items.filter((i) => i.month === m);
    if (!items.length) continue;
    html +=
      section(m ? MONTHS[m - 1] : "Sem mês definido", numberBooks(items.length)) +
      `<div class="glass list">${items.map((i) => listRow(books.get(i.bookId), round("move", "Mudar mês ou retirar do plano", "CalendarDays", i.bookId))).join("")}</div>`;
  }
  return html;
}
export function historyView(books, selected) {
  const done = books
    .filter((b) => b.status === "lido")
    .sort((a, b) => (b.finishedAt || "").localeCompare(a.finishedAt || ""));
  const years = [...new Set(done.map(yearOf))].sort((a, b) => b - a);
  const year = years.includes(selected) ? selected : years[0];
  let html = headings(
    "Histórico",
    numberBooks(done.length) +
      (done.length === 1 ? " concluído" : " concluídos") +
      " em toda a estante.",
  );
  if (!done.length)
    return (
      html +
      emptyBox(
        "Nenhum livro concluído",
        "Marque uma leitura como lida para vê-la aqui.",
        action("filter", "Abrir estante", "LibraryBig"),
        "History",
      )
    );
  const list = done.filter((b) => yearOf(b) === year);
  html += `<div class="glass plan-menu"><select id="history-year" aria-label="Ano de conclusão">${years.map((y) => `<option value="${y}" ${year === y ? "selected" : ""}>${y || "Ano desconhecido"}</option>`).join("")}</select><b>${numberBooks(list.length)}</b></div>`;
  for (let m = 12; m >= 0; m--) {
    const group = list.filter((b) => Number(b.finishedAt?.slice(5, 7) || 0) === m);
    if (group.length)
      html +=
        section(MONTHS[m - 1] || "Sem mês registrado", numberBooks(group.length)) +
        `<div class="glass list">${group.map((b) => listRow(b, "", true)).join("")}</div>`;
  }
  return html;
}
