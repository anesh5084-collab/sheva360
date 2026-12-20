import { createHmac, timingSafeEqual } from "node:crypto";
import { createReadStream, promises as fs } from "node:fs";
import { createServer } from "node:http";
import { dirname, extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = dirname(fileURLToPath(import.meta.url));
const sessionDurationSeconds = 8 * 60 * 60;
const maxFormBytes = 4096;

function safeEqual(left, right) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
}

function createSession(username, secret, now = Date.now()) {
  const expiresAt = Math.floor(now / 1000) + sessionDurationSeconds;
  const payload = Buffer.from(`${username}:${expiresAt}`).toString("base64url");
  const signature = createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

function isValidSession(token, secret, now = Date.now()) {
  if (!token) return false;

  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra) return false;

  const expectedSignature = createHmac("sha256", secret).update(payload).digest("base64url");
  if (!safeEqual(signature, expectedSignature)) return false;

  try {
    const [username, expiry] = Buffer.from(payload, "base64url").toString().split(":");
    return username === "sho1" && Number(expiry) > Math.floor(now / 1000);
  } catch {
    return false;
  }
}

function getCookie(request, name) {
  const cookies = request.headers.cookie?.split(";") ?? [];
  for (const cookie of cookies) {
    const separator = cookie.indexOf("=");
    if (separator < 0) continue;
    if (cookie.slice(0, separator).trim() === name) {
      return decodeURIComponent(cookie.slice(separator + 1).trim());
    }
  }
  return "";
}

async function readForm(request) {
  const chunks = [];
  let bytes = 0;
  for await (const chunk of request) {
    bytes += chunk.length;
    if (bytes > maxFormBytes) {
      const error = new Error("Form submission is too large");
      error.statusCode = 413;
      throw error;
    }
    chunks.push(chunk);
  }
  return new URLSearchParams(Buffer.concat(chunks).toString("utf8"));
}

function redirect(response, location, headers = {}) {
  response.writeHead(303, { Location: location, ...headers });
  response.end();
}

function sendError(response, statusCode, message) {
  response.writeHead(statusCode, {
    "Content-Type": "text/plain; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });
  response.end(message);
}

export function createAppServer({
  password,
  sessionSecret,
  production = false,
  siteRoot = rootDir,
} = {}) {
  if (!password) throw new Error("SHO1_PASSWORD must be configured");
  if (!sessionSecret || sessionSecret.length < 32) {
    throw new Error("SESSION_SECRET must contain at least 32 characters");
  }

  return createServer(async (request, response) => {
    const url = new URL(request.url, "http://localhost");
    const pathname = url.pathname;

    if (pathname === "/health" && request.method === "GET") {
      response.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
      response.end("ok");
      return;
    }

    if (pathname === "/login" && request.method === "POST") {
      let form;
      try {
        form = await readForm(request);
      } catch (error) {
        sendError(response, error.statusCode ?? 400, error.statusCode === 413 ? "Request too large" : "Invalid form");
        return;
      }

      const username = (form.get("username") ?? "").trim().toLowerCase();
      const providedPassword = form.get("password") ?? "";
      const validUsername = safeEqual(username, "sho1");
      const validPassword = safeEqual(providedPassword, password);

      if (!validUsername || !validPassword) {
        redirect(response, "/?error=invalid");
        return;
      }

      const session = createSession(username, sessionSecret);
      const secureAttribute = production ? "; Secure" : "";
      redirect(response, "/sho.html", {
        "Cache-Control": "no-store",
        "Set-Cookie": `seva360_session=${session}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${sessionDurationSeconds}${secureAttribute}`,
      });
      return;
    }

    if (request.method !== "GET" && request.method !== "HEAD") {
      sendError(response, 405, "Method not allowed");
      return;
    }

    const requestedPath = pathname === "/" ? "/index.html" : pathname;
    if (extname(requestedPath).toLowerCase() !== ".html") {
      sendError(response, 404, "Not found");
      return;
    }

    const filePath = resolve(siteRoot, `.${requestedPath}`);
    if (!filePath.startsWith(`${resolve(siteRoot)}${sep}`)) {
      sendError(response, 404, "Not found");
      return;
    }

    if (
      requestedPath !== "/index.html" &&
      !isValidSession(getCookie(request, "seva360_session"), sessionSecret)
    ) {
      redirect(response, "/");
      return;
    }

    try {
      const file = await fs.stat(filePath);
      if (!file.isFile()) {
        sendError(response, 404, "Not found");
        return;
      }
      response.writeHead(200, {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "DENY",
        "Referrer-Policy": "same-origin",
      });
      if (request.method === "HEAD") {
        response.end();
      } else {
        createReadStream(filePath).pipe(response);
      }
    } catch (error) {
      if (error.code === "ENOENT") {
        sendError(response, 404, "Not found");
      } else {
        console.error("Failed to serve page:", error);
        sendError(response, 500, "Internal server error");
      }
    }
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const server = createAppServer({
    password: process.env.SHO1_PASSWORD,
    sessionSecret: process.env.SESSION_SECRET,
    production: process.env.NODE_ENV === "production",
  });
  const port = Number(process.env.PORT ?? 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be a valid TCP port");
  }
  if (process.env.SHO1_PASSWORD.length < 8) {
    console.warn("SHO1_PASSWORD is shorter than 8 characters; use a stronger password for public deployments.");
  }
  server.listen(port, "0.0.0.0", () => {
    console.log(`Seva360 server listening on port ${port}`);
  });
}
