const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = 8000;
const ROOT = __dirname;

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
};

const ROUTE_MAP = {
  "/": "/home/index.html",
  "/home": "/home/index.html",
  "/bouquet": "/01-bouquet/index.html",
  "/garden": "/02-garden/index.html",
  "/rose": "/04-rose/index.html",
  "/teddy": "/05-teddy/index.html",
};

const FAVICON_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16">' +
  '<rect width="16" height="16" rx="3" fill="#020409"/>' +
  '<text x="8" y="12" font-size="10" text-anchor="middle" fill="#c084fc" font-family="monospace">:3</text>' +
  "</svg>";

const server = http.createServer((req, res) => {
  const rawUrl = (req.url || "/").split("?")[0];
  let reqPath;
  try {
    reqPath = decodeURIComponent(rawUrl);
  } catch {
    res.writeHead(400);
    res.end("Bad Request");
    return;
  }

  if (reqPath === "/favicon.ico") {
    res.writeHead(200, { "Content-Type": MIME[".svg"] });
    res.end(FAVICON_SVG);
    return;
  }

  const normalized = reqPath.length > 1 ? reqPath.replace(/\/+$/, "") : reqPath;
  const mappedPath = ROUTE_MAP[normalized] || reqPath;
  const relPath = mappedPath.replace(/^\/+/, "");
  const targetPath = path.resolve(ROOT, relPath);

  if (!targetPath.startsWith(ROOT + path.sep) && targetPath !== ROOT) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  fs.stat(targetPath, (statErr, stats) => {
    if (statErr) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }

    const fileToServe = stats.isDirectory()
      ? path.join(targetPath, "index.html")
      : targetPath;

    fs.readFile(fileToServe, (err, data) => {
      if (err) {
        res.writeHead(404);
        res.end("Not found");
        return;
      }
      const ext = path.extname(fileToServe).toLowerCase();
      res.writeHead(200, {
        "Content-Type": MIME[ext] || "application/octet-stream",
        "Cache-Control": "no-store, no-cache, must-revalidate",
      });
      res.end(data);
    });
  });
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
