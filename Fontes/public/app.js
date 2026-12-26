import * as M from "./model.js";
import * as cloud from "./cloud.js";
import * as F from "./forms.js";
import { catalog, findSaved } from "./catalog.js";
import {
  esc,
  icon,
  nav,
  routes,
  action,
  round,
  cover,
  options,
  section,
  headings,
  emptyBox,
  numberBooks,
  slider,
  strip,
  tile,
  listRow,
  stats,
  plansView,
  historyView,
  note,
} from "./ui.js";
const $ = (s) => document.querySelector(s);
const app = $("#app"),
  dialog = $("#modal");
const key = M.storageKey(location.href);
let store,
  local = M.empty(),
  storageError = false;
try {
  store = M.localStore(localStorage, key);
  local = store.read();
} catch {
  storageError = true;
}
let lib = local,
  user = null,
  remote = false,
  revision = null,
  loading = false,
  cloudError = "",
  unwatch,
  session = 0,
  writing = false;
let view = "inicio",
  featured = [],
  slide = 0,
  selectedPlan = "",
  selectedYear = null;
let posts = [],
  postLimit = 15,
  morePosts = false,
  postType = "",
  stopPosts,
  postsTimer;
let filter = "",
  search = "",
  shelf = "",
  sort = "recent",
  layout = "grid",
  limit = 24;
let dialogAction,
  context = {},
  toastTimer,
  installEvent,
  authReady = false;
const accountLabel = () => (remote ? "Estante da conta" : "Neste navegador");
const add = (text = "Adicionar livro") => action("add", text, "Plus", "gold");
const byId = (id) => lib.books.find((b) => b.id === id);
const findPlan = (id) => lib.plans.find((p) => p.id === id) || lib.plans[0];
function toast(msg) {
  const box = $("#toast");
  box.textContent = msg;
  box.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.classList.remove("visible"), 3800);
}
function showError(err) {
  const msg = cloud.message(err);
  const box = dialog.open && dialog.querySelector(".alert");
  if (box) {
    box.hidden = false;
    box.textContent = msg;
    box.scrollIntoView({ block: "nearest" });
  } else if (dialog.open) {
    const p = document.createElement("p");
    p.className = "alert";
    p.role = "alert";
    p.textContent = msg;
    dialog.append(p);
  } else toast(msg);
}
function close() {
  if (dialog.open) dialog.close();
}
function modal(title, body, data = {}, handler) {
  context = data;
  dialogAction = handler;
  dialog.innerHTML = `<div class="modal-header"><h2 id="modal-title">${esc(title)}</h2>${round("close", "Fechar", "X")}</div>${body}`;
  dialog.classList.toggle("editing", !!dialog.querySelector("#editor"));
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  const focus = dialog.querySelector(
    '#progress [name="currentPage"],#search-input,form input:not([type=hidden],[type=file])',
  );
  if (focus && (!matchMedia("(pointer:coarse)").matches || focus.id === "search-input")) {
    focus.focus({ preventScroll: true });
    if (focus.type === "number") focus.select();
  }
}
function confirmAction(title, text, ok, fn) {
  modal(title, F.form("confirm", `<p>${esc(text)}</p>`, ok), {}, fn);
}
function header() {
  $("#top").innerHTML = `<div class="wrap bar">
 <a class="brand" href="#inicio"><img src="./assets/brand.svg" alt="">Bookverso</a>
 <nav aria-label="Principal">${nav(view)}</nav>
 <div class="row tools">${round("search", "Buscar livros", "Search")}
 <button type="button" class="btn glaze account" data-do="${user ? "profile" : "auth"}" data-id="login">${icon(user ? "CircleUserRound" : "UserRound", 18)}<span>${esc(user?.displayName?.split(" ")[0] || (user ? "Conta" : "Entrar"))}</span></button>
 ${round("profile", "Estante e configurações", "Settings2", "", "settings")}</div></div>`;
  $("#foot").innerHTML =
    `<span>${icon(navigator.onLine ? (remote ? "Cloud" : "HardDrive") : "WifiOff", 17)} ${accountLabel()}${navigator.onLine ? "" : " · Offline"}</span>
 <div class="row">${installEvent ? action("install", "Instalar aplicativo", "Download", "link") : ""}${action("profile", "Dados e conta", "Settings2", "link")}</div>`;
}
function spotlight() {
  return slider(featured, slide, lib);
}
function home() {
  const reading = lib.books.filter((b) => b.status === "lendo");
  const queue = lib.books.filter((b) => b.status === "quero-ler");
  featured = reading.length ? reading : catalog.slice(0, 5);
  slide = 0;
  const discover = catalog.filter((x) => !findSaved(lib.books, x) && x !== featured[slide]);
  return (
    `<section class="spot" aria-label="${reading.length ? "Retomar leitura" : "Livro em destaque"}" aria-roledescription="carrossel">${spotlight()}</section>` +
    (lib.books.length
      ? stats(lib.books)
      : `<section class="glass start">
 <div class="start-title">${icon("LibraryBig", 30)}<div><h2>Minha estante</h2><p>Adicione seu primeiro livro ou importe sua coleção.</p></div></div>
 <div class="row">${action("import", "Importar", "Upload", "glaze")}${add()}</div></section>`) +
    (reading.length > 1 ? strip("Lendo agora", reading, lib.books) : "") +
    (queue.length ? strip("Próximas leituras", queue.slice(0, 24), lib.books) : "") +
    (discover.length ? strip("Para descobrir", discover, lib.books) : "") +
    (lib.books.length
      ? `<div class="row center bottom-actions">${action("filter", "Ver estante completa", "LibraryBig")}${add()}</div>`
      : "")
  );
}
function shelfPage() {
  const collections = [...new Set(lib.books.map((b) => b.shelf).filter(Boolean))].sort();
  if (!collections.includes(shelf)) shelf = "";
  return (
    headings(
      "Minha estante",
      accountLabel() + " · " + numberBooks(lib.books.length),
      round("export", "Exportar estante", "Download") + action("import", "Importar", "Upload") + add(),
    ) +
    `<div class="glass filters">
 <label class="searchbox">${icon("Search")}<input type="search" aria-label="Buscar na estante" id="q" placeholder="Título, autor ou gênero" value="${esc(search)}"></label>
 <select aria-label="Status" id="filter">${options({ "": "Todos", ...M.STATUS }, filter)}</select>
 ${collections.length ? `<select aria-label="Coleção" id="shelf"><option value="">Todas as coleções</option>${collections.map((c) => `<option ${c === shelf ? "selected" : ""}>${esc(c)}</option>`).join("")}</select>` : ""}
 <select id="sort" aria-label="Ordenação">${options({ recent: "Recentes", title: "Título A–Z", author: "Autor A–Z", rating: "Maior nota", progress: "Progresso" }, sort)}</select>
 <span class="view-toggle">${round("layout", "Capas", "LayoutGrid", "grid", layout === "grid" ? "chosen" : "")}${round("layout", "Lista", "List", "list", layout === "list" ? "chosen" : "")}</span></div>
 <div id="results"></div>`
  );
}
function results() {
  const list = lib.books.filter(
    (b) => (!filter || b.status === filter) && (!shelf || b.shelf === shelf) && M.matches(b, search),
  );
  list.sort((a, b) =>
    sort === "recent"
      ? b.updatedAt.localeCompare(a.updatedAt)
      : sort === "rating"
        ? b.rating - a.rating
        : sort === "progress"
          ? M.percent(b) - M.percent(a)
          : a[sort].localeCompare(b[sort], "pt-BR"),
  );
  const part = list.slice(0, limit);
  $("#results").innerHTML = list.length
    ? `<div class="result-count" role="status">${numberBooks(list.length)}</div><div class="${layout === "grid" ? "grid" : "glass list"}">${part.map((b) => (layout === "grid" ? tile(b, lib.books) : listRow(b))).join("")}</div>${list.length > limit ? `<div class="row center bottom-actions">${action("more", "Mostrar mais livros", "Plus")}</div>` : ""}`
    : lib.books.length
      ? emptyBox(
          "Nenhum resultado",
          "Experimente outro título ou remova os filtros.",
          action("filter", "Limpar filtros", "RotateCcw"),
          "Search",
        )
      : emptyBox(
          "A estante está vazia",
          "Escolha um livro em Início, cadastre um título ou importe seu arquivo.",
          action("go", "Explorar livros", "Compass", "gold", "inicio"),
        );
}
function render() {
  stopPosts?.();
  stopPosts = null;
  clearTimeout(postsTimer);
  header();
  document.title = routes[view][0] + " · Bookverso";
  if ((storageError && !remote) || cloudError) {
    app.innerHTML =
      storageError && !remote
        ? emptyBox(
            "Não foi possível abrir a estante local",
            "Os dados foram preservados. Confira o armazenamento do navegador e tente novamente.",
            action("retry", "Tentar novamente", "RefreshCw"),
            "CircleAlert",
          )
        : emptyBox(
            "Estante da conta indisponível",
            cloudError,
            action("retry", "Tentar de novo", "RefreshCw") +
              action("toggle-storage", "Usar estante local", "HardDrive"),
            "CloudOff",
          );
    return;
  }
  if (loading) {
    app.innerHTML = '<p class="loading" role="status">Abrindo a estante da conta…</p>';
    return;
  }
  if (view === "inicio") app.innerHTML = home();
  if (view === "estante") {
    app.innerHTML = shelfPage();
    results();
  }
  if (view === "planos") {
    selectedPlan = findPlan(selectedPlan)?.id || "";
    app.innerHTML = plansView(lib, selectedPlan);
  }
  if (view === "historico") app.innerHTML = historyView(lib.books, selectedYear);
  if (view === "comunidade") community();
  updateArrows();
}
function go(name) {
  close();
  if (location.hash === "#" + name) route();
  else location.hash = name;
}
function route() {
  close();
  const hash = location.hash.slice(1);
  view = Object.hasOwn(routes, hash) ? hash : "inicio";
  if (hash === "plano") view = "planos";
  if (hash === "feed") {
    view = "comunidade";
    postType = "recomendacao";
  }
  if (hash === "conta" || hash === "restaurar") {
    view = "estante";
    if (authReady && !loading) {
      if (hash === "conta") openProfile();
      else if (user && remote) importDialog();
      else if (user) openProfile();
      else openAuth("login");
    }
  }
  render();
  scrollTo(0, 0);
  app.focus({ preventScroll: true });
}
function updateArrows() {
  document.querySelectorAll(".strip").forEach((el) => {
    const [prev, next] = el.parentElement.querySelectorAll('[data-do="scroll"]');
    prev.disabled = el.scrollLeft < 2;
    next.disabled = el.scrollLeft + el.clientWidth >= el.scrollWidth - 2;
    prev.parentElement.hidden = el.scrollWidth <= el.clientWidth + 2;
  });
}
function resetFilters() {
  search = shelf = filter = "";
  limit = 24;
  selectedYear = null;
}
function localMode() {
  session++;
  unwatch?.();
  unwatch = null;
  remote = false;
  cloudError = "";
  loading = false;
  revision = null;
  lib = local;
  resetFilters();
  render();
}
async function accountMode(refresh = false) {
  const current = ++session;
  unwatch?.();
  unwatch = null;
  remote = true;
  loading = true;
  cloudError = "";
  if (!refresh) lib = M.empty();
  if (!refresh) resetFilters();
  render();
  try {
    const data = await cloud.fetchLibrary(user);
    if (session !== current) return;
    lib = data.lib;
    revision = data.revision;
    unwatch = cloud.watchLibrary(
      user,
      (newRevision) => {
        if (current !== session || writing || revision === newRevision) return;
        if (dialog.open)
          showError(
            new M.UserError("A estante mudou em outro dispositivo. Feche e recarregue antes de editar."),
          );
        else accountMode(true);
      },
      (err) => {
        if (current === session) {
          cloudError = cloud.message(err);
          render();
        }
      },
    );
  } catch (e) {
    if (session === current) cloudError = cloud.message(e);
  } finally {
    if (session === current) {
      loading = false;
      render();
    }
  }
}
function onAuth(newUser) {
  const previous = user;
  // A primeira resposta do Firebase pode chegar depois que a tela já foi desenhada.
  user = newUser;
  authReady = true;
  if (!newUser && !previous) {
    header();
    if (!dialog.open && location.hash === "#restaurar") openAuth("login");
    if (!dialog.open && location.hash === "#conta") openProfile();
    return;
  }
  close();
  posts = [];
  selectedPlan = "";
  if (user) {
    accountMode().then(() => {
      if (user?.uid !== newUser.uid || !remote || cloudError || loading || dialog.open) return;
      if (location.hash === "#conta") openProfile();
      if (location.hash === "#restaurar") importDialog();
    });
  } else localMode();
}
function openProfile() {
  modal("Dados e conta", F.profile(user, remote, local));
}
async function save(next, msg) {
  M.check(
    !loading && !writing && !cloudError && (remote || !storageError),
    "Aguarde a abertura da estante antes de salvar.",
  );
  writing = true;
  const current = session;
  try {
    if (remote) {
      const newRev = await cloud.saveLibrary(user, lib, next, revision);
      if (current !== session) return;
      revision = newRev;
    } else {
      store.write(next);
      local = next;
    }
    lib = next;
    close();
    render();
    toast(msg);
  } finally {
    writing = false;
  }
}
async function confirmEdits() {
  const form = $("#editor");
  if (!dialog.open || !form || !context.dirty) return true;
  if (!form.reportValidity()) return false;
  await handleForm(form);
  return true;
}
function openEditor(b = {}) {
  const from = b.id ? b : { title: b.title, author: b.author, genre: b.genre, status: b.status };
  modal(b.id ? "Editar livro" : "Adicionar livro", F.editor(from, lib, remote), { b: from });
}
function details(id) {
  const b = catalog.find((x) => x.art === id),
    saved = findSaved(lib.books, b);
  modal(
    "Sobre o livro",
    `<div class="stack"><div class="mini">${cover(b)}<div><h3>${esc(b.title)}</h3><small>${esc(b.author)}</small><small>${esc(b.genre)}</small></div></div><p>${esc(b.description)}</p><div class="row">${saved ? action("edit", "Ver na estante", "LibraryBig", "gold", saved.id) : action("want", "Quero ler", "Bookmark", "glaze", id) + action("begin", "Começar a ler", "BookOpen", "gold", id)}</div></div>`,
  );
}
function searchDialog() {
  modal(
    "Buscar livros",
    `<label class="searchbox">${icon("Search")}<input id="search-input" placeholder="Busque título, autor ou gênero" type="search" aria-label="Buscar livros"></label><div id="matches"></div>`,
  );
  searchResults("");
}
function searchResults(q) {
  const books = lib.books.filter((b) => M.matches(b, q));
  const curated = catalog.filter((b) => !findSaved(lib.books, b) && M.matches(b, q));
  $("#matches").innerHTML =
    [
      [books, "Sua estante"],
      [curated, "Para descobrir"],
    ]
      .map(([items, label]) =>
        items.length
          ? `<h3>${label}</h3>${items
              .slice(0, 8)
              .map(
                (b) =>
                  `<button class="mini match" type="button" data-do="${b.id ? "edit" : "details"}" data-id="${b.id || b.art}">${cover(b)}<span><b>${esc(b.title)}</b><small>${esc(b.author)}</small></span>${icon("ChevronRight")}</button>`,
              )
              .join("")}`
          : "",
      )
      .join("") || `<p class="loading">Nenhum título encontrado.</p>`;
  if (books.length > 8)
    $("#matches").insertAdjacentHTML(
      "beforeend",
      action("all-matches", "Ver todos os resultados da estante", "ArrowRight", "link"),
    );
  $("#matches").insertAdjacentHTML("beforeend", action("add", "Adicionar livro", "Plus", "soft wide"));
}
function importDialog() {
  let legacy = false;
  try {
    legacy = Boolean(localStorage.getItem("bookverso-books"));
  } catch {}
  const destination = remote ? user.email : "Somente neste navegador";
  modal(
    "Importar estante",
    '<div class="stack">' +
      note("Destino · " + destination, remote ? "Cloud" : "HardDrive") +
      (!remote
        ? "<p>Para acessar suas leituras em outros dispositivos, use a estante da conta.</p>" +
          (user
            ? action("toggle-storage", "Usar estante da conta", "Cloud")
            : action("auth", "Entrar na conta", "LogIn", "soft", "login"))
        : "") +
      '<label>Arquivo JSON do Bookverso<input id="import-file" type="file" accept=".json,application/json"></label>' +
      (legacy ? action("legacy", "Recuperar versão anterior neste navegador", "History") : "") +
      '<p class="alert" role="alert" hidden></p></div>',
  );
}
function previewImport(incoming) {
  const source = lib,
    activeSession = session,
    accountId = user?.uid;
  const next = M.mergeLibrary(lib, incoming);
  const count = next.books.length - lib.books.length;
  const preserved = incoming.books.length - count;
  const newPlans = next.plans.length - lib.plans.length;
  const planned = (library) => library.plans.reduce((sum, p) => sum + p.items.length, 0);
  const assigned = planned(next) - planned(lib);
  M.check(
    count || newPlans || assigned,
    "A estante já contém os livros e planos deste arquivo. Nenhuma alteração foi feita.",
  );
  const destination = remote ? "Conta de " + user.email : "Somente neste navegador";
  const details = [
    destination,
    "Novos livros: " + count,
    "Leituras já cadastradas: " + preserved,
    "Novos planos: " + newPlans,
    "Novas leituras planejadas: " + assigned,
  ];
  confirmAction(
    "Confirmar importação",
    details.join(" · ") +
      ". Os dados existentes serão preservados." +
      (remote ? " As anotações dos novos livros serão gravadas na conta." : ""),
    "Importar",
    async () => {
      M.check(
        activeSession === session && accountId === user?.uid && lib === source,
        "O destino mudou. Selecione o arquivo novamente.",
      );
      resetFilters();
      await save(next, "Importação concluída. " + numberBooks(count) + " na nova importação.");
    },
  );
}
function exportJSON() {
  const url = URL.createObjectURL(new Blob([M.serialize(lib)], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "bookverso-" + M.today() + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  toast("Cópia da estante preparada.");
}
function scheduleChoice(b, move = false, plan = findPlan(selectedPlan)) {
  if (!plan) {
    modal("Criar plano", F.planForm(), { pending: b });
    return;
  }
  const current = move && plan.items.find((i) => i.bookId === b.id);
  modal(move ? "Organizar leitura" : "Incluir no plano", F.scheduleForm(lib, plan, b, current), {
    plan,
    b,
  });
}
function community() {
  app.innerHTML =
    headings(
      "Comunidade",
      "Resenhas e recomendações públicas dos leitores.",
      user
        ? action("share", "Publicar", "SquarePen", "gold")
        : action("auth", "Entrar para publicar", "LogIn", "gold", "login"),
    ) +
    `<div class="feed-tabs">${[
      ["", "Tudo"],
      ["resenha", "Resenhas"],
      ["recomendacao", "Recomendações"],
    ]
      .map(([k, v]) => action("post-type", v, "", k === postType ? "gold" : "glaze", k))
      .join("")}</div><div id="posts"><p class="loading" role="status">Buscando publicações…</p></div>`;
  const fail = (err) => {
    clearTimeout(postsTimer);
    if ($("#posts"))
      $("#posts").innerHTML = emptyBox(
        "Comunidade indisponível",
        cloud.message(err),
        action("reload", "Tentar novamente", "RefreshCw"),
        "CloudOff",
      );
  };
  postsTimer = setTimeout(
    () =>
      fail(
        new M.UserError(
          "A conexão demorou mais do que o esperado. Confira a internet e tente novamente.",
        ),
      ),
    12000,
  );
  cloud
    .connect(onAuth)
    .then(() => {
      if (view !== "comunidade" || !$("#posts")) return;
      stopPosts?.();
      stopPosts = cloud.watchPosts(
        postLimit,
        (items, more) => {
          clearTimeout(postsTimer);
          posts = items;
          morePosts = more;
          feed();
        },
        fail,
      );
    })
    .catch(fail);
}
function feed() {
  if (!$("#posts")) return;
  const show = posts.filter((p) => !postType || (p.type || "resenha") === postType);
  $("#posts").innerHTML =
    (show.length
      ? show.map((p) => F.renderPost(p, user)).join("")
      : emptyBox(
          "Nenhuma publicação aqui",
          morePosts
            ? "Carregue mais publicações ou escolha outro filtro."
            : "Compartilhe com outros leitores um livro que chamou sua atenção.",
          "",
          "MessagesSquare",
        )) + (morePosts ? action("older", "Carregar mais publicações", "Plus", "soft wide") : "");
}
function openAuth(mode) {
  if (user) {
    openProfile();
    return;
  }
  if (!cloud.configured) {
    modal("Conta indisponível", note("Configure a conexão Firebase para usar a conta."));
    return;
  }
  modal(
    { login: "Entrar no Bookverso", signup: "Criar conta", recover: "Recuperar senha" }[mode],
    F.loginForm(mode),
    { mode },
  );
}

async function handleAction(el) {
  const key = el.dataset.do,
    id = el.dataset.id,
    b = byId(id);
  if (["export", "import", "from-local"].includes(key))
    M.check(
      !loading && !cloudError && (remote || !storageError),
      "Espere a estante estar disponível para transferir dados.",
    );
  switch (key) {
    case "close":
      close();
      break;
    case "go":
      go(id);
      break;
    case "profile":
      openProfile();
      break;
    case "search":
      searchDialog();
      break;
    case "all-matches":
      resetFilters();
      search = $("#search-input").value;
      go("estante");
      break;
    case "auth":
      openAuth(id);
      break;
    case "google":
      if (!authReady) await cloud.connect(onAuth);
      await cloud.login("google", {});
      break;
    case "reveal": {
      const pwd = el.previousElementSibling;
      pwd.type = pwd.type === "text" ? "password" : "text";
      el.innerHTML = icon(pwd.type === "text" ? "EyeOff" : "Eye");
      el.title = pwd.type === "text" ? "Ocultar senha" : "Mostrar senha";
      el.setAttribute("aria-label", el.title);
      break;
    }
    case "toggle-storage":
      close();
      if (remote) localMode();
      else await accountMode();
      break;
    case "logout":
      await cloud.login("logout", {});
      break;
    case "delete-account":
      modal("Excluir conta", F.deleteAccountForm(user));
      break;
    case "retry":
      if (remote) await accountMode();
      else location.reload();
      break;
    case "slide":
    case "go-slide": {
      slide = key === "slide" ? (slide + Number(id) + featured.length) % featured.length : Number(id);
      const spot = $(".spot");
      spot.innerHTML = spotlight();
      spot.querySelector(`[data-do="${key}"][data-id="${id}"]`)?.focus({ preventScroll: true });
      break;
    }
    case "scroll": {
      const area = el.closest(".shelf").querySelector(".strip");
      const item = area.children[1]?.offsetLeft - area.children[0].offsetLeft || area.clientWidth;
      area.scrollBy({
        left: Number(id) * item * Math.max(1, Math.floor(area.clientWidth / item)),
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
      });
      break;
    }
    case "details":
      details(id);
      break;
    case "want":
    case "begin": {
      const work = catalog.find((x) => x.art === id);
      const prior = findSaved(lib.books, work);
      if (prior) {
        openEditor(prior);
        break;
      }
      const book = M.bookFrom({
        ...work,
        status: key === "want" ? "quero-ler" : "lendo",
        startedAt: key === "begin" ? M.today() : null,
      });
      await save(
        M.putBook(lib, book),
        key === "want" ? "Livro salvo em Quero ler." : "Leitura iniciada.",
      );
      break;
    }
    case "filter":
      resetFilters();
      filter = id;
      go("estante");
      break;
    case "layout":
      layout = id;
      render();
      break;
    case "more":
      limit += 24;
      results();
      break;
    case "add":
      openEditor({ title: $("#search-input")?.value || "" });
      break;
    case "edit":
      openEditor(b);
      break;
    case "progress":
      modal("Atualizar progresso", F.progressForm(b), { b });
      break;
    case "remove":
      confirmAction(
        "Excluir livro?",
        `“${b.title}” e suas anotações serão removidos da estante e dos planos.`,
        "Excluir livro",
        () => save(M.withoutBook(lib, id), "Livro excluído."),
      );
      break;
    case "import":
      importDialog();
      break;
    case "from-local":
      previewImport(local);
      break;
    case "legacy":
      previewImport(
        M.readLibrary(
          JSON.parse(localStorage.getItem("bookverso-books")),
          JSON.parse(localStorage.getItem("bookverso-planos") || "[]"),
          JSON.parse(localStorage.getItem("bookverso-planos-extras") || "{}"),
        ),
      );
      break;
    case "export":
      exportJSON();
      break;
    case "new-plan":
      modal("Criar plano", F.planForm());
      break;
    case "edit-plan":
      modal("Editar plano", F.planForm(findPlan(id)), { plan: findPlan(id) });
      break;
    case "remove-plan":
      confirmAction(
        "Excluir plano?",
        `O plano “${findPlan(id).name}” será excluído. Os livros permanecerão na estante.`,
        "Excluir plano",
        () => save({ ...lib, plans: lib.plans.filter((p) => p.id !== id) }, "Plano excluído."),
      );
      break;
    case "schedule":
      scheduleChoice(null, false, findPlan(id));
      break;
    case "schedule-book":
      if (await confirmEdits()) scheduleChoice(b);
      break;
    case "move":
      scheduleChoice(b, true);
      break;
    case "unschedule":
      await save(M.assign(lib, context.plan.id, b.id, null, true), "Livro retirado do plano.");
      break;
    case "share":
      if (!(await confirmEdits())) break;
      modal("Publicar na comunidade", F.shareForm(byId(id) || b, postType || "resenha"), {
        postId: M.uid(),
      });
      break;
    case "remove-post":
      confirmAction(
        "Excluir publicação?",
        "O texto e a imagem serão removidos da comunidade.",
        "Excluir",
        async () => {
          await cloud.removePost(user, id);
          close();
          toast("Publicação excluída.");
        },
      );
      break;
    case "post-type":
      postType = id;
      document
        .querySelectorAll("[data-do=post-type]")
        .forEach((x) => (x.className = "btn " + (x.dataset.id === id ? "gold" : "glaze")));
      feed();
      break;
    case "older":
      postLimit += 15;
      render();
      break;
    case "from-post": {
      const p = posts.find((x) => x.id === id),
        title = p.bookTitle || p.title,
        author = p.bookAuthor || p.author || "";
      const found = lib.books.find(
        (book) =>
          M.normalize(book.title) === M.normalize(title) &&
          M.normalize(book.author) === M.normalize(author),
      );
      openEditor(found || { title, author });
      break;
    }
    case "reload":
      render();
      break;
    case "install":
      if (installEvent) {
        await installEvent.prompt();
        installEvent = null;
        header();
      }
      break;
  }
}
async function handleForm(form) {
  const data = Object.fromEntries(new FormData(form)),
    { b, plan, mode, pending } = context;
  switch (form.id) {
    case "confirm":
      await dialogAction();
      break;
    case "login":
      if (!authReady) await cloud.connect(onAuth);
      await cloud.login(mode, data);
      header();
      if (mode === "recover") {
        openAuth("login");
        toast("Se o e-mail estiver cadastrado, verifique a caixa de entrada.");
      }
      break;
    case "delete-account":
      await cloud.deleteAccount(user, data.password);
      close();
      toast("Conta excluída.");
      break;
    case "editor": {
      if (data.status === "lendo" && !data.startedAt && b.status !== "lendo") data.startedAt = M.today();
      const book = M.bookFrom(data, b.id ? b : null);
      if (!b.id) resetFilters();
      await save(M.putBook(lib, book), "Livro salvo.");
      break;
    }
    case "progress": {
      const book = M.bookFrom(
        {
          ...b,
          ...data,
          status: data.done ? "lido" : "lendo",
          finishedAt: data.done ? M.today() : null,
        },
        b,
      );
      await save(
        M.putBook(lib, book),
        data.done ? "Leitura concluída e registrada no histórico." : "Progresso atualizado.",
      );
      break;
    }
    case "plan": {
      const p = M.makePlan(data.name, data.year, plan?.id);
      if (plan) p.items = plan.items;
      selectedPlan = p.id;
      await save({ ...lib, plans: [p, ...lib.plans.filter((x) => x.id !== p.id)] }, "Plano salvo.");
      if (pending) scheduleChoice(pending, false, p);
      break;
    }
    case "schedule": {
      let next = lib,
        book = b || byId(data.book);
      if (!book) {
        book = M.bookFrom({ title: data.title, author: data.author });
        next = M.putBook(lib, book);
      }
      selectedPlan = data.plan || plan.id;
      await save(M.assign(next, selectedPlan, book.id, data.month), "Plano atualizado.");
      break;
    }
    case "share": {
      const author = user,
        id = context.postId;
      const image = await F.prepareImage(data.image);
      await cloud.publish(author, id, data, image);
      close();
      postType = data.type;
      go("comunidade");
      toast("Publicação enviada.");
      break;
    }
  }
}
let busy = false;
async function execute(task, el) {
  if (busy) return;
  busy = true;
  if (el) {
    el.setAttribute("aria-busy", "true");
    if (el.type === "submit") el.disabled = true;
  }
  const timer = setTimeout(() => {
    if (dialog.open && dialog.querySelector(".alert")) {
      const p = dialog.querySelector(".alert");
      p.hidden = false;
      p.textContent = "Aguardando o servidor. Confira a conexão antes de tentar novamente.";
    }
  }, 12000);
  try {
    await task();
  } catch (err) {
    showError(err);
  } finally {
    clearTimeout(timer);
    if (el) {
      el.removeAttribute("aria-busy");
      if (el.type === "submit") el.disabled = false;
    }
    busy = false;
  }
}
document.addEventListener("click", (e) => {
  const button = e.target.closest("button[data-do]");
  if (button) execute(() => handleAction(button), button);
});
dialog.addEventListener("submit", (e) => {
  e.preventDefault();
  execute(() => handleForm(e.target), e.submitter);
});
dialog.addEventListener("cancel", (e) => {
  if (writing) e.preventDefault();
});
dialog.addEventListener("click", (e) => {
  if (e.target !== dialog || busy) return;
  const r = dialog.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close();
});
document.addEventListener("input", (e) => {
  const el = e.target;
  if (el.closest("#editor")) context.dirty = true;
  if (el.id === "q") {
    search = el.value;
    limit = 24;
    results();
  }
  if (el.id === "search-input") searchResults(el.value);
  if (el.closest("#progress") && el.name === "currentPage") {
    const f = el.form.elements;
    f.done.checked = Number(f.totalPages.value) > 0 && f.totalPages.value === el.value;
  }
});
document.addEventListener("change", async (e) => {
  const el = e.target;
  switch (el.id) {
    case "sort":
      sort = el.value;
      limit = 24;
      results();
      break;
    case "shelf":
      shelf = el.value;
      limit = 24;
      results();
      break;
    case "filter":
      filter = el.value;
      limit = 24;
      results();
      break;
    case "plan-choice":
      selectedPlan = el.value;
      render();
      break;
    case "history-year":
      selectedYear = Number(el.value);
      render();
      break;
    case "import-file": {
      const file = el.files[0];
      if (!file) return;
      try {
        M.check(file.size <= 10000000, "Selecione um JSON de até 10 MB.");
        const selectedSession = session;
        const data = JSON.parse(await file.text());
        if (!el.isConnected || !dialog.open || selectedSession !== session || el.files[0] !== file)
          return;
        const imported = M.importForAccount(data, remote ? user : null);
        previewImport(imported);
      } catch (err) {
        el.value = "";
        showError(
          err instanceof M.UserError
            ? err
            : new M.UserError("Arquivo inválido. Selecione um JSON de estante do Bookverso."),
        );
      }
      break;
    }
  }
  if (el.closest("#editor") && ["status", "finishedAt"].includes(el.name)) {
    const f = el.form.elements;
    const done = f.status.value === "lido";
    f.finishedAt.disabled = !done;
    if (done && el.name === "status" && !f.finishedAt.value && !f.finishedYear.value)
      f.finishedAt.value = M.today();
    $("#year-box").hidden = !done || !!f.finishedAt.value;
    if (f.finishedAt.value) f.finishedYear.value = "";
  }
  if (el.name === "book" && el.closest("#schedule")) {
    $("#new-in-plan").hidden = !!el.value;
    el.form.elements.title.required = !el.value;
  }
});
window.addEventListener("keydown", (e) => {
  if ((e.key.toLowerCase() === "k" && (e.ctrlKey || e.metaKey)) || e.key === "/") {
    if (dialog.open || e.target.matches("input,select,textarea")) return;
    e.preventDefault();
    searchDialog();
  }
});
window.addEventListener("storage", (e) => {
  if (e.key !== key || writing) return;
  try {
    if (dialog.open && !remote) {
      showError(new M.UserError("A estante mudou em outra aba. Recarregue antes de editar."));
      return;
    }
    local = store.read();
    if (!remote) {
      lib = local;
      render();
    }
  } catch {
    storageError = true;
    render();
  }
});
window.addEventListener("hashchange", route);
window.addEventListener("resize", updateArrows);
document.addEventListener(
  "scroll",
  (e) => {
    if (e.target.classList?.contains("strip")) updateArrows();
  },
  true,
);
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  installEvent = e;
  header();
});
window.addEventListener("offline", () => {
  header();
  toast("Sem conexão. A estante local continua disponível.");
  if (view === "comunidade") render();
});
window.addEventListener("online", () => {
  header();
  if (cloudError) accountMode();
  else if (view === "comunidade") render();
});
route();
if (cloud.configured)
  cloud.connect(onAuth).catch(() => {
    if (dialog.open) showError(new M.UserError("Não foi possível conectar a conta."));
  });
if ("serviceWorker" in navigator)
  navigator.serviceWorker
    .register("./sw.js")
    .catch(() => toast("O modo offline não pôde ser ativado neste navegador."));
