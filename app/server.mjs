import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import process from "node:process";
import { fileURLToPath, pathToFileURL } from "node:url";

const MODULE_DIR = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(MODULE_DIR, "public");

const MIME_TYPES = Object.freeze({
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon"
});

function sendResponse(res, statusCode, headers, body, method) {
  res.writeHead(statusCode, headers);
  if (method === "HEAD" || body === null) {
    res.end();
    return;
  }
  res.end(body);
}

function resolvePublicFile(pathname) {
  const relativePath = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
  const candidate = path.resolve(PUBLIC_DIR, relativePath);
  const relative = path.relative(PUBLIC_DIR, candidate);
  if (relative.startsWith("..") || path.isAbsolute(relative)) {
    return null;
  }
  return candidate;
}

function handleStaticAsset(res, pathname, method) {
  const filePath = resolvePublicFile(pathname);
  if (!filePath) {
    sendResponse(res, 404, { "Content-Type": "text/plain; charset=utf-8" }, "Not Found", method);
    return;
  }
  let stat;
  try {
    stat = fs.statSync(filePath);
  } catch {
    sendResponse(res, 404, { "Content-Type": "text/plain; charset=utf-8" }, "Not Found", method);
    return;
  }
  if (!stat.isFile()) {
    sendResponse(res, 404, { "Content-Type": "text/plain; charset=utf-8" }, "Not Found", method);
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || "application/octet-stream";
  const content = fs.readFileSync(filePath);
  sendResponse(
    res,
    200,
    {
      "Content-Type": contentType,
      "Cache-Control": "no-cache"
    },
    content,
    method
  );
}

function handleRequest(req, res) {
  const method = req.method || "GET";
  if (method !== "GET" && method !== "HEAD") {
    sendResponse(
      res,
      405,
      {
        "Content-Type": "text/plain; charset=utf-8",
        Allow: "GET, HEAD"
      },
      "Method Not Allowed",
      method
    );
    return;
  }

  let pathname;
  try {
    const parsed = new URL(req.url || "/", "http://127.0.0.1");
    pathname = decodeURIComponent(parsed.pathname);
  } catch {
    sendResponse(res, 400, { "Content-Type": "text/plain; charset=utf-8" }, "Bad Request", method);
    return;
  }

  if (pathname === "/health") {
    sendResponse(
      res,
      200,
      {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store"
      },
      JSON.stringify({ status: "ok", app: "focusboard" }),
      method
    );
    return;
  }

  if (pathname === "/favicon.ico") {
    sendResponse(res, 204, {}, null, method);
    return;
  }

  handleStaticAsset(res, pathname, method);
}

export function createServer() {
  return http.createServer(handleRequest);
}

export function startServer(options = {}) {
  const host = options.host || process.env.HOST || "127.0.0.1";
  const port = options.port ?? Number(process.env.PORT || 3000);
  const server = createServer();
  server.listen(port, host, () => {
    const address = server.address();
    const resolvedPort = typeof address === "object" && address ? address.port : port;
    console.log(`FocusBoard listening on http://${host}:${resolvedPort}`);
  });
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  startServer();
}
