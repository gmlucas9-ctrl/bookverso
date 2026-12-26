import test, { before, after } from "node:test";
import { readFile } from "node:fs/promises";
import { initializeTestEnvironment, assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  writeBatch,
  getDocs,
  collection,
} from "firebase/firestore";
import { bookFrom, readLibrary } from "../public/model.js";
import assert from "node:assert/strict";
let env, a, b, visitor;
before(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-bookverso",
    firestore: { host: "127.0.0.1", port: 8811, rules: await readFile("firestore.rules", "utf8") },
  });
  await env.clearFirestore();
  a = env.authenticatedContext("alice").firestore();
  b = env.authenticatedContext("bob").firestore();
  visitor = env.unauthenticatedContext().firestore();
});
after(async () => {
  await env?.cleanup();
});
const asPayload = (book) => {
  const { id, createdAt, updatedAt, ...values } = book;
  return {
    ...values,
    originalCreatedAt: createdAt,
    originalUpdatedAt: updatedAt,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
};
const book = () =>
  asPayload(
    bookFrom({
      title: "Teste",
      author: "Autor",
      status: "lido",
      totalPages: 50,
      startedAt: "2024-01-20",
      finishedAt: "2024-05-10",
    }),
  );
test("leitura e planos ficam restritos ao titular", async () => {
  const path = "users/alice/books/one";
  await assertSucceeds(setDoc(doc(a, path), book()));
  await assertSucceeds(getDoc(doc(a, path)));
  await assertSucceeds(updateDoc(doc(a, path), { rating: 4, updatedAt: serverTimestamp() }));
  await assertFails(getDoc(doc(b, path)));
  await assertFails(getDoc(doc(visitor, path)));
  await assertFails(deleteDoc(doc(b, path)));
  await assertFails(setDoc(doc(b, path), book()));
  await assertFails(updateDoc(doc(a, path), { rating: 7, updatedAt: serverTimestamp() }));
  await assertFails(updateDoc(doc(a, path), { currentPage: 51, updatedAt: serverTimestamp() }));
  await assertFails(setDoc(doc(a, "users/alice/other/one"), book()));
  await assertSucceeds(deleteDoc(doc(a, path)));
  const meta = "users/alice/settings/library";
  await assertSucceeds(
    setDoc(doc(a, meta), { plans: "[]", revision: "r1", updatedAt: serverTimestamp() }),
  );
  await assertFails(getDoc(doc(b, meta)));
  await assertFails(deleteDoc(doc(visitor, meta)));
});
test("publicações têm leitura pública, formato limitado e autoria imutável", async () => {
  const p = {
    name: "Leitor",
    uid: "alice",
    type: "resenha",
    bookTitle: "Meu livro",
    bookAuthor: "",
    photo: "",
    rating: 5,
    text: "Boa leitura",
    image: "",
    createdAt: serverTimestamp(),
  };
  const path = "posts/test";
  await assertFails(setDoc(doc(visitor, path), p));
  await assertFails(setDoc(doc(b, path), p));
  await assertFails(setDoc(doc(a, path), { ...p, text: "   " }));
  await assertFails(setDoc(doc(a, path), { ...p, notes: "rascunho" }));
  await assertFails(setDoc(doc(a, path), { ...p, image: "data:text/html,bad" }));
  await assertSucceeds(setDoc(doc(a, path), p));
  await assertSucceeds(getDoc(doc(visitor, path)));
  await assertFails(updateDoc(doc(a, path), { uid: "bob" }));
  await assertFails(deleteDoc(doc(b, path)));
  await assertSucceeds(deleteDoc(doc(a, path)));
  const { bookTitle, bookAuthor, ...rest } = p;
  await assertSucceeds(
    setDoc(doc(a, path), {
      ...rest,
      title: bookTitle,
      author: bookAuthor,
      type: "recomendacao",
      image: "data:image/jpeg;base64,AA==",
    }),
  );
});
test("importação em lote e leitura da coleção completa", async () => {
  const lib = process.env.BOOKVERSO_FIXTURE
    ? readLibrary(JSON.parse(await readFile(process.env.BOOKVERSO_FIXTURE)))
    : readLibrary(
        Array.from({ length: 349 }, (_, i) => ({
          title: "Livro " + i,
          id: i + 1,
          status: "lido",
          finishedYear: 2024,
        })),
      );
  const batch = writeBatch(a);
  for (const book of lib.books) batch.set(doc(a, "users/alice/books/" + book.id), asPayload(book));
  batch.set(doc(a, "users/alice/settings/library"), {
    plans: JSON.stringify(lib.plans),
    revision: "r2",
    updatedAt: serverTimestamp(),
  });
  await assertSucceeds(batch.commit());
  assert.equal((await getDocs(collection(a, "users/alice/books"))).size, lib.books.length);
});
