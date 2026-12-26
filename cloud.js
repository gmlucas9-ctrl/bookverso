import { firebaseConfig, firebaseConfigured } from "./firebase-config.js";
import { check, field, readLibrary, UserError, uid } from "./model.js";
let fb, auth, db, opening;
export const configured = firebaseConfigured;
export async function connect(changed) {
  check(configured, "A conexão com o Firebase ainda não foi configurada.");
  if (!opening)
    opening = (async () => {
      fb = await import("./assets/firebase.js");
      const instance = fb.initializeApp(
        firebaseConfig,
        "bookverso-" + new URL(".", location.href).pathname,
      );
      auth = fb.getAuth(instance);
      auth.languageCode = "pt";
      db = fb.getFirestore(instance);
      await new Promise((resolve, reject) => {
        fb.onAuthStateChanged(
          auth,
          (user) => {
            changed(user);
            resolve();
          },
          reject,
        );
      });
    })().catch((error) => {
      opening = null;
      throw error;
    });
  return opening;
}
function online() {
  check(navigator.onLine, "Sem conexão. Reconecte-se para usar a conta.");
}
export async function login(mode, { name, email, password }) {
  if (mode !== "logout") online();
  check(auth, "Aguarde a conexão com a conta.");
  if (mode === "google") return fb.signInWithPopup(auth, new fb.GoogleAuthProvider());
  if (mode === "logout") return fb.signOut(auth);
  if (mode === "recover") return fb.sendPasswordResetEmail(auth, email.trim());
  if (mode === "signup") {
    const displayName = field(name, 80, true);
    const cred = await fb.createUserWithEmailAndPassword(auth, email.trim(), password);
    try {
      await fb.updateProfile(cred.user, { displayName });
    } catch {
      throw new UserError("Conta criada. Não foi possível salvar seu nome agora.");
    }
    return;
  }
  await fb.signInWithEmailAndPassword(auth, email.trim(), password);
}
const account = (user) => {
  online();
  check(user && auth.currentUser?.uid === user.uid, "A conta mudou. Entre de novo para continuar.");
  return {
    books: fb.collection(db, "users", user.uid, "books"),
    meta: fb.doc(db, "users", user.uid, "settings", "library"),
  };
};
const asDate = (v) => v?.toDate?.().toISOString() || (typeof v === "string" ? v : null);
export async function fetchLibrary(user) {
  const { meta, books } = account(user);
  // Não misture a revisão de uma sessão com as leituras de outra.
  const head = await fb.getDocFromServer(meta);
  const docs = await fb.getDocsFromServer(books);
  account(user);
  const after = await fb.getDocFromServer(meta);
  check(
    (head.data()?.revision ?? null) === (after.data()?.revision ?? null),
    "A estante mudou durante a leitura. Tente novamente para abrir a versão mais recente.",
  );
  const rows = docs.docs
    .map((doc) => {
      const b = doc.data();
      return {
        ...b,
        id: doc.id,
        createdAt: asDate(b.originalCreatedAt ?? b.createdAt),
        updatedAt: asDate(b.originalUpdatedAt ?? b.updatedAt),
      };
    })
    .sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
  const plans = JSON.parse(head.data()?.plans || "[]");
  return {
    lib: readLibrary({ version: 4, books: rows, plans }),
    revision: head.data()?.revision || null,
  };
}
export function watchLibrary(user, notify, onError) {
  const { meta } = account(user);
  return fb.onSnapshot(
    meta,
    (s) => {
      if (!s.metadata.hasPendingWrites && !s.metadata.fromCache) notify(s.data()?.revision || null);
    },
    onError,
  );
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
export async function saveLibrary(user, old, next, revision) {
  const { meta, books } = account(user);
  const before = new Map(old.books.map((b) => [b.id, b]));
  const write = next.books.filter((b) => !same(before.get(b.id), b));
  const after = new Set(next.books.map((b) => b.id));
  const remove = old.books.filter((b) => !after.has(b.id));
  const plans = JSON.stringify(next.plans);
  check(
    write.length + remove.length <= 450,
    "Salve até 450 alterações por vez na conta. A estante local aceita arquivos maiores.",
  );
  check(
    new Blob([plans]).size <= 500000,
    "Os planos excedem o espaço de sincronização. Exporte uma cópia e reduza o número de itens.",
  );
  const newRevision = uid();
  await fb.runTransaction(db, async (tx) => {
    account(user);
    const head = await tx.get(meta);
    check(
      (head.data()?.revision || null) === revision,
      "A estante mudou em outro dispositivo. Atualize a página antes de editar novamente.",
    );
    for (const book of write) {
      const { id, createdAt, updatedAt, ...values } = book;
      const ref = fb.doc(books, id);
      const payload = {
        ...values,
        originalCreatedAt: createdAt,
        originalUpdatedAt: updatedAt,
        updatedAt: fb.serverTimestamp(),
      };
      if (before.has(id)) tx.update(ref, payload);
      else tx.set(ref, { ...payload, createdAt: fb.serverTimestamp() });
    }
    for (const book of remove) tx.delete(fb.doc(books, book.id));
    tx.set(meta, { plans, revision: newRevision, updatedAt: fb.serverTimestamp() });
  });
  return newRevision;
}
export function watchPosts(count, show, fail) {
  online();
  const query = fb.query(
    fb.collection(db, "posts"),
    fb.orderBy("createdAt", "desc"),
    fb.limit(count + 1),
  );
  return fb.onSnapshot(
    query,
    (s) => {
      if (s.metadata.fromCache && s.empty) return;
      show(
        s.docs
          .slice(0, count)
          .map((d) => ({ ...d.data(), id: d.id, createdAt: asDate(d.data().createdAt) })),
        s.size > count,
      );
    },
    fail,
  );
}
export async function publish(user, id, values, image) {
  account(user);
  const recommendation = values.type === "recomendacao";
  const title = field(values.title, 240, true),
    author = field(values.author, 200);
  const post = {
    uid: user.uid,
    name: (user.displayName || "Leitor").slice(0, 80),
    photo: user.photoURL || "",
    text: field(values.text, 2000, true),
    createdAt: fb.serverTimestamp(),
    rating: Number(values.rating) || null,
    image,
    ...(recommendation
      ? { type: "recomendacao", title, author }
      : { type: "resenha", bookTitle: title, bookAuthor: author }),
  };
  await fb.setDoc(fb.doc(db, "posts", id), post);
}
export async function removePost(user, id) {
  account(user);
  await fb.deleteDoc(fb.doc(db, "posts", id));
}
export function usesGoogle(user) {
  return user.providerData.some((p) => p.providerId === "google.com");
}
export async function deleteAccount(user, password) {
  const { books, meta } = account(user);
  if (usesGoogle(user)) await fb.reauthenticateWithPopup(user, new fb.GoogleAuthProvider());
  else
    await fb.reauthenticateWithCredential(user, fb.EmailAuthProvider.credential(user.email, password));
  const posts = fb.query(fb.collection(db, "posts"), fb.where("uid", "==", user.uid));
  let started = false;
  try {
    for (const coll of [books, posts]) {
      for (;;) {
        const page = await fb.getDocsFromServer(fb.query(coll, fb.limit(200)));
        if (page.empty) break;
        const batch = fb.writeBatch(db);
        page.docs.forEach((d) => batch.delete(d.ref));
        started = true;
        await batch.commit();
      }
    }
    started = true;
    await fb.deleteDoc(meta);
    await fb.deleteUser(user);
  } catch (error) {
    if (started)
      throw new UserError(
        "Exclusão interrompida. Parte dos dados pode já ter sido removida. Reconecte-se e repita para concluir.",
      );
    throw error;
  }
}
export function message(error) {
  if (error instanceof UserError) return error.message;
  if (!navigator.onLine) return "Sem conexão. Verifique a rede e tente novamente.";
  const code = error?.code;
  if (
    [
      "auth/wrong-password",
      "auth/user-not-found",
      "auth/invalid-credential",
      "auth/invalid-email",
    ].includes(code)
  )
    return "Confira o e-mail e a senha e tente de novo.";
  return (
    {
      "auth/popup-closed-by-user": "Entrada cancelada. Você pode tentar novamente.",
      "auth/popup-blocked": "Permita janelas pop-up ou entre com e-mail e senha.",
      "auth/email-already-in-use": "Este e-mail já está cadastrado. Entre ou recupere a senha.",
      "auth/weak-password": "Escolha uma senha mais forte.",
      "auth/operation-not-allowed": "Este método de entrada ainda não está ativo no Firebase.",
      "auth/unauthorized-domain":
        "O endereço deste site precisa ser autorizado no Firebase Authentication.",
      "auth/too-many-requests": "Muitas tentativas. Aguarde alguns minutos e tente novamente.",
      "auth/network-request-failed": "Não foi possível acessar a conta. Verifique a conexão.",
      "permission-denied": "Acesso negado pelo Firestore. Verifique a conta e as regras do projeto.",
      unavailable: "Servidor indisponível. Tente de novo em instantes.",
    }[code] ||
    (error?.name === "QuotaExceededError"
      ? "Espaço local insuficiente. Exporte uma cópia da estante."
      : "Não foi possível concluir a operação. Confira a conexão e tente novamente.")
  );
}
