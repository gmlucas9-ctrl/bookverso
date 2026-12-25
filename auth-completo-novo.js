// BOOKVERSO — login com Google (Firebase Authentication),
// leituras de cada leitor (Firestore: users/{uid}/books) e
// comunidade (Firestore: posts/).
//
// Sem a configuração do Firebase (firebase-config.js), o app
// continua funcionando localmente e estas telas explicam o que
// falta. Com a configuração colada, o SDK é carregado do CDN
// oficial do Google (gstatic).

import { firebaseConfig, firebaseConfigured } from "./firebase-config.js";

const SDK = "https://www.gstatic.com/firebasejs/10.12.2";
const STATUS = { "lido": "Lido", "lendo": "Lendo", "quero-ler": "Quero ler", "pausado": "Pausado" };

let auth = null, db = null, fb = null;   // instâncias e funções do SDK
let user = null;                          // usuário logado (ou null)
let currentView = null;                   // "comunidade" | "conta" | outra
let unsubPosts = null, unsubBooks = null; // ouvintes do Firestore

const esc = s => String(s ?? "").replace(/[&<>"']/g,
  c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const safePhoto = url =>
  (typeof url === "string" && url.startsWith("https://")) ? url : "";
const stars = n => n ? "★".repeat(Math.max(1, Math.min(5, Math.round(n)))) : "";
const fmtDate = ts => {
  const d = ts?.toDate ? ts.toDate() : (ts ? new Date(ts) : null);
  return d && !isNaN(d) ? d.toLocaleDateString("pt-BR") : "";
};
const app = () => document.getElementById("app");

// ---------- Inicialização do Firebase ----------
async function initFirebase() {
  if (!firebaseConfigured) { updateAuthUI(); return; }
  try {
    const [appMod, authMod, fsMod] = await Promise.all([
      import(`${SDK}/firebase-app.js`),
      import(`${SDK}/firebase-auth.js`),
      import(`${SDK}/firebase-firestore.js`)
    ]);
    fb = { ...authMod, ...fsMod };
    const firebaseApp = appMod.initializeApp(firebaseConfig);
    auth = authMod.getAuth(firebaseApp);
    db = fsMod.getFirestore(firebaseApp);
    // Completa o login quando ele volta do redirecionamento.
    try { await authMod.getRedirectResult(auth); } catch (e) { /* sem redirect pendente */ }
    authMod.onAuthStateChanged(auth, u => {
      user = u;
      updateAuthUI();
      if (currentView === "comunidade" || currentView === "conta") renderView(currentView);
    });
  } catch (e) {
    console.error("BOOKVERSO: falha ao carregar o Firebase", e);
    updateAuthUI();
  }
}

// ---------- Entrar / sair ----------
async function signIn() {
  if (!firebaseConfigured) { window.__bvSetView?.("conta"); return; }
  if (!auth) return;
  const provider = new fb.GoogleAuthProvider();
  try {
    await fb.signInWithPopup(auth, provider);
  } catch (e) {
    // Popup bloqueado ou fechado (comum no celular): tenta redirect.
    if (["auth/popup-blocked", "auth/popup-closed-by-user",
         "auth/cancelled-popup-request", "auth/operation-not-supported-in-this-environment"]
        .includes(e.code)) {
      await fb.signInWithRedirect(auth, provider);
    } else {
      alert("Não foi possível entrar com o Google agora. Código do erro: " + (e.code || e.message || e));
      console.error(e);
    }
  }
}
async function signOutUser() {
  if (auth) await fb.signOut(auth);
}

async function deleteAccount() {
  if (!user) return;
  if (!confirm("Tem certeza que quer excluir sua conta do BOOKVERSO? Suas leituras e seus posts na comunidade serão apagados. Isso não tem volta."))
    return;
  try {
    // Apaga as leituras e os posts da pessoa antes de excluir a conta.
    const books = await fb.getDocs(fb.collection(db, "users", user.uid, "books"));
    for (const d of books.docs) await fb.deleteDoc(d.ref);
    const posts = await fb.getDocs(fb.query(
      fb.collection(db, "posts"), fb.where("uid", "==", user.uid)));
    for (const d of posts.docs) await fb.deleteDoc(d.ref);
    await fb.deleteUser(user);
    alert("Sua conta foi excluída. Obrigado por ter feito parte do BOOKVERSO.");
  } catch (err) {
    if (err.code === "auth/requires-recent-login") {
      // Por segurança, o Firebase pede entrar de novo antes de excluir.
      try {
        const provider = user.providerData?.[0]?.providerId;
        if (provider === "google.com") {
          await fb.reauthenticateWithPopup(user, new fb.GoogleAuthProvider());
        } else {
          const password = prompt("Por segurança, digite sua senha para confirmar a exclusão da conta:");
          if (!password) return;
          const cred = fb.EmailAuthProvider.credential(user.email, password);
          await fb.reauthenticateWithCredential(user, cred);
        }
        await deleteAccount();
      } catch (e2) {
        alert("Não foi possível confirmar sua identidade agora. Saia, entre de novo e tente excluir outra vez.");
        console.error(e2);
      }
    } else {
      alert("Não foi possível excluir sua conta agora. Tente de novo.");
      console.error(err);
    }
  }
}

function updateAuthUI() {
  const drawerUser = document.getElementById("drawer-user");
  const drawerAuth = document.getElementById("drawer-auth");
  const chip = document.getElementById("user-chip");
  if (user) {
    const name = user.displayName || user.email || "Leitor";
    const photo = safePhoto(user.photoURL);
    drawerUser.innerHTML =
      (photo ? `<img class="avatar" src="${esc(photo)}" alt=""> ` : "") + esc(name);
    drawerAuth.textContent = "Sair";
    chip.innerHTML = photo
      ? `<img class="avatar" src="${esc(photo)}" alt=""> ${esc(name.split(" ")[0])}`
      : esc(name.split(" ")[0]);
  } else {
    drawerUser.textContent = "Visitante";
    drawerAuth.textContent = "Entrar com Google";
    chip.textContent = "Entrar";
  }
  drawerAuth.onclick = () => user ? signOutUser() : signIn();
  chip.onclick = () => window.__bvSetView?.("conta");
}

// ---------- Telas ----------
function notConfiguredHTML() {
  return `<section class="card">
    <h3>Falta conectar o Firebase</h3>
    <p>Para o login com Google, as leituras de cada leitor e a
    comunidade funcionarem, o dono do app precisa criar o projeto
    gratuito no Firebase e colar a configuração no arquivo
    <code>firebase-config.js</code>.</p>
    <p class="muted">O passo a passo completo está no arquivo
    <code>README.md</code> que acompanha o app. Enquanto isso, a
    estante, o plano de 2027 e o histórico continuam funcionando
    normalmente neste aparelho.</p>
  </section>`;
}

function loginHTML(texto) {
  return `<section class="card">
    <h3>Entre na sua conta</h3>
    <p>${esc(texto)}</p>
    <form id="email-login-form">
      <label>E-mail</label>
      <input name="email" type="email" required autocomplete="email" placeholder="seu@email.com">
      <label>Senha</label>
      <input name="password" type="password" required minlength="6" autocomplete="current-password" placeholder="Sua senha">
      <button class="btn-gold" type="submit">Entrar</button>
    </form>
    <p class="muted">Primeira vez aqui? <a href="#" id="link-signup">Crie sua conta</a></p>
    <div id="signup-area" hidden>
      <form id="signup-form">
        <h3>Crie sua conta</h3>
        <label>Seu nome</label>
        <input name="name" required maxlength="80" autocomplete="name" placeholder="Como quer aparecer na comunidade">
        <label>E-mail</label>
        <input name="email" type="email" required autocomplete="email" placeholder="seu@email.com">
        <label>Crie uma senha (mínimo 6 caracteres)</label>
        <input name="password" type="password" required minlength="6" autocomplete="new-password" placeholder="Crie uma senha">
        <button class="btn-gold" type="submit">Cadastrar e entrar</button>
      </form>
      <p class="muted">Já tem conta? <a href="#" id="link-login">Entrar</a></p>
    </div>
    <p class="muted">ou</p>
    <button class="btn-gold" id="btn-login">Entrar com Google</button>
    <p class="muted">Suas leituras ficam salvas na sua conta.</p>
  </section>`;
}

const AUTH_ERRORS = {
  "auth/invalid-email": "Esse e-mail não parece válido.",
  "auth/user-not-found": "Não encontramos uma conta com esse e-mail. Primeira vez aqui? Crie sua conta.",
  "auth/wrong-password": "Senha incorreta. Confira e tente de novo.",
  "auth/invalid-credential": "E-mail ou senha incorretos. Confira e tente de novo.",
  "auth/email-already-in-use": "Já existe uma conta com esse e-mail. Entre com sua senha.",
  "auth/weak-password": "A senha precisa ter pelo menos 6 caracteres.",
  "auth/operation-not-allowed": "O cadastro por e-mail e senha ainda não foi ativado no Firebase do app."
};

function bindLogin() {
  document.getElementById("btn-login").onclick = signIn;
  const signupArea = document.getElementById("signup-area");
  document.getElementById("link-signup").onclick = e => {
    e.preventDefault(); signupArea.hidden = false;
    signupArea.scrollIntoView({ behavior: "smooth" });
  };
  document.getElementById("link-login").onclick = e => {
    e.preventDefault(); signupArea.hidden = true;
  };
  document.getElementById("email-login-form").onsubmit = async e => {
    e.preventDefault();
    const f = new FormData(e.target);
    try {
      await fb.signInWithEmailAndPassword(auth,
        String(f.get("email")).trim(), String(f.get("password")));
    } catch (err) {
      alert(AUTH_ERRORS[err.code] || "Não foi possível entrar agora. Tente de novo.");
      console.error(err);
    }
  };
  document.getElementById("signup-form").onsubmit = async e => {
    e.preventDefault();
    const f = new FormData(e.target);
    try {
      const cred = await fb.createUserWithEmailAndPassword(auth,
        String(f.get("email")).trim(), String(f.get("password")));
      await fb.updateProfile(cred.user,
        { displayName: String(f.get("name")).trim() });
      user = cred.user; updateAuthUI();
      if (currentView === "comunidade" || currentView === "conta") renderView(currentView);
    } catch (err) {
      alert(AUTH_ERRORS[err.code] || "Não foi possível criar sua conta agora. Tente de novo.");
      console.error(err);
    }
  };
}

function stopListeners() {
  unsubPosts?.(); unsubPosts = null;
  unsubBooks?.(); unsubBooks = null;
}

function renderView(view) {
  currentView = view;
  stopListeners();
  if (view === "comunidade") renderCommunity();
  if (view === "conta") renderAccount();
}
document.addEventListener("bv:view", e => renderView(e.detail));

// ----- Comunidade: posts públicos -----
function postCard(id, p) {
  const photo = safePhoto(p.photo);
  const mine = user && p.uid === user.uid;
  return `<article class="card post">
    <div class="post-head">
      ${photo ? `<img class="avatar" src="${esc(photo)}" alt="">` : `<span class="avatar avatar-letter">${esc((p.name || "L")[0])}</span>`}
      <div><strong>${esc(p.name || "Leitor")}</strong>
      <div class="muted">${fmtDate(p.createdAt)}</div></div>
    </div>
    <h3>${esc(p.bookTitle)}</h3>
    <div class="muted">${esc(p.bookAuthor || "")}${p.rating ? ` · <span class="stars">${stars(p.rating)}</span>` : ""}</div>
    ${typeof p.image === "string" && p.image.startsWith("data:image/")
      ? `<img class="post-image" src="${esc(p.image)}" alt="Imagem da leitura" style="max-width:100%;border-radius:12px;margin:8px 0">` : ""}
    <p>${esc(p.text).replace(/\n/g, "<br>")}</p>
    ${mine ? `<button class="btn-ghost" data-del-post="${esc(id)}">Apagar meu post</button>` : ""}
  </article>`;
}

// Lê a imagem escolhida, reduz o tamanho e devolve pronta para
// salvar junto do post (sem precisar de outro serviço).
function readImage(file) {
  return new Promise(resolve => {
    if (!file || !file.size) return resolve("");
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const max = 1000;
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.8));
    };
    img.onerror = () => { URL.revokeObjectURL(url); resolve(""); };
    img.src = url;
  });
}

function renderCommunity() {
  if (!firebaseConfigured) {
    app().innerHTML = `<h2>Comunidade</h2>${notConfiguredHTML()}`;
    return;
  }
  app().innerHTML = `<h2>Comunidade</h2>
    <p class="muted">Experiências de leitura compartilhadas pelos leitores do BOOKVERSO.</p>
    <div id="share-area"></div>
    <div id="posts"><p class="muted">Carregando posts…</p></div>`;

  const share = document.getElementById("share-area");
  if (!user) {
    share.innerHTML = loginHTML("Entre para compartilhar sua experiência de leitura com outros leitores.");
    bindLogin();
  } else {
    share.innerHTML = `<form id="share-form" class="card">
      <h3>Compartilhar uma leitura</h3>
      <label>Título do livro</label>
      <input name="bookTitle" required maxlength="200" placeholder="Ex.: O Morro dos Ventos Uivantes">
      <label>Autor</label>
      <input name="bookAuthor" maxlength="120" placeholder="Ex.: Emily Brontë">
      <label>Nota (1 a 5)</label>
      <select name="rating">
        <option value="">Sem nota</option>
        ${[5, 4, 3, 2, 1].map(n => `<option value="${n}">${stars(n)} ${n}</option>`).join("")}
      </select>
      <label>Imagem (opcional): capa do livro, foto da leitura…</label>
      <input name="image" type="file" accept="image/*">
      <label>Sua experiência com o livro</label>
      <textarea name="text" required maxlength="2000" rows="4"
        placeholder="O que achou? O que ficou da leitura?"></textarea>
      <button class="btn-gold" type="submit">Publicar na comunidade</button>
    </form>`;
    document.getElementById("share-form").onsubmit = async e => {
      e.preventDefault();
      const f = new FormData(e.target);
      try {
        const image = await readImage(f.get("image"));
        await fb.addDoc(fb.collection(db, "posts"), {
          uid: user.uid,
          image,
          name: user.displayName || "Leitor",
          photo: user.photoURL || "",
          bookTitle: String(f.get("bookTitle")).trim(),
          bookAuthor: String(f.get("bookAuthor") || "").trim(),
          rating: Number(f.get("rating")) || null,
          text: String(f.get("text")).trim(),
          createdAt: fb.serverTimestamp()
        });
        e.target.reset();
      } catch (err) {
        alert("Não foi possível publicar agora. Tente de novo.");
        console.error(err);
      }
    };
  }

  if (!db) return;
  const q = fb.query(fb.collection(db, "posts"),
    fb.orderBy("createdAt", "desc"), fb.limit(50));
  unsubPosts = fb.onSnapshot(q, snap => {
    const el = document.getElementById("posts");
    if (!el) return;
    el.innerHTML = snap.empty
      ? `<p class="muted">Ainda não há posts. Seja o primeiro a compartilhar uma leitura!</p>`
      : snap.docs.map(d => postCard(d.id, d.data())).join("");
    el.querySelectorAll("[data-del-post]").forEach(btn =>
      btn.onclick = async () => {
        if (confirm("Apagar este post da comunidade?"))
          await fb.deleteDoc(fb.doc(db, "posts", btn.dataset.delPost));
      });
  }, err => {
    const el = document.getElementById("posts");
    if (el) el.innerHTML = `<p class="muted">Não foi possível carregar os posts agora.</p>`;
    console.error(err);
  });
}

// ----- Conta: minhas leituras -----
function myBookCard(id, b) {
  const pct = b.totalPages && b.currentPage
    ? Math.min(100, Math.round(b.currentPage / b.totalPages * 100)) : null;
  return `<article class="card">
    <h3>${esc(b.title)}</h3>
    <div class="muted">${esc(b.author || "Autor não registrado")} · ${STATUS[b.status] || esc(b.status)}
    ${b.rating ? ` · <span class="stars">${stars(b.rating)}</span>` : ""}
    ${b.finishedAt ? " · terminado em " + esc(b.finishedAt.split("-").reverse().join("/")) : ""}</div>
    ${pct != null && b.status === "lendo"
      ? `<div class="bar"><i style="width:${pct}%"></i></div><div class="muted">${pct}% · página ${b.currentPage || 0} de ${b.totalPages}</div>` : ""}
    ${b.notes ? `<p>${esc(b.notes)}</p>` : ""}
    <button class="btn-ghost" data-del-book="${esc(id)}">Apagar</button>
  </article>`;
}

function renderAccount() {
  if (!firebaseConfigured) {
    app().innerHTML = `<h2>Minhas leituras</h2>${notConfiguredHTML()}`;
    return;
  }
  if (!user) {
    app().innerHTML = `<h2>Minhas leituras</h2>` +
      loginHTML("Entre para registrar suas leituras e acessá-las de qualquer aparelho.");
    bindLogin();
    return;
  }
  const photo = safePhoto(user.photoURL);
  app().innerHTML = `<h2>Minhas leituras</h2>
    <section class="card post-head">
      ${photo ? `<img class="avatar big" src="${esc(photo)}" alt="">` : ""}
      <div><strong>${esc(user.displayName || "Leitor")}</strong>
      <div class="muted">${esc(user.email || "")}</div></div>
    </section>
    <form id="book-form" class="card">
      <h3>Registrar uma leitura</h3>
      <label>Título</label>
      <input name="title" required maxlength="200" placeholder="Título do livro">
      <label>Autor</label>
      <input name="author" maxlength="120" placeholder="Autor do livro">
      <label>Status</label>
      <select name="status">
        ${Object.entries(STATUS).map(([v, l]) => `<option value="${v}">${l}</option>`).join("")}
      </select>
      <label>Página atual</label>
      <input name="currentPage" type="number" min="0" placeholder="0">
      <label>Total de páginas</label>
      <input name="totalPages" type="number" min="0" placeholder="Ex.: 320">
      <label>Nota (1 a 5)</label>
      <select name="rating">
        <option value="">Sem nota</option>
        ${[5, 4, 3, 2, 1].map(n => `<option value="${n}">${stars(n)} ${n}</option>`).join("")}
      </select>
      <label>Estante</label>
      <input name="shelf" maxlength="60" list="shelf-list"
        placeholder="Ex.: 2027, Favoritos, Próximas leituras">
      <datalist id="shelf-list"></datalist>
      <p class="muted">Organize suas leituras em estantes separadas:
      por ano (2027, 2028…) ou do seu jeito. Se deixar em branco,
      entra na estante do ano de término, ou em "Próximas leituras".</p>
      <label>Data de término (se já leu)</label>
      <input name="finishedAt" type="date">
      <label>Anotações</label>
      <textarea name="notes" maxlength="2000" rows="3"
        placeholder="Suas anotações sobre o livro"></textarea>
      <button class="btn-gold" type="submit">Salvar leitura</button>
    </form>
    <h2>Suas leituras registradas</h2>
    <div id="my-books"><p class="muted">Carregando…</p></div>
    <button class="btn-gold" id="btn-community">Publicar na comunidade</button>
    <button class="btn-ghost" id="btn-logout">Sair da conta</button>
    <section class="card">
      <h3>Excluir minha conta</h3>
      <p class="muted">Se não quiser mais usar o BOOKVERSO, você pode
      excluir sua conta. Suas leituras registradas e seus posts na
      comunidade serão apagados junto. Isso não tem volta.</p>
      <button class="btn-ghost" id="btn-delete-account">Excluir minha conta</button>
    </section>`;

  document.getElementById("btn-logout").onclick = signOutUser;
  document.getElementById("btn-community").onclick =
    () => window.__bvSetView?.("comunidade");
  document.getElementById("btn-delete-account").onclick = deleteAccount;
  document.getElementById("book-form").onsubmit = async e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const now = fb.serverTimestamp();
    try {
      await fb.addDoc(fb.collection(db, "users", user.uid, "books"), {
        title: String(f.get("title")).trim(),
        author: String(f.get("author") || "").trim(),
        status: String(f.get("status")),
        currentPage: Number(f.get("currentPage")) || 0,
        totalPages: Number(f.get("totalPages")) || null,
        rating: Number(f.get("rating")) || null,
        finishedAt: String(f.get("finishedAt") || "") || null,
        shelf: String(f.get("shelf") || "").trim() ||
          (String(f.get("finishedAt") || "").slice(0, 4) || "Próximas leituras"),
        notes: String(f.get("notes") || "").trim(),
        createdAt: now,
        updatedAt: now
      });
      e.target.reset();
    } catch (err) {
      alert("Não foi possível salvar agora. Tente de novo.");
      console.error(err);
    }
  };

  const q = fb.query(fb.collection(db, "users", user.uid, "books"),
    fb.orderBy("updatedAt", "desc"), fb.limit(200));
  unsubBooks = fb.onSnapshot(q, snap => {
    const el = document.getElementById("my-books");
    if (!el) return;
    if (snap.empty) {
      el.innerHTML = `<p class="muted">Nenhuma leitura registrada ainda. Use o formulário acima para começar.</p>`;
    } else {
      const shelves = {};
      snap.docs.forEach(d => {
        const b = d.data();
        const name = b.shelf || (b.finishedAt ? b.finishedAt.slice(0, 4) : "Próximas leituras");
        (shelves[name] = shelves[name] || []).push([d.id, b]);
      });
      const names = Object.keys(shelves).sort((a, b) =>
        (parseInt(b) || 0) - (parseInt(a) || 0) || a.localeCompare(b));
      const dl = document.getElementById("shelf-list");
      if (dl) dl.innerHTML = names.map(n => `<option value="${esc(n)}">`).join("");
      el.innerHTML = names.map(n =>
        `<details open><summary>Estante ${esc(n)} · ${shelves[n].length} livros</summary>` +
        shelves[n].map(([id, b]) => myBookCard(id, b)).join("") + `</details>`).join("");
    }
    el.querySelectorAll("[data-del-book]").forEach(btn =>
      btn.onclick = async () => {
        if (confirm("Apagar esta leitura da sua conta?"))
          await fb.deleteDoc(fb.doc(db, "users", user.uid, "books", btn.dataset.delBook));
      });
  }, err => {
    const el = document.getElementById("my-books");
    if (el) el.innerHTML = `<p class="muted">Não foi possível carregar suas leituras agora.</p>`;
    console.error(err);
  });
}

updateAuthUI();
initFirebase();

// ----- Planos de leitura -----
// Plano de 2027 a partir dos livros do app + planos futuros que a
// pessoa cria e guarda neste aparelho (localStorage).
const MONTHS_PT = ["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];
const loadPlans = () => {
  try { return JSON.parse(localStorage.getItem("bookverso-planos") || "[]"); }
  catch (e) { return []; }
};
const savePlans = plans => localStorage.setItem("bookverso-planos", JSON.stringify(plans));
const loadExtras = () => {
  try { return JSON.parse(localStorage.getItem("bookverso-planos-extras") || "{}"); }
  catch (e) { return {}; }
};
const saveExtras = extras => localStorage.setItem("bookverso-planos-extras", JSON.stringify(extras));
const addBookForm = key => `<form class="card" data-add-extra="${key}">
  <h3>Adicionar livro a este plano</h3>
  <label>Título</label><input name="title" required maxlength="200" placeholder="Título do livro">
  <label>Autor</label><input name="author" maxlength="120" placeholder="Autor do livro">
  <label>Mês</label><select name="month"><option value="">Sem mês definido</option>
  ${MONTHS_PT.map((m, i) => `<option value="${i + 1}">${m}</option>`).join("")}</select>
  <button class="btn-gold" type="submit">Adicionar ao plano</button></form>`;
const extraCards = (extras, key) => (extras[key] || []).map((b, bi) =>
  `<article class="card"><h3>${esc(b.title)}</h3>
   <div class="muted">${esc(b.author || "Autor não registrado")}${b.month ? " · " + MONTHS_PT[b.month - 1] : ""}</div>
   <button class="btn-ghost" data-del-extra="${key}:${bi}">Tirar do plano</button></article>`).join("");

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
    }).join("") + extraCards(loadExtras(), "2027") + addBookForm("2027") + "</details>";

  // Planos já concluídos: os livros terminados de cada ano.
  for (let y = 2026; y >= 2010; y--) {
    const done = list.filter(b => b.status === "lido" && b.finishedYear === y);
    html += `<details><summary>Plano de leitura ${y} · concluído · ${done.length} livros</summary>` +
      (done.length ? done.map(card).join("")
        : `<p class="muted">Nenhum livro registrado neste ano.</p>`) +
      extraCards(loadExtras(), String(y)) + addBookForm(String(y)) + "</details>";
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

  app().querySelectorAll("[data-add-extra]").forEach(form =>
    form.onsubmit = e => {
      e.preventDefault();
      const f = new FormData(e.target);
      const extras = loadExtras();
      const key = form.dataset.addExtra;
      extras[key] = extras[key] || [];
      extras[key].push({ title: String(f.get("title")).trim(),
        author: String(f.get("author") || "").trim(),
        month: Number(f.get("month")) || null });
      saveExtras(extras); renderPlans();
    });
  app().querySelectorAll("[data-del-extra]").forEach(btn =>
    btn.onclick = () => {
      const [key, bi] = btn.dataset.delExtra.split(":");
      const extras = loadExtras();
      extras[key].splice(+bi, 1);
      saveExtras(extras); renderPlans();
    });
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
