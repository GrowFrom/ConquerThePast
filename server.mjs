import { createReadStream, existsSync } from "node:fs";
import { extname, join, normalize, resolve } from "node:path";
import { createServer } from "node:http";
import {
  assess,
  changeDifficulty,
  createLife,
  getPlayerProjection,
  resolveAction,
} from "./src/simulation.js";

const root = resolve(".");
const sessions = new Map();

const mimeTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
};

const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url, "http://localhost");

    if (url.pathname.startsWith("/api/")) {
      await handleApi(request, response, url);
      return;
    }

    await serveStatic(url.pathname, response);
  } catch (error) {
    sendJson(response, 500, { error: error.message });
  }
});

const port = Number.parseInt(process.env.PORT || "4173", 10);
server.listen(port, () => {
  console.log(`ChronoBound running at http://localhost:${port}`);
});

async function handleApi(request, response, url) {
  if (request.method === "GET" && url.pathname === "/api/state") {
    const sessionId = url.searchParams.get("sessionId") || latestSessionId();
    const state = sessionId ? sessions.get(sessionId) : null;
    sendJson(response, 200, state ? { sessionId, projection: project(state) } : { projection: null });
    return;
  }

  if (request.method === "POST" && url.pathname === "/api/life") {
    const body = await readJson(request);
    const state = createLife(body);
    sessions.set(state.lifeId, state);
    sendJson(response, 200, { sessionId: state.lifeId, projection: project(state) });
    return;
  }

  if (request.method === "POST" && url.pathname === "/api/action") {
    const body = await readJson(request);
    const state = requireSession(body.sessionId);
    const next = resolveAction(state, body.actionKey, body.freeform || "");
    sessions.set(body.sessionId, next);
    sendJson(response, 200, { sessionId: body.sessionId, projection: project(next) });
    return;
  }

  if (request.method === "POST" && url.pathname === "/api/difficulty") {
    const body = await readJson(request);
    const state = requireSession(body.sessionId);
    const next = changeDifficulty(state, body.difficulty);
    sessions.set(body.sessionId, next);
    sendJson(response, 200, { sessionId: body.sessionId, projection: project(next) });
    return;
  }

  sendJson(response, 404, { error: "Not found" });
}

function project(state) {
  const projection = getPlayerProjection(state);
  projection.assessment = assess(state);
  return projection;
}

function requireSession(sessionId) {
  const state = sessions.get(sessionId);
  if (!state) throw new Error("Life session not found. Start a new Life.");
  return state;
}

function latestSessionId() {
  return [...sessions.keys()].at(-1) || null;
}

async function readJson(request) {
  let raw = "";
  for await (const chunk of request) raw += chunk;
  return raw ? JSON.parse(raw) : {};
}

async function serveStatic(pathname, response) {
  const cleanPath = normalize(decodeURIComponent(pathname)).replace(/^(\.\.[/\\])+/, "");
  const filePath = resolve(join(root, cleanPath === "/" ? "index.html" : cleanPath));
  if (!filePath.startsWith(root) || !existsSync(filePath)) {
    sendJson(response, 404, { error: "Not found" });
    return;
  }

  response.writeHead(200, {
    "Content-Type": mimeTypes[extname(filePath)] || "application/octet-stream",
    "Cache-Control": "no-store",
  });
  createReadStream(filePath).pipe(response);
}

function sendJson(response, status, payload) {
  response.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  response.end(JSON.stringify(payload));
}
