const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");

const dist = path.resolve(__dirname, "../dist");
const contentTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".svg": "image/svg+xml"
};

const server = http.createServer((request, response) => {
  const pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
  const relativePath = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
  const file = path.resolve(dist, relativePath);

  if (file !== dist && !file.startsWith(`${dist}${path.sep}`)) {
    response.writeHead(403).end("Forbidden");
    return;
  }

  fs.stat(file, (error, stats) => {
    if (error || !stats.isFile()) {
      response.writeHead(404).end("Not found");
      return;
    }
    response.writeHead(200, {
      "Content-Type": contentTypes[path.extname(file)] || "application/octet-stream",
      "X-Content-Type-Options": "nosniff"
    });
    fs.createReadStream(file).pipe(response);
  });
});

const port = Number(process.env.PORT || 5173);
server.listen(port, process.env.HOST || "127.0.0.1", () => {
  console.log(`Butterfly Garden playground: http://${process.env.HOST || "127.0.0.1"}:${port}`);
});
