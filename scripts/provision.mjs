#!/usr/bin/env node
// Provision and initialize Makers PostgreSQL: create database -> run idempotent migrations -> fetch credentials -> bind project -> write .env.
// Safe to re-run: reuses an existing database with the same name, re-runs idempotent db/migrations/*.sql, and skips existing bindings.
//
//   MAKERS_API_TOKEN=... node scripts/provision.mjs
//
// Optional env vars: MAKERS_API, DB_NAME, DB_DISPLAY_NAME, DB_REGION, PROJECT_ID, ALIAS.

import { readdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

const API = process.env.MAKERS_API || "https://pages-api.cloud.tencent.com/v1";
const TOKEN = process.env.MAKERS_API_TOKEN;
const NAME = process.env.DB_NAME || "guestbook";
const DISPLAY_NAME = process.env.DB_DISPLAY_NAME || "Makers PG Starter";
const REGION = process.env.DB_REGION || "ap-guangzhou";
const ALIAS = process.env.ALIAS || "MY_PG";

if (!TOKEN) {
  console.error("MAKERS_API_TOKEN is required");
  process.exit(2);
}

async function projectId() {
  if ("PROJECT_ID" in process.env) return process.env.PROJECT_ID || null;
  try {
    const p = JSON.parse(await readFile(path.join(root, ".edgeone/project.json"), "utf8"));
    return p.ProjectId;
  } catch {
    return null;
  }
}

async function migrationsDir() {
  try {
    const cfg = JSON.parse(await readFile(path.join(root, "edgeone.json"), "utf8"));
    const dir = cfg?.integrations?.postgres?.migrations;
    if (typeof dir === "string" && dir.trim()) return dir.trim();
  } catch {
    // Fall back to default migrations directory when edgeone.json is missing
  }
  return "db/migrations";
}

class ApiError extends Error {
  constructor(code, message) {
    super(`${code}: ${message}`);
    this.code = code;
  }
}

async function call(Action, params = {}) {
  const res = await fetch(API, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({ Action, Language: "en-US", ...params }),
  });
  const text = await res.text();
  if (res.status !== 200) throw new ApiError(`HTTP ${res.status}`, text.slice(0, 200) || "(empty)");
  const body = JSON.parse(text);
  if (body.Code !== 0) throw new ApiError(`Gateway ${body.Code ?? "-"}`, body.Message ?? body.message);
  const r = body.Data.Response;
  if (r.Error) throw new ApiError(r.Error.Code, r.Error.Message);
  return r;
}

function stripComments(sql) {
  return sql
    .split("\n")
    .map((line) => line.replace(/--.*$/, "").trimEnd())
    .filter(Boolean)
    .join("\n");
}

async function main() {
  console.log(`Endpoint: ${API}`);

  const quota = await call("DescribeDatabaseQuota");
  console.log(`Quota: ${quota.Used}/${quota.Limit} (${quota.Plan})`);

  let db = await call("CreateDatabase", { Name: NAME, DatabaseRegion: REGION, DisplayName: DISPLAY_NAME });
  while (db.Status === "CREATING") {
    await new Promise((r) => setTimeout(r, 2000));
    db = await call("DescribeDatabaseDetail", { DatabaseId: db.DatabaseId });
  }
  if (db.Status !== "READY") {
    throw new Error(`Database ${db.DatabaseId} status is ${db.Status} (FailureCode: ${db.FailureCode})`);
  }
  console.log(`Database ${db.DatabaseId} READY (${db.Region})`);

  const relDir = await migrationsDir();
  const absDir = path.join(root, relDir);
  const entries = await readdir(absDir, { withFileTypes: true });
  const sqlFiles = entries
    .filter((entry) => entry.isFile() && !entry.name.startsWith(".") && entry.name.endsWith(".sql"))
    .map((entry) => entry.name)
    .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));

  for (const fileName of sqlFiles) {
    const sql = stripComments(await readFile(path.join(absDir, fileName), "utf8"));
    await call("ExecuteDatabaseStatement", { DatabaseId: db.DatabaseId, Scope: "admin", Sql: sql });
    console.log(`Applied ${relDir}/${fileName} (schema, grants, RLS)`);
  }

  const cred = await call("RevealDatabaseCredential", { DatabaseId: db.DatabaseId, Scope: "authenticator" });

  const pid = await projectId();
  if (pid) {
    try {
      const b = await call("BindDatabase", { DatabaseId: db.DatabaseId, ProjectId: pid, Alias: ALIAS });
      console.log(`Bound to project ${pid} with alias ${b.Alias}`);
    } catch (e) {
      if (e.code === "ResourceInUse.Binding") {
        console.log(`Project ${pid} is already bound to this database`);
      } else if (e.code === "Gateway 107") {
        console.log("Automatic binding is unavailable on this endpoint; bind the database in the console or use local .env");
      } else {
        throw e;
      }
    }
  } else {
    console.log("ProjectId not found; skipping bind (set PROJECT_ID or deploy once to generate .edgeone/project.json)");
  }

  const env = [
    `${ALIAS}_URL=${cred.DataApiUrl}`,
    `${ALIAS}_PUBLISHABLE_KEY=${cred.PublishableKey}`,
    `${ALIAS}_SECRET_KEY=${cred.SecretKey}`,
    "",
  ].join("\n");
  await writeFile(path.join(root, ".env"), env, { mode: 0o600 });
  console.log(`Wrote .env (${ALIAS}_URL=${cred.DataApiUrl})`);
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
