import { STATUS, today, percent, field, check } from "./model.js";
import {
  esc,
  icon,
  options,
  action,
  input,
  months,
  rating,
  round,
  note,
  cover,
  progress,
  stars,
} from "./ui.js";
import { usesGoogle } from "./cloud.js";
export const submit = (label, symbol = "Check") =>
  `<button type="submit" class="btn gold">${icon(symbol, 18)}${esc(label)}</button>`;
export const form = (id, body, cta, extra = "") =>
  `<form id="${id}">${body}<p class="alert" hidden role="alert"></p><div class="row end">${extra}${action("close", "Cancelar", "", "quiet")}${submit(cta)}</div></form>`;
const pageInputs = (b) =>
  `<div class="pair">${input("currentPage", "Página atual", b.currentPage ?? 0, 'type="number" inputmode="numeric" min="0" max="1000000"')}${input("totalPages", "Total de páginas", b.totalPages, 'type="number" inputmode="numeric" min="1" max="1000000" placeholder="Opcional"')}</div>`;
export function progressForm(b) {
  return form(
    "progress",
    `<div class="mini">${cover(b)}<div><b>${esc(b.title)}</b><small>${esc(b.author)}</small>${progress(b)}</div></div>
 ${pageInputs(b)}<label class="inline"><input type="checkbox" name="done">Concluí este livro hoje</label>`,
    "Salvar progresso",
  );
}
export function editor(b, lib, account) {
  const shelves = [...new Set(lib.books.map((x) => x.shelf).filter(Boolean))];
  return form(
    "editor",
    `
 ${input("title", "Título", b.title, 'required maxlength="240" placeholder="Título do livro"')}
 ${input("author", "Autor", b.author, 'maxlength="200" placeholder="Nome do autor"')}
 <div class="pair"><label>Status<select name="status">${options(STATUS, b.status || "quero-ler")}</select></label>${rating(b.rating)}</div>
 ${pageInputs(b)}
 <div class="pair">${input("startedAt", "Início", b.startedAt, `type="date" max="${today()}"`)}
 ${input("finishedAt", "Término", b.finishedAt, `type="date" max="${today()}" ${b.status === "lido" ? "" : "disabled"}`)}</div>
 <div id="year-box" ${b.status === "lido" && !b.finishedAt ? "" : "hidden"}>${input("finishedYear", "Só lembra o ano?", b.finishedYear, 'type="number" min="1000" max="9999" placeholder="Opcional"')}</div>
 <div class="pair">${input("shelf", "Coleção", b.shelf, 'list="shelves" maxlength="80" placeholder="Ex. Favoritos"')}${input("genre", "Gênero", b.genre, 'maxlength="80" placeholder="Ex. Romance"')}</div>
 <datalist id="shelves">${shelves.map((v) => `<option value="${esc(v)}"></option>`).join("")}</datalist>
 <label>Anotações privadas<textarea name="notes" rows="3" maxlength="5000" placeholder="O que você quer lembrar?">${esc(b.notes)}</textarea></label>
 ${note(account ? "Salvo na estante da sua conta." : "Salvo apenas neste navegador.", account ? "Cloud" : "HardDrive")}
 <div class="row">${b.id ? action("schedule-book", "Planejar", "CalendarDays", "soft", b.id) + (account ? action("share", "Compartilhar", "Share2", "soft", b.id) : "") : ""}</div>`,
    "Salvar livro",
    b.id ? round("remove", "Excluir livro", "Trash2", b.id, "danger") : "",
  );
}
export function loginForm(mode) {
  const signup = mode === "signup",
    reset = mode === "recover";
  return `<form id="login">
 <p>${signup ? "Crie sua estante na nuvem e participe da comunidade." : reset ? "Informe seu e-mail para receber o link de recuperação." : "Acesse seus livros em outros dispositivos e publique na comunidade."}</p>
 ${reset ? "" : action("google", "Continuar com Google", "", "glaze wide") + '<span class="divider">ou</span>'}
 ${signup ? input("name", "Nome de leitor", "", "required autocomplete=name maxlength=80") : ""}
 ${input("email", "E-mail", "", "type=email autocomplete=email required maxlength=254")}
 ${reset ? "" : `<label>Senha<span class="password"><input type="password" name="password" minlength="6" required autocomplete="${signup ? "new-password" : "current-password"}" placeholder="No mínimo 6 caracteres">${round("reveal", "Mostrar senha", "Eye")}</span></label>`}
 ${mode === "login" ? action("auth", "Esqueci minha senha", "", "link", "recover") : ""}
 <p role="alert" class="alert" hidden></p>
 ${submit(signup ? "Criar conta" : reset ? "Enviar link" : "Entrar", "LogIn")}
 ${action("auth", mode === "login" ? "Criar uma conta" : "Voltar para a entrada", "", "link", mode === "login" ? "signup" : "login")}
 ${note("A estante deste navegador continua separada da sua conta.", "LockKeyhole")}
 </form>`;
}
export function profile(user, remote, local) {
  return `<div class="stack">${
    user
      ? `<div class="identity">${icon("CircleUserRound", 36)}<div><b>${esc(user.displayName || "Leitor")}</b><small>${esc(user.email)}</small></div></div>
 ${action("toggle-storage", remote ? "Usar estante deste navegador" : "Usar estante da conta", remote ? "HardDrive" : "Cloud", "soft")}
 ${remote && local.books.length ? action("from-local", "Copiar estante local para a conta", "Files", "soft") : ""}`
      : action("auth", "Entrar ou criar conta", "LogIn", "gold", "login")
  }
 ${note(remote ? "Suas alterações ficam na conta." : "Os livros locais ficam neste navegador e podem ser vistos por outras pessoas que o usam.", remote ? "Cloud" : "HardDrive")}
 ${action("import", "Importar estante", "Upload")}
 ${action("export", "Exportar cópia em JSON", "Download")}
 ${user ? action("logout", "Sair da conta", "LogOut", "soft") + action("delete-account", "Excluir conta", "Trash2", "danger quiet") : ""}</div>`;
}
export const deleteAccountForm = (user) =>
  form(
    "delete-account",
    `<p>Esta ação apaga seus livros da conta, planos e publicações. Os livros deste navegador permanecem. A exclusão é permanente.</p>${usesGoogle(user) ? note("Confirme sua identidade com o Google.") : input("password", "Confirme sua senha", "", "type=password autocomplete=current-password required")}${input("confirmation", "Digite EXCLUIR para continuar", "", "required pattern=EXCLUIR autocomplete=off")}`,
    "Excluir definitivamente",
  );
export const planForm = (p) =>
  form(
    "plan",
    input(
      "name",
      "Nome do plano",
      p?.name,
      'required maxlength=80 placeholder="Ex. Leituras de férias"',
    ) + input("year", "Ano", p?.year || new Date().getFullYear(), "type=number min=1000 max=9999"),
    p ? "Salvar plano" : "Criar plano",
  );
export function scheduleForm(lib, p, b, current) {
  const opts = lib.books
    .slice()
    .sort((a, b) => a.title.localeCompare(b.title, "pt-BR"))
    .map(
      (book) =>
        `<option value="${book.id}" ${b === book ? "selected" : ""}>${esc(book.title)}${book.author ? " · " + esc(book.author) : ""}</option>`,
    )
    .join("");
  return form(
    "schedule",
    `<label>Plano<select name="plan" ${current ? "disabled" : ""}>${lib.plans.map((x) => `<option value="${x.id}" ${p === x ? "selected" : ""}>${esc(x.name)}</option>`).join("")}</select></label>
 ${
   b
     ? `<b>${esc(b.title)}</b>`
     : `<label>Livro<select name="book"><option value="">Cadastrar novo livro</option>${opts}</select></label>
 <div class="stack" id="new-in-plan">${input("title", "Título", "", "required maxlength=240")}${input("author", "Autor", "", "maxlength=200")}</div>`
 }
 <label>Mês<select name="month">${months(current?.month)}</select></label>`,
    current ? "Salvar alteração" : "Incluir no plano",
    current ? action("unschedule", "Retirar do plano", "", "danger quiet", b.id) : "",
  );
}
export function shareForm(b = {}, type = "resenha") {
  return form(
    "share",
    `<label>Tipo de publicação<select name="type">${options({ resenha: "Resenha", recomendacao: "Recomendação" }, type)}</select></label>${input("title", "Título", b.title, "required maxlength=240")}${input("author", "Autor", b.author, "maxlength=200")}
 ${rating(b.rating)}
 <label>Seu texto<textarea name="text" rows="5" maxlength="2000" required placeholder="O que mais chamou sua atenção?"></textarea></label>
 <label>Imagem opcional<input name="image" type="file" accept="image/jpeg,image/webp,image/png"></label>
 ${note("A postagem ficará pública. Suas anotações privadas não serão incluídas.", "UsersRound")}`,
    "Publicar",
  );
}
export function renderPost(post, user) {
  const title = post.bookTitle || post.title || "Leitura";
  const image =
    typeof post.image === "string" && /^data:image\/jpeg;base64,[a-z0-9+/=]+$/i.test(post.image);
  const d = new Date(post.createdAt);
  return `<article class="glass post">
 <div class="identity">${icon("CircleUserRound", 30)}<div><b>${esc(post.name || "Leitor")}</b><small>${post.type === "recomendacao" ? "Recomendação" : "Resenha"} · ${post.createdAt && !isNaN(d) ? d.toLocaleDateString("pt-BR") : "Agora"}</small></div>
 ${user?.uid && user.uid === post.uid ? round("remove-post", "Excluir publicação", "Trash2", post.id) : ""}</div>
 <h2>${esc(title)}</h2><small>${esc(post.bookAuthor || post.author)} ${stars(post.rating)}</small>
 <p>${esc(post.text)}</p>${image ? `<img loading="lazy" alt="Imagem compartilhada com a publicação sobre ${esc(title)}" src="${post.image}">` : ""}
 ${action("from-post", "Abrir na estante", "BookPlus", "soft", post.id)}</article>`;
}
export async function prepareImage(file) {
  if (!file?.size) return "";
  check(
    ["image/png", "image/jpeg", "image/webp"].includes(file.type) && file.size <= 8000000,
    "Selecione uma imagem JPG, PNG ou WebP de até 8 MB.",
  );
  const img = await createImageBitmap(file).catch(() => null);
  check(img, "Não foi possível abrir a imagem. Escolha outro arquivo.");
  try {
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 1000 / Math.max(img.width, img.height));
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    for (const q of [0.82, 0.65, 0.45, 0.3]) {
      const result = canvas.toDataURL("image/jpeg", q);
      if (result.length <= 350000) return result;
    }
    check(false, "Use uma imagem menor para compartilhar.");
  } finally {
    img.close();
  }
}
