import assert from "node:assert/strict";
import { once } from "node:events";
import { after, before, test } from "node:test";
import { createAppServer } from "../server.mjs";

const server = createAppServer({
  password: "123",
  sessionSecret: "test-session-secret-with-at-least-32-characters",
});
let baseUrl;

before(async () => {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(() => {
  server.close();
});

test("login page displays an error after rejected credentials", async () => {
  const response = await fetch(`${baseUrl}/?error=invalid`);
  const html = await response.text();

  assert.equal(response.status, 200);
  assert.match(html, /Username ya password galat hai/);
  assert.match(html, /method="POST" action="\/login"/);
});

test("invalid credentials do not issue a session", async () => {
  const response = await fetch(`${baseUrl}/login`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ username: "sho1", password: "wrong" }),
    redirect: "manual",
  });

  assert.equal(response.status, 303);
  assert.equal(response.headers.get("location"), "/?error=invalid");
  assert.equal(response.headers.get("set-cookie"), null);
});

test("the password does not authorize a different username", async () => {
  const response = await fetch(`${baseUrl}/login`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ username: "admin", password: "123" }),
    redirect: "manual",
  });

  assert.equal(response.status, 303);
  assert.equal(response.headers.get("location"), "/?error=invalid");
  assert.equal(response.headers.get("set-cookie"), null);
});

test("sho1 can log in and open protected pages", async () => {
  const response = await fetch(`${baseUrl}/login`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ username: "sho1", password: "123" }),
    redirect: "manual",
  });

  assert.equal(response.status, 303);
  assert.equal(response.headers.get("location"), "/sho.html");
  const cookie = response.headers.get("set-cookie").split(";")[0];
  assert.match(response.headers.get("set-cookie"), /HttpOnly/);

  const page = await fetch(`${baseUrl}/sho.html`, {
    headers: { Cookie: cookie },
  });
  assert.equal(page.status, 200);
});

test("protected pages redirect users without a session", async () => {
  const response = await fetch(`${baseUrl}/sho.html`, { redirect: "manual" });

  assert.equal(response.status, 303);
  assert.equal(response.headers.get("location"), "/");
});
