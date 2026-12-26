import { chromium } from "playwright-core";
import { build } from "esbuild";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { server } from "../scripts/serve.mjs";
const http = server(4199),
  root = "http://127.0.0.1:4199/bookverso/";
const browser = await chromium.launch({ channel: process.env.CHANNEL || "msedge", headless: true });
const errors = [];
const fixture = process.env.BOOKVERSO_FIXTURE
  ? await readFile(process.env.BOOKVERSO_FIXTURE)
  : Buffer.from(
      JSON.stringify(
        Array.from({ length: 349 }, (_, i) => ({
          id: i + 1,
          title: i ? "Livro " + i : "Havia Gigantes na Terra",
          author: "Autor",
          status: i < 5 ? "lendo" : i < 35 ? "quero-ler" : "lido",
          finishedYear: i >= 35 ? 2024 : null,
          plannedYear: i < 35 ? 2027 : null,
          plannedMonth: (i % 12) + 1,
          totalPages: i ? null : 353,
          currentPage: i ? 0 : 51,
          updatedAt: new Date(Date.UTC(2025, 0, 1) - i * 1000).toISOString(),
        })),
      ),
    );
const file = { name: "estante.json", mimeType: "application/json", buffer: fixture };
const click = (page, selector) => page.locator(selector).first().click();
const button = (page, action) => click(page, '[data-do="' + action + '"]');
const navigate = (page, view) => click(page, 'nav a[href="#' + view + '"]');
const submit = (page) => click(page, "dialog[open] [type=submit]");
const field = (page, name, value) => page.locator('dialog[open] [name="' + name + '"]').fill(value);
const open = async (cloud = false) => {
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    serviceWorkers: cloud ? "block" : "allow",
  });
  await ctx.route("https://**", (r) => r.abort());
  const page = await ctx.newPage();
  page.setDefaultTimeout(6500);
  page.on("pageerror", (e) => errors.push(e.message));
  if (cloud) {
    // Apenas no teste, conecta o SDK aos emuladores sem modificar os arquivos públicos.
    const source =
      (await readFile("scripts/firebase.js", "utf8"))
        .replace("getAuth,", "")
        .replace("getFirestore,", "") +
      `import {getAuth as auth,connectAuthEmulator} from 'firebase/auth';
    import {getFirestore as db,connectFirestoreEmulator} from 'firebase/firestore';
    export function getAuth(a){const instance=auth(a);connectAuthEmulator(instance,"http://127.0.0.1:9099",{disableWarnings:true});return instance}
    export function getFirestore(a){const instance=db(a);connectFirestoreEmulator(instance,'127.0.0.1',8811);return instance}`;
    const bundle = await build({
      stdin: { contents: source, resolveDir: process.cwd() },
      format: "esm",
      bundle: true,
      write: false,
    });
    await ctx.route("**/assets/firebase.js", (r) =>
      r.fulfill({ contentType: "text/javascript", body: bundle.outputFiles[0].text }),
    );
    await ctx.route("**/firebase-config.js", (r) =>
      r.fulfill({
        contentType: "text/javascript",
        body: 'export const firebaseConfigured=true,firebaseConfig={apiKey:"demo",projectId:"demo-bookverso",authDomain:"localhost",appId:"demo"};',
      }),
    );
  }
  await page.goto(root);
  await page.waitForSelector(".spot");
  return page;
};
async function importBooks(p, payload = file) {
  await button(p, "import");
  await p.setInputFiles("#import-file", payload);
  await p.waitForSelector("#confirm");
  await submit(p);
  await p.waitForSelector(".stats", { timeout: 30000 });
  assert.equal(await p.locator(".stats b").first().textContent(), "349");
}
try {
  const p = await open();
  for (const width of [320, 360, 390, 560, 600, 768, 820, 910, 1024, 1366]) {
    await p.setViewportSize({ width, height: 812 });
    assert.equal(
      await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      true,
      "Largura " + width,
    );
  }
  await button(p, "slide");
  await p.waitForSelector("h1:has-text('Moby Dick')");
  await button(p, "import");
  await p.setInputFiles("#import-file", { ...file, buffer: Buffer.from('{"bad":true}') });
  await p.waitForSelector(".alert:visible");
  await p.keyboard.press("Escape");
  await importBooks(p);
  await button(p, "progress");
  await field(p, "currentPage", "400");
  await submit(p);
  assert.match(await p.locator(".alert:visible").textContent(), /ultrapassar/);
  await field(p, "currentPage", "112");
  await submit(p);
  await p.waitForSelector(".spot:has-text('112 de 353')");
  await p.reload();
  await p.waitForSelector(".spot:has-text('112 de 353')");
  await navigate(p, "estante");
  await p.fill("#q", "gigantes na terra");
  await p.waitForSelector(".tile");
  await p.selectOption("#filter", "lendo");
  assert.equal(await p.locator(".tile").count(), 1);
  await click(p, "[data-do=layout][data-id=list]");
  await p.locator(".list-main").click();
  await field(p, "notes", "Anotação privada de teste");
  await p.selectOption("#editor [name=status]", "lido");
  await submit(p);
  await navigate(p, "historico");
  await p.waitForSelector(".listrow:has-text('Havia Gigantes')");
  await navigate(p, "planos");
  await p.waitForSelector(".plan-menu:has-text('35')");
  await button(p, "new-plan");
  await field(p, "name", "Plano temporário");
  await submit(p);
  await button(p, "schedule");
  await field(p, "title", "Árvore de teste");
  await p.selectOption("select[name=month]", "4");
  await submit(p);
  await p.waitForSelector("h2:has-text('Abril')");
  await button(p, "move");
  await p.selectOption("select[name=month]", "12");
  await submit(p);
  await p.waitForSelector("h2:has-text('Dezembro')");
  await button(p, "move");
  await button(p, "unschedule");
  await p.waitForSelector(".blank");
  await button(p, "remove-plan");
  await submit(p);
  await button(p, "search");
  await p.fill("#search-input", "arvore de teste");
  await click(p, ".match");
  await button(p, "remove");
  await submit(p);
  await navigate(p, "estante");
  const download = p.waitForEvent("download");
  await button(p, "export");
  const backup = JSON.parse(await readFile(await (await download).path(), "utf8"));
  assert.equal(backup.books.length, 349);
  assert.ok(backup.books.some((b) => b.notes === "Anotação privada de teste"));
  await navigate(p, "inicio");
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await p.context().setOffline(true);
  await p.reload();
  await p.waitForSelector(".stats");
  await navigate(p, "comunidade");
  await p.waitForSelector("#posts .blank");
  await navigate(p, "inicio");
  await p.waitForSelector(".stats");
  await p.context().close();
  console.log(
    "OK · telas, importação, erros, edição, persistência, histórico, planos, busca, exclusão, backup e PWA offline",
  );
  if (process.env.TEST_CLOUD === "1") {
    const a = await open(true);
    a.on("console", (msg) => {
      if (msg.type() === "error") console.log(msg.text().slice(0, 100));
    });
    const email = "leitor" + Date.now() + "@example.org",
      password = crypto.randomUUID();
    await button(a, "auth");
    await click(a, "[data-id=signup]");
    await field(a, "name", "Teste");
    await field(a, "email", email);
    await field(a, "password", password);
    await submit(a);
    await a.waitForSelector("footer:has-text('Estante da conta')");
    const targeted = (destination) => ({
      ...file,
      buffer: Buffer.from(
        JSON.stringify({ bookversoRecovery: 1, destination, library: JSON.parse(fixture) }),
      ),
    });
    await button(a, "import");
    await a.setInputFiles("#import-file", targeted("outra@example.org"));
    await a.waitForSelector(".alert:has-text('destino')");
    await a.keyboard.press("Escape");
    await importBooks(a, targeted(email));
    await a.reload();
    await a.waitForSelector(".stats", { timeout: 20000 });
    assert.match(await a.locator(".spot h1").textContent(), /Havia Gigantes/);
    await button(a, "progress");
    await field(a, "currentPage", "58");
    await submit(a);
    await a.waitForSelector(".spot:has-text('58 de 353')");
    await navigate(a, "comunidade");
    await button(a, "share");
    await field(a, "title", "Livro de teste");
    await field(a, "text", "Recomendação de teste");
    await a.selectOption("select[name=type]", "recomendacao");
    await submit(a);
    await a.waitForSelector(".post:has-text('Recomendação de teste')");
    await button(a, "remove-post");
    await submit(a);
    await a.waitForSelector(".post:has-text('Recomendação de teste')", { state: "detached" });
    await button(a, "profile");
    await button(a, "logout");
    await navigate(a, "inicio");
    await a.waitForSelector(".start");
    await button(a, "auth");
    await field(a, "email", email);
    await field(a, "password", password);
    await submit(a);
    await a.waitForSelector(".spot:has-text('58 de 353')");
    await button(a, "profile");
    await button(a, "delete-account");
    await field(a, "password", password);
    await field(a, "confirmation", "EXCLUIR");
    await submit(a);
    await a.waitForSelector(".start", { timeout: 20000 });
    console.log(
      "OK · cadastro, importação, leitura, publicação, logout, login e exclusão em emuladores",
    );
  }
  assert.deepEqual(errors, []);
} catch (err) {
  for (const ctx of browser.contexts())
    for (const page of ctx.pages())
      console.log(
        "Estado da página",
        page.url(),
        (await page.locator("dialog[open],.blank,#toast").allTextContents()).map((t) => t.slice(-140)),
        errors,
      );
  throw err;
} finally {
  await browser.close();
  http.close();
}
