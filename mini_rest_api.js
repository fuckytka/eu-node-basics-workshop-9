const fs = require("node:fs/promises");
const http = require("node:http");
const path = require("node:path");

const DATA_FILE = process.env.DATA_FILE || path.join(process.cwd(), "data.json");
const MAX_BODY_SIZE = 1_000_000;

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);

  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
  });
  res.end(body);
}

function sendError(res, statusCode, message) {
  sendJson(res, statusCode, { error: message });
}

async function readItems() {
  try {
    const content = await fs.readFile(DATA_FILE, "utf8");
    if (content.trim() === "") {
      return [];
    }

    const items = JSON.parse(content);
    if (!Array.isArray(items)) {
      throw new Error("data.json must contain a JSON array");
    }

    return items;
  } catch (error) {
    if (error.code === "ENOENT") {
      return [];
    }

    throw error;
  }
}

async function writeItems(items) {
  await fs.writeFile(DATA_FILE, `${JSON.stringify(items, null, 2)}\n`, "utf8");
}

function getRoute(req) {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const parts = url.pathname.split("/").filter(Boolean).map(decodeURIComponent);

  if (parts.length === 0) {
    return { name: "root" };
  }

  if (parts[0] === "items" && parts.length <= 2) {
    return { name: "items", id: parts[1] };
  }

  if (parts[0] === "api" && parts[1] === "items" && parts.length <= 3) {
    return { name: "items", id: parts[2] };
  }

  return { name: "not-found" };
}

function isSameId(item, id) {
  return String(item.id) === String(id);
}

function getNextId(items) {
  const maxNumericId = items.reduce((max, item) => {
    if (typeof item.id === "number" && Number.isFinite(item.id)) {
      return Math.max(max, item.id);
    }

    return max;
  }, 0);

  return maxNumericId + 1;
}

function readRequestBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";

    req.setEncoding("utf8");
    req.on("data", (chunk) => {
      body += chunk;

      if (Buffer.byteLength(body) > MAX_BODY_SIZE) {
        const error = new Error("Request body is too large");
        error.statusCode = 413;
        reject(error);
        req.destroy();
      }
    });
    req.on("end", () => resolve(body));
    req.on("error", reject);
  });
}

async function readJsonBody(req) {
  const body = await readRequestBody(req);

  if (body.trim() === "") {
    const error = new Error("Request body must be valid JSON");
    error.statusCode = 400;
    throw error;
  }

  try {
    const parsed = JSON.parse(body);

    if (parsed === null || Array.isArray(parsed) || typeof parsed !== "object") {
      const error = new Error("Request body must be a JSON object");
      error.statusCode = 400;
      throw error;
    }

    return parsed;
  } catch (error) {
    if (error.statusCode) {
      throw error;
    }

    const badJson = new Error("Request body must be valid JSON");
    badJson.statusCode = 400;
    throw badJson;
  }
}

async function handleRequest(req, res) {
  const route = getRoute(req);

  if (req.method === "GET" && route.name === "root") {
    sendJson(res, 200, {
      name: "practice-9-mini-rest-api",
      endpoints: ["GET /items", "GET /items/:id", "POST /items", "PUT /items/:id", "DELETE /items/:id"],
    });
    return;
  }

  if (route.name !== "items") {
    sendError(res, 404, "Route not found");
    return;
  }

  const items = await readItems();

  if (req.method === "GET" && route.id === undefined) {
    sendJson(res, 200, items);
    return;
  }

  if (req.method === "GET" && route.id !== undefined) {
    const item = items.find((entry) => isSameId(entry, route.id));

    if (!item) {
      sendError(res, 404, "Item not found");
      return;
    }

    sendJson(res, 200, item);
    return;
  }

  if (req.method === "POST" && route.id === undefined) {
    const input = await readJsonBody(req);
    const item = { ...input, id: getNextId(items) };

    items.push(item);
    await writeItems(items);
    sendJson(res, 201, item);
    return;
  }

  if (req.method === "PUT" && route.id !== undefined) {
    const index = items.findIndex((entry) => isSameId(entry, route.id));

    if (index === -1) {
      sendError(res, 404, "Item not found");
      return;
    }

    const input = await readJsonBody(req);
    const updatedItem = { ...items[index], ...input, id: items[index].id };

    items[index] = updatedItem;
    await writeItems(items);
    sendJson(res, 200, updatedItem);
    return;
  }

  if (req.method === "DELETE" && route.id !== undefined) {
    const index = items.findIndex((entry) => isSameId(entry, route.id));

    if (index === -1) {
      sendError(res, 404, "Item not found");
      return;
    }

    items.splice(index, 1);
    await writeItems(items);
    sendJson(res, 200, { ok: true });
    return;
  }

  sendError(res, 405, "Method not allowed for this route");
}

function createServer() {
  return http.createServer((req, res) => {
    handleRequest(req, res).catch((error) => {
      const statusCode = error.statusCode || 500;
      const message = statusCode === 500 ? "Internal Server Error" : error.message;
      sendError(res, statusCode, message);
    });
  });
}

function startServer(port = process.argv[2] || 3000) {
  const server = createServer();

  server.listen(Number(port), () => {
    const address = server.address();
    console.log(`Server is running on http://localhost:${address.port}`);
  });

  return server;
}

if (require.main === module) {
  startServer();
}

module.exports = {
  createServer,
  startServer,
};
