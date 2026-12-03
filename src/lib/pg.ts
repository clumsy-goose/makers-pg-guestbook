import { createClient } from "@edgeone/makers-pg";
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt);
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// In-memory rate limit counter per server instance; replace with shared storage (e.g. KV) in production.
export const authFails = new Map<string, number>();

export interface PgErrorLike {
  message?: string;
  code?: string;
  status?: number;
}

export interface UserRow {
  id: string;
  email: string;
  display_name: string | null;
  created_at?: string;
}

export interface CredentialRow {
  password_hash: string;
}

export interface MessageRow {
  id: string;
  author_id: string;
  body: string;
  created_at: string;
  users?: { id: string; display_name: string | null } | null;
}

export function getPgEnv() {
  return {
    url: process.env.MY_PG_URL || process.env.NEXT_PUBLIC_MY_PG_URL || "",
    publishableKey:
      process.env.MY_PG_PUBLISHABLE_KEY ||
      process.env.NEXT_PUBLIC_MY_PG_PUBLISHABLE_KEY ||
      "",
    secretKey: process.env.MY_PG_SECRET_KEY || "",
  };
}

export function createAdminDb() {
  const { url, secretKey } = getPgEnv();
  if (!url || !secretKey) return null;
  return createClient(url, secretKey);
}

export function createUserDb(authHeader: string) {
  const { url, publishableKey } = getPgEnv();
  if (!url || !publishableKey) return null;
  return createClient(url, publishableKey, {
    headers: { Authorization: authHeader },
  });
}

export function getClientIp(request: Request): string {
  return (
    request.headers.get("eo-connecting-ip") ||
    request.headers.get("cf-connecting-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    ""
  );
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = (await scryptAsync(password, salt, 32)) as Buffer;
  return `scrypt:${salt.toString("base64url")}:${Buffer.from(key).toString("base64url")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = String(stored || "").split(":");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const salt = Buffer.from(parts[1], "base64url");
  const expected = Buffer.from(parts[2], "base64url");
  if (!expected.length) return false;
  const key = (await scryptAsync(password, salt, expected.length)) as Buffer;
  return key.length === expected.length && timingSafeEqual(key, expected);
}

export function decodeSub(authHeader: string | null): string | null {
  const match = String(authHeader || "").match(/^Bearer\s+(.+)$/i);
  if (!match) return null;
  const payload = match[1].trim().split(".")[1];
  if (!payload) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString()) as { sub?: unknown };
    return typeof parsed?.sub === "string" && UUID_RE.test(parsed.sub) ? parsed.sub : null;
  } catch {
    return null;
  }
}

export function isJwtError(error: PgErrorLike | null | undefined): boolean {
  if (!error) return false;
  return (
    error.code === "PGRST301" ||
    error.code === "PGRST302" ||
    error.code === "PGRST303" ||
    error.code === "JWT_INVALID" ||
    error.code === "JWT_EXPIRED" ||
    error.status === 401
  );
}
