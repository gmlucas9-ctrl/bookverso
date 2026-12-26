import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve, sep, extname } from "node:path";
const root = resolve("public");
const types = {
  ".js": "text/javascript",
  ".css": "text/css",
  ".html": "text/html",
  ".woff2": "font/woff2",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".json": "application/json",
};
export function server(port = 4173) {
  return createServer(async (req, res) => {
    try {
      const path = new URL(req.url, "http://localhost").pathname;
      if (path === "/" || path === "/bookverso") {
        res.writeHead(302, { Location: "/bookverso/" });
        res.end();
        return;
      }
      if (!path.startsWith("/bookverso/")) throw Error();
      let file = resolve(root, decodeURIComponent(path.slice(11)) || "index.html");
      if (!file.startsWith(root + sep)) throw Error();
      const data = await readFile(file);
      res.writeHead(200, {
        "Content-Type": types[extname(file)] || "text/plain",
        "Cache-Control": "no-store",
      });
      res.end(data);
    } catch {
      res.writeHead(404);
      res.end("Página não encontrada.");
    }
  }).listen(port, "127.0.0.1");
}
if (process.argv[1]?.endsWith("serve.mjs")) {
  server();
  console.log("http://127.0.0.1:4173/bookverso/");
}
