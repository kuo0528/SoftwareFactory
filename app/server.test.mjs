import assert from "node:assert/strict";
import http from "node:http";
import test, { after, before } from "node:test";
import { createServer } from "./server.mjs";

let server;
let baseUrl;

function rawRequest(requestPath, method = "GET") {
  return new Promise((resolve, reject) => {
    const address = server.address();
    const req = http.request(
      {
        hostname: "127.0.0.1",
        port: address.port,
        path: requestPath,
        method
      },
      (res) => {
        const chunks = [];
        res.on("data", (chunk) => chunks.push(chunk));
        res.on("end", () => {
          resolve({
            status: res.statusCode,
            headers: res.headers,
            body: Buffer.concat(chunks).toString("utf8")
          });
        });
      }
    );
    req.on("error", reject);
    req.end();
  });
}

before(async () => {
  server = createServer();
  await new Promise((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => {
      if (error) {
        reject(error);
        return;
      }
      resolve();
    });
  });
});

test("GET / serves FocusBoard HTML with required test hooks", async () => {
  const response = await fetch(`${baseUrl}/`);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-type"), "text/html; charset=utf-8");

  const html = await response.text();
  assert.match(html, /FocusBoard/);
  assert.match(html, /data-testid="task-form"/);
  assert.match(html, /data-testid="task-list"/);
  assert.match(html, /data-testid="timer-panel"/);
  assert.match(html, /data-testid="timer-display"/);
  assert.match(html, /data-testid="timer-start"/);
});

test("GET /health returns ok JSON with no-store cache header", async () => {
  const response = await fetch(`${baseUrl}/health`);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-type"), "application/json; charset=utf-8");
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.deepEqual(await response.json(), { status: "ok", app: "focusboard" });
});

test("GET /favicon.ico returns 204 No Content", async () => {
  const response = await fetch(`${baseUrl}/favicon.ico`);
  assert.equal(response.status, 204);
  assert.equal(await response.text(), "");
});

test("static assets return accurate MIME types", async () => {
  const cssResponse = await fetch(`${baseUrl}/styles.css`);
  assert.equal(cssResponse.status, 200);
  assert.equal(cssResponse.headers.get("content-type"), "text/css; charset=utf-8");

  const appJsResponse = await fetch(`${baseUrl}/app.mjs`);
  assert.equal(appJsResponse.status, 200);
  assert.equal(appJsResponse.headers.get("content-type"), "text/javascript; charset=utf-8");

  const storeJsResponse = await fetch(`${baseUrl}/task-store.mjs`);
  assert.equal(storeJsResponse.status, 200);
  assert.equal(storeJsResponse.headers.get("content-type"), "text/javascript; charset=utf-8");

  const timerStoreJsResponse = await fetch(`${baseUrl}/timer-store.mjs`);
  assert.equal(timerStoreJsResponse.status, 200);
  assert.equal(timerStoreJsResponse.headers.get("content-type"), "text/javascript; charset=utf-8");
});

test("unknown routes and path traversal attempts return 404", async () => {
  const missing = await rawRequest("/missing-route");
  assert.equal(missing.status, 404);

  const traversalRaw = await rawRequest("/../server.mjs");
  assert.equal(traversalRaw.status, 404);

  const traversalEncoded = await rawRequest("/%2e%2e/server.mjs");
  assert.equal(traversalEncoded.status, 404);
});

test("unsupported HTTP methods return 405 Method Not Allowed", async () => {
  const response = await rawRequest("/health", "POST");
  assert.equal(response.status, 405);
  assert.equal(response.headers.allow, "GET, HEAD");
});
