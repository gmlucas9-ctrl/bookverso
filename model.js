export const STATUS = { lendo: "Lendo", "quero-ler": "Quero ler", lido: "Lido", pausado: "Pausado" };
export const MONTHS =
  "Janeiro Fevereiro Março Abril Maio Junho Julho Agosto Setembro Outubro Novembro Dezembro".split(" ");
export const normalize = (value) =>
  String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
export const uid = () => crypto.randomUUID();
export const empty = () => ({ books: [], plans: [] });
export const today = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};
export const displayDate = (value) => value?.split("-").reverse().join("/") || "";
export const yearOf = (book) => Number(book.finishedAt?.slice(0, 4)) || book.finishedYear || 0;
export const percent = (b) =>
  b.status === "lido"
    ? 100
    : b.totalPages
      ? Math.min(100, Math.round((100 * b.currentPage) / b.totalPages))
      : (b.progressPercent ?? null);
export const matches = (b, q) =>
  normalize([b.title, b.author, b.genre, b.shelf].join(" ")).includes(normalize(q));
export class UserError extends Error {}
export function check(ok, msg) {
  if (!ok) throw new UserError(msg);
}
export function field(value, size, required = false) {
  check(value == null || typeof value === "string", "Um campo de texto tem formato inválido.");
  const v = (value ?? "").trim();
  check(!required || v, "Preencha os campos obrigatórios, sem usar apenas espaços.");
  check(v.length <= size, "Um campo ultrapassou o limite de " + size + " caracteres.");
  return v;
}
function integer(v, max, min = 1) {
  if (v == null || v === "") return null;
  check(
    /^\d+$/.test(String(v)) && Number(v) >= min && Number(v) <= max,
    `Use um número inteiro entre ${min} e ${max}.`,
  );
  return Number(v);
}
function date(v) {
  if (!v) return null;
  const d = new Date(v + "T00:00:00Z");
  check(
    /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(d) && d.toISOString().slice(0, 10) === v,
    "Confira a data informada.",
  );
  return v;
}
function idOf(v) {
  const id = String(v ?? uid());
  check(
    /^[a-zA-Z0-9_-]{1,100}$/.test(id) && !/^__.*__$/.test(id),
    "Identificador de livro ou plano inválido.",
  );
  return id;
}
export function bookFrom(raw, previous = null, importing = false) {
  check(raw && typeof raw === "object", "Registro de livro inválido.");
  const status = raw.status ?? "quero-ler";
  check(Object.hasOwn(STATUS, status), "Situação de leitura inválida.");
  const totalPages = integer(raw.totalPages, 1000000);
  let currentPage = integer(raw.currentPage, 1000000, 0) ?? 0;
  check(
    !totalPages || currentPage <= totalPages,
    "A página atual não pode ultrapassar o total de páginas.",
  );
  const startedAt = date(raw.startedAt);
  let finishedAt = status === "lido" ? date(raw.finishedAt) : null;
  let finishedYear = finishedAt
    ? Number(finishedAt.slice(0, 4))
    : status === "lido"
      ? integer(raw.finishedYear, 9999, 1000)
      : null;
  if (!importing && status === "lido" && !finishedYear && previous?.status !== "lido") {
    finishedAt = today();
    finishedYear = yearOf({ finishedAt });
  }
  check(
    !startedAt || !finishedAt || startedAt <= finishedAt,
    "O término deve ser no mesmo dia do início ou depois.",
  );
  check(
    !startedAt || !finishedYear || Number(startedAt.slice(0, 4)) <= finishedYear,
    "O ano de término é anterior ao início.",
  );
  if (!importing)
    check(
      (!startedAt || startedAt <= today()) && (!finishedAt || finishedAt <= today()),
      "Use datas até hoje. Para leituras futuras, crie um plano.",
    );
  if (status === "lido" && totalPages) currentPage = totalPages;
  const now = new Date().toISOString();
  const result = {
    id: idOf(previous?.id ?? raw.id),
    title: field(raw.title, 240, true),
    author: field(raw.author, 200),
    status,
    totalPages,
    currentPage,
    startedAt,
    finishedAt,
    finishedYear,
    rating: integer(raw.rating, 5),
    notes: field(raw.notes, 5000),
    genre: field(raw.genre, 80),
    shelf: field(raw.shelf, 80),
    createdAt: previous?.createdAt || (importing && field(raw.createdAt, 40)) || now,
    updatedAt: (importing && field(raw.updatedAt, 40)) || now,
  };
  result.progressPercent = percent({
    ...result,
    progressPercent: importing ? integer(raw.progressPercent, 100, 0) : null,
  });
  for (const key of ["instagramDate", "instagramStatus", "youtubeDate", "youtubeStatus"]) {
    const source = importing ? raw : previous;
    if (source && Object.hasOwn(source, key))
      result[key] = field(source[key], 100) || (key.endsWith("Status") ? "nao-planejado" : null);
  }
  return result;
}
export function makePlan(name, year, id = uid()) {
  return { name: field(name, 80, true), year: integer(year, 9999, 1000), id: idOf(id), items: [] };
}
export function planItem(bookId, month) {
  return { bookId: idOf(bookId), month: integer(month, 12) };
}
export function readLibrary(input, legacyPlans = [], extras = {}) {
  const legacy = Array.isArray(input);
  const rows = legacy ? input : input?.books;
  check(
    Array.isArray(rows) && rows.length <= 10000,
    "Selecione um JSON de estante do Bookverso com até 10 mil livros.",
  );
  const books = rows.map((b) => bookFrom(b, null, true));
  const ids = new Set(books.map((b) => b.id));
  check(ids.size === books.length, "Há livros com identificadores repetidos no arquivo.");
  const plans = [];
  const append = (plan, b) => {
    const book = bookFrom({ ...b, status: "quero-ler", id: uid() }, null, true);
    books.push(book);
    plan.items.push(planItem(book.id, b.month));
  };
  if (legacy) {
    const yearly = (y) => {
      const id = "ano-" + y;
      let plan = plans.find((p) => p.id === id);
      if (!plan) {
        plan = makePlan("Plano " + y, y, id);
        plans.push(plan);
      }
      return plan;
    };
    rows
      .map((b, i) => ({ ...b, id: books[i].id }))
      .filter((b) => b.plannedYear)
      .sort((a, b) => a.plannedOrder - b.plannedOrder)
      .forEach((b) => yearly(b.plannedYear).items.push(planItem(b.id, b.plannedMonth)));
    for (const [y, list] of Object.entries(extras)) for (const book of list) append(yearly(y), book);
    for (const p of legacyPlans) {
      const plan = makePlan(p.name, p.year);
      plans.push(plan);
      for (const b of p.books) append(plan, b);
    }
  } else {
    check(input.version === 4 && Array.isArray(input.plans), "Formato de backup incompatível.");
    for (const p of input.plans) {
      const plan = makePlan(p.name, p.year, p.id);
      check(Array.isArray(p.items), "Plano inválido.");
      const used = new Set();
      for (const item of p.items) {
        const ref = planItem(item.bookId, item.month);
        check(
          ids.has(ref.bookId) && !used.has(ref.bookId),
          "O plano referencia um livro ausente ou repetido.",
        );
        plan.items.push(ref);
        used.add(ref.bookId);
      }
      plans.push(plan);
    }
  }
  check(
    new Set(plans.map((p) => p.id)).size === plans.length,
    "Há planos com identificadores repetidos.",
  );
  return { books, plans };
}
export const serialize = (lib) => JSON.stringify({ version: 4, books: lib.books, plans: lib.plans });
// O destino é uma proteção contra enganos na importação. O Firestore autoriza pelo UID.
export function importForAccount(input, user) {
  if (input?.bookversoRecovery !== undefined) {
    check(input.bookversoRecovery === 1, "Versão de recuperação não reconhecida.");
    check(
      user?.uid && user.email,
      "Este arquivo é privado. Entre na sua conta e escolha Estante da conta antes de importar.",
    );
    const destination = field(input.destination, 254, true).toLowerCase();
    check(
      user.email.trim().toLowerCase() === destination,
      "A conta aberta não corresponde ao destino do backup. Troque de conta e tente de novo.",
    );
    return readLibrary(input.library);
  }
  return readLibrary(input);
}

// Uma leitura pode ter um ID numérico no arquivo antigo e outro ID no Firestore.
// Reserve primeiro os vínculos diretos para preservar as releituras no mesmo ano.
const bookKey = (b) => JSON.stringify([normalize(b.title), normalize(b.author)]);
const readingKey = (b) => JSON.stringify([bookKey(b), b.finishedAt || yearOf(b) || ""]);
export function mergeLibrary(current, incoming) {
  const books = [...current.books],
    plans = [...current.plans];
  const seen = new Map(books.map((b) => [b.id, b]));
  const references = new Map(),
    used = new Set(),
    matchesByReading = new Map();
  for (const book of incoming.books) {
    const prior = seen.get(book.id);
    if (prior && bookKey(prior) === bookKey(book)) {
      references.set(book.id, prior.id);
      used.add(prior.id);
    }
  }
  for (const prior of current.books) {
    if (used.has(prior.id) || !prior.author) continue;
    const key = readingKey(prior);
    if (!matchesByReading.has(key)) matchesByReading.set(key, []);
    matchesByReading.get(key).push(prior.id);
  }
  for (const incomingBook of incoming.books) {
    if (references.has(incomingBook.id)) continue;
    const match = matchesByReading.get(readingKey(incomingBook))?.pop();
    if (match) {
      references.set(incomingBook.id, match);
      continue;
    }
    const book = seen.has(incomingBook.id) ? { ...incomingBook, id: uid() } : incomingBook;
    seen.set(book.id, book);
    books.push(book);
    references.set(incomingBook.id, book.id);
  }
  for (const plan of incoming.plans) {
    const index = plans.findIndex((p) => p.id === plan.id);
    const base = index < 0 ? { ...plan, items: [] } : plans[index];
    const planned = new Set(base.items.map((i) => i.bookId));
    const additions = plan.items
      .map((i) => ({ ...i, bookId: references.get(i.bookId) }))
      .filter((i) => !planned.has(i.bookId));
    if (index < 0) plans.push({ ...base, items: additions });
    else if (additions.length) plans[index] = { ...base, items: [...base.items, ...additions] };
  }
  return { books, plans };
}
export function withoutBook(lib, id) {
  return {
    books: lib.books.filter((b) => b.id !== id),
    plans: lib.plans.map((p) => ({ ...p, items: p.items.filter((i) => i.bookId !== id) })),
  };
}
export function putBook(lib, book) {
  return { ...lib, books: [book, ...lib.books.filter((b) => b.id !== book.id)] };
}
export function assign(lib, planId, bookId, month, remove = false) {
  check(
    lib.books.some((b) => b.id === bookId) && lib.plans.some((p) => p.id === planId),
    "O livro ou o plano mudou. Abra novamente.",
  );
  return {
    ...lib,
    plans: lib.plans.map((p) => {
      if (p.id !== planId) return p;
      const items = p.items.filter((i) => i.bookId !== bookId);
      if (!remove) items.push(planItem(bookId, month));
      return { ...p, items };
    }),
  };
}
export const storageKey = (path) => "bookverso.v4:" + new URL(".", path).pathname;
export function localStore(storage, key) {
  let last = null;
  return {
    read() {
      last = storage.getItem(key);
      return last === null ? empty() : readLibrary(JSON.parse(last));
    },
    write(lib) {
      check(
        storage.getItem(key) === last,
        "A estante mudou em outra aba. Recarregue a página antes de salvar.",
      );
      const next = serialize(lib);
      storage.setItem(key, next);
      last = next;
    },
  };
}
