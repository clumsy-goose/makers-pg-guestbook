#!/usr/bin/env node
// End-to-end verification against a running Next.js server or deployed site:
// unified auth (/api/auth) -> standalone auth (/api/register, /api/login) -> RLS guestbook (/api/messages) -> cleanup.
//
// Local (with `npm run dev` or `npm run start` running):
//   npm run e2e
//
// Remote deployment:
//   BASE_URL=https://<your-site> npm run e2e

import assert from "node:assert/strict";
import { createClient } from "@edgeone/makers-pg";

const env = process.env;
const BASE_URL = (env.BASE_URL || "http://127.0.0.1:3000").replace(/\/+$/, "");

async function invoke(method, path, { body, token } = {}) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let parsed = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = { raw: text };
    }
  }
  return { status: res.status, body: parsed };
}

function step(name, cond, detail) {
  assert.ok(cond, `${name}: ${JSON.stringify(detail)}`);
  console.log(`ok  ${name}`);
}

const tag = Date.now().toString(36);
const unified = { email: `carol-${tag}@example.com`, password: "secret-0" };
const alice = { email: `alice-${tag}@example.com`, password: "secret-1" };
const bob = { email: `bob-${tag}@example.com`, password: "secret-2" };

const hasDirectDb = Boolean(env.MY_PG_URL && env.MY_PG_SECRET_KEY && env.MY_PG_PUBLISHABLE_KEY);
const admin = hasDirectDb ? createClient(env.MY_PG_URL, env.MY_PG_SECRET_KEY) : null;

console.log(`Target: ${BASE_URL}`);

try {
  // 1. Unified auth endpoint (/api/auth)
  let r = await invoke("POST", "/api/auth", { body: unified });
  step("POST /api/auth auto-registers new user", r.status === 201 && r.body?.action === "register" && r.body?.access_token, r);

  r = await invoke("POST", "/api/auth", { body: { ...unified, password: "wrong-pw" } });
  step("POST /api/auth rejects wrong password with 401", r.status === 401, r);

  r = await invoke("POST", "/api/auth", { body: unified });
  step("POST /api/auth signs in existing user", r.status === 200 && r.body?.action === "login" && r.body?.access_token, r);
  const carolToken = r.body.access_token;

  r = await invoke("GET", "/api/auth");
  step("GET /api/auth without token returns 401", r.status === 401, r);

  r = await invoke("GET", "/api/auth", { token: carolToken });
  step("GET /api/auth verifies session via RLS", r.status === 200 && r.body?.user?.email === unified.email, r);

  // 2. Retained standalone auth & RLS-protected messages endpoints
  r = await invoke("POST", "/api/register", { body: alice });
  step("POST /api/register creates alice", r.status === 201 && r.body?.access_token, r);

  r = await invoke("POST", "/api/register", { body: alice });
  step("POST /api/register rejects duplicate email with 409", r.status === 409, r);

  r = await invoke("POST", "/api/login", { body: { ...alice, password: "wrong-pw" } });
  step("POST /api/login rejects wrong password with 401", r.status === 401, r);

  r = await invoke("POST", "/api/login", { body: alice });
  step("POST /api/login signs in alice", r.status === 200 && r.body?.access_token, r);
  const aliceToken = r.body.access_token;

  r = await invoke("POST", "/api/register", { body: bob });
  step("POST /api/register creates bob", r.status === 201 && r.body?.access_token, r);
  const bobToken = r.body.access_token;

  r = await invoke("POST", "/api/messages", { token: aliceToken, body: { body: "hello from alice" } });
  step("alice posts a message", r.status === 201 && r.body?.message?.id, r);
  const msgId = r.body.message.id;

  r = await invoke("GET", "/api/messages", { token: bobToken });
  const seen = r.body?.messages?.find((m) => m.id === msgId);
  step("bob reads message and author", r.status === 200 && seen?.author?.display_name === alice.email.split("@")[0], r);

  r = await invoke("PATCH", "/api/messages", { token: bobToken, body: { id: msgId, body: "tampered" } });
  step("bob cannot edit alice's message (RLS -> 404)", r.status === 404, r);

  r = await invoke("DELETE", `/api/messages?id=${msgId}`, { token: bobToken });
  step("bob cannot delete alice's message (RLS -> 404)", r.status === 404, r);

  if (hasDirectDb) {
    const forged = await createClient(env.MY_PG_URL, env.MY_PG_PUBLISHABLE_KEY, {
      headers: { Authorization: `Bearer ${bobToken}` },
    }).from("messages").insert({ body: "forged", author_id: seen.author_id });
    step("forged author_id insert rejected by RLS (42501)", forged.error?.code === "42501", forged);

    const cred = await createClient(env.MY_PG_URL, env.MY_PG_PUBLISHABLE_KEY, {
      headers: { Authorization: `Bearer ${aliceToken}` },
    }).from("credentials").select("*");
    step("user JWT cannot read credentials table (42501)", cred.error?.code === "42501", cred);
  }

  r = await invoke("PATCH", "/api/messages", { token: aliceToken, body: { id: msgId, body: "edited" } });
  step("alice edits her own message", r.status === 200 && r.body?.message?.body === "edited", r);

  r = await invoke("DELETE", `/api/messages?id=${msgId}`, { token: aliceToken });
  step("alice deletes her own message", r.status === 200, r);
} finally {
  if (admin) {
    const emails = [unified.email, alice.email, bob.email];
    const { data: users } = await admin.from("users").select("id").in("email", emails);
    const ids = (users ?? []).map((u) => u.id);
    if (ids.length) {
      await admin.from("messages").delete().in("author_id", ids);
      await admin.from("users").delete().in("id", ids);
    }
    console.log(`Cleaned up ${ids.length} test user(s)`);
  }
}
