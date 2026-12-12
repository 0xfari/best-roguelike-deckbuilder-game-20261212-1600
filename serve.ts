// Tiny static server for local playtesting: serves game/ over HTTP so the
// ES modules load exactly as they will in a desktop browser.
// Usage: node serve.ts --port 8123   (then open the printed URL)

import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const gameDir = join(dirname(fileURLToPath(import.meta.url)), "game");
const portFlag = process.argv.indexOf("--port");
const port = portFlag >= 0 ? Number(process.argv[portFlag + 1]) : 8123;

const MIME_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
};

const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url ?? "/", "http://localhost");
    const relative = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
    const filePath = normalize(join(gameDir, relative));
    if (!filePath.startsWith(gameDir)) {
      response.writeHead(403).end("forbidden");
      return;
    }
    const body = await readFile(filePath);
    response.writeHead(200, {
      "content-type": MIME_TYPES[extname(filePath)] ?? "application/octet-stream",
      "cache-control": "no-store",
    });
    response.end(body);
  } catch {
    response.writeHead(404).end("not found");
  }
});

server.listen(port, () => {
  console.log(`The Ninth Lantern at http://localhost:${port}/  (try ?shot=play&seed=1)`);
});
