import test from "node:test";
import assert from "node:assert/strict";
import * as m from "../public/model.js";
test("páginas, anos e datas", () => {
  assert.throws(() => m.bookFrom({ title: " ", author: "N" }));
  assert.throws(() => m.bookFrom({ title: "X", status: "lendo", currentPage: 101, totalPages: 100 }));
  assert.throws(() => m.bookFrom({ title: "X", status: "lendo", currentPage: -1 }));
  assert.throws(() => m.bookFrom({ title: "X", status: "lido", startedAt: "2024-02-30" }));
  assert.throws(() =>
    m.bookFrom({ title: "X", status: "lido", startedAt: "2024-03-03", finishedAt: "2024-03-02" }),
  );
  const b = m.bookFrom({
    title: "O título",
    author: "Márcia",
    status: "lendo",
    currentPage: 12,
    totalPages: 40,
  });
  assert.equal(m.percent(b), 30);
  assert.equal(m.matches(b, "marcia"), true);
  const done = m.bookFrom({ ...b, status: "lido" }, b);
  assert.equal(done.currentPage, 40);
  assert.equal(done.finishedAt, m.today());
  assert.equal(m.bookFrom({ ...done, status: "pausado" }, done).finishedAt, null);
});
test("versão anterior, planos, ano sem mês, reimportação e backup", () => {
  const original = [
    { id: 1, title: "Livro antigo", finishedYear: 2011, status: "lido", notes: "lembrete" },
    {
      id: 2,
      title: "Novo",
      plannedMonth: 6,
      plannedYear: 2027,
      status: "lendo",
      currentPage: 4,
      totalPages: 11,
    },
  ];
  const lib = m.readLibrary(
    original,
    [{ name: "Plano futuro", year: "2028", books: [{ title: "Livro futuro" }] }],
    { 2027: [{ title: "Extra", month: 3 }] },
  );
  assert.equal(lib.plans[0].items.length, 2);
  assert.equal(lib.books.length, 4);
  assert.equal(lib.plans.length, 2);
  assert.equal(lib.books[0].finishedYear, 2011);
  assert.equal(lib.books[0].finishedAt, null);
  assert.equal(m.mergeLibrary(lib, lib).books.length, 4);
  assert.deepEqual(m.readLibrary(JSON.parse(m.serialize(lib))), lib);
  const updated = m.assign(lib, "ano-2027", "2", 5);
  assert.equal(updated.plans[0].items.at(-1).month, 5);
  assert.ok(!m.withoutBook(updated, "2").plans[0].items.some((i) => i.bookId === "2"));
  assert.throws(() => m.readLibrary({ books: [], plans: lib.plans, version: 4 }));
  assert.throws(() => m.readLibrary([{ title: "X", id: '" onload="1' }]));
});
test("armazenamento isolado por endereço e proteção contra sobrescrita", () => {
  assert.notEqual(m.storageKey("https://x.github.io/a/"), m.storageKey("https://x.github.io/b/"));
  const memory = new Map(),
    storage = { getItem: (k) => memory.get(k) ?? null, setItem: (k, v) => memory.set(k, v) };
  const a = m.localStore(storage, "a"),
    b = m.localStore(storage, "a");
  a.read();
  b.read();
  a.write(m.readLibrary([{ id: 1, title: "X" }]));
  assert.throws(() => b.write(m.empty()));
  assert.equal(b.read().books.length, 1);
});

test("a recuperação direcionada exige a conta indicada e rejeita modo local e outro e-mail", () => {
  const target = { uid: "a", email: "leitor@example.org" };
  const pack = {
    bookversoRecovery: 1,
    destination: "Leitor@Example.org",
    library: [{ id: 1, title: "Livro" }],
  };
  assert.throws(() => m.importForAccount(pack, null), /privado/);
  assert.throws(() => m.importForAccount(pack, { uid: "b", email: "outro@example.org" }), /destino/);
  assert.equal(m.importForAccount(pack, target).books.length, 1);
  assert.equal(m.importForAccount(pack.library, null).books.length, 1);
});
test("repetir uma importação preserva releituras, progresso, notas e meses alterados", () => {
  const old = m.readLibrary([
    {
      id: "a",
      title: "Mar",
      author: "B",
      currentPage: 32,
      status: "lendo",
      notes: "lembrete",
      plannedYear: 2027,
      plannedMonth: 4,
    },
    { id: 6, title: "Outra obra" },
  ]);
  const pack = m.readLibrary([
    { id: 1, title: "Mar", author: "B", plannedYear: 2027, plannedMonth: 3 },
    { id: 2, title: "Mar", author: "B", status: "lido", finishedAt: "2020-01-11", plannedYear: 2027 },
    { id: 6, title: "Colisão", author: "B" },
  ]);
  const result = m.mergeLibrary(old, pack);
  assert.equal(result.books.length, 4);
  assert.equal(result.books[0].notes, "lembrete");
  assert.equal(result.books[0].currentPage, 32);
  assert.equal(result.plans[0].items.length, 2);
  assert.equal(result.plans[0].items[0].month, 4);
  assert.deepEqual(m.mergeLibrary(result, pack), result);
});
