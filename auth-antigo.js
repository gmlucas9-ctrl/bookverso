// ----- Planos de leitura -----
// Plano de 2027 a partir dos livros do app + planos futuros que a
// pessoa cria e guarda neste aparelho (localStorage).
const MONTHS_PT = ["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];
const loadPlans = () => {
  try { return JSON.parse(localStorage.getItem("bookverso-planos") || "[]"); }
  catch (e) { return []; }
};
const savePlans = plans => localStorage.setItem("bookverso-planos", JSON.stringify(plans));

async function renderPlans() {
  currentView = "planos"; stopListeners();
  let list = [];
  try { list = JSON.parse(localStorage.getItem("bookverso-books") || "[]"); } catch (e) {}
  if (!list.length) {
    try { list = await (await fetch("data/books.json")).json(); } catch (e) {}
  }
  const card = b => `<article class="card"><h3>${esc(b.title)}</h3>
    <div class="muted">${esc(b.author || "Autor não registrado")} · ${STATUS[b.status] || esc(b.status)}</div></article>`;
  const plan2027 = list.filter(b => b.plannedYear === 2027)
    .sort((a, b) => (a.plannedMonth || 0) - (b.plannedMonth || 0) || (a.plannedOrder || 0) - (b.plannedOrder || 0));
  let html = "<h2>Planos de leitura</h2>" +
    `<details open><summary>Plano de leitura 2027 · ${plan2027.length} livros</summary>` +
    MONTHS_PT.map((m, i) => {
      const month = plan2027.filter(b => b.plannedMonth === i + 1);
      return month.length ? `<h3>${m} · ${month.length}</h3>${month.map(card).join("")}` : "";
    }).join("") + "</details>";

  // Planos já concluídos: os livros terminados de cada ano.
  for (let y = 2026; y >= 2010; y--) {
    const done = list.filter(b => b.status === "lido" && b.finishedYear === y);
    html += `<details><summary>Plano de leitura ${y} · concluído · ${done.length} livros</summary>` +
      (done.length ? done.map(card).join("")
        : `<p class="muted">Nenhum livro registrado neste ano.</p>`) + "</details>";
  }
  const plans = loadPlans();
  html += plans.map((plan, pi) =>
    `<details open><summary>${esc(plan.name)}${plan.year ? " · " + esc(plan.year) : ""} · ${plan.books.length} livros</summary>` +
    (plan.books.length ? plan.books.map((b, bi) =>
      `<article class="card"><h3>${esc(b.title)}</h3>
       <div class="muted">${esc(b.author || "Autor não registrado")}${b.month ? " · " + MONTHS_PT[b.month - 1] : ""}</div>
       <button class="btn-ghost" data-del-plan-book="${pi}:${bi}">Tirar do plano</button></article>`).join("")
      : `<p class="muted">Nenhum livro neste plano ainda.</p>`) +
    `<form class="card" data-add-plan-book="${pi}">
       <h3>Adicionar livro ao plano</h3>
       <label>Título</label><input name="title" required maxlength="200" placeholder="Título do livro">
       <label>Autor</label><input name="author" maxlength="120" placeholder="Autor do livro">
       <label>Mês</label><select name="month"><option value="">Sem mês definido</option>
       ${MONTHS_PT.map((m, i) => `<option value="${i + 1}">${m}</option>`).join("")}</select>
       <button class="btn-gold" type="submit">Adicionar ao plano</button>
     </form>
     <button class="btn-ghost" data-del-plan="${pi}">Excluir este plano</button>
     </details>`).join("");

  html += `<form id="new-plan-form" class="card">
    <h3>Criar um plano de leitura futuro</h3>
    <label>Nome do plano</label>
    <input name="name" required maxlength="80" placeholder="Ex.: Plano de leitura 2028">
    <label>Ano</label>
    <input name="year" type="number" min="2027" max="2100" placeholder="Ex.: 2028">
    <button class="btn-gold" type="submit">Criar plano</button>
    <p class="muted">Depois de criar, você adiciona os livros mês a mês, igual ao plano de 2027.</p>
  </form>`;
  app().innerHTML = html;
  window.scrollTo(0, 0);

  document.getElementById("new-plan-form").onsubmit = e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const plansNow = loadPlans();
    plansNow.push({ name: String(f.get("name")).trim(),
      year: String(f.get("year") || "").trim(), books: [] });
    savePlans(plansNow); renderPlans();
  };
  app().querySelectorAll("[data-add-plan-book]").forEach(form =>
    form.onsubmit = e => {
      e.preventDefault();
      const f = new FormData(e.target);
      const plansNow = loadPlans();
      plansNow[+form.dataset.addPlanBook].books.push({
        title: String(f.get("title")).trim(),
        author: String(f.get("author") || "").trim(),
        month: Number(f.get("month")) || null });
      savePlans(plansNow); renderPlans();
    });
  app().querySelectorAll("[data-del-plan-book]").forEach(btn =>
    btn.onclick = () => {
      const [pi, bi] = btn.dataset.delPlanBook.split(":").map(Number);
      const plansNow = loadPlans();
      plansNow[pi].books.splice(bi, 1);
      savePlans(plansNow); renderPlans();
    });
  app().querySelectorAll("[data-del-plan]").forEach(btn =>
    btn.onclick = () => {
      if (!confirm("Excluir este plano de leitura?")) return;
      const plansNow = loadPlans();
      plansNow.splice(+btn.dataset.delPlan, 1);
      savePlans(plansNow); renderPlans();
    });
}
function addPlansButton() {
  const tabs = document.getElementById("tabs");
  if (tabs && !tabs.querySelector('[data-view="planos"]')) {
    const btn = document.createElement("button");
    btn.dataset.view = "planos"; btn.textContent = "Planos";
    btn.onclick = e => { e.stopPropagation(); renderPlans(); };
    tabs.insertBefore(btn, tabs.querySelector('[data-view="comunidade"]'));
  }
  const nav = document.querySelector(".drawer-nav");
  if (nav && !nav.querySelector('[data-view="planos"]')) {
    const btn = document.createElement("button");
    btn.dataset.view = "planos"; btn.textContent = "Planos de leitura";
    btn.onclick = e => { e.stopPropagation(); document.getElementById("drawer-close")?.click(); renderPlans(); };
    nav.insertBefore(btn, nav.querySelector('[data-view="comunidade"]'));
  }
}
addPlansButton();

// Abas de baixo numa linha só, deslizando para o lado se não couber.
(function fixTabs() {
  const style = document.createElement("style");
  style.textContent = "#tabs{display:flex;flex-wrap:nowrap;overflow-x:auto}" +
    "#tabs button{flex:1 0 auto;padding:10px 8px;font-size:13px;white-space:nowrap}";
  document.head.appendChild(style);
})();
