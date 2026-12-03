import { NextResponse } from "next/server";
import {
  EMAIL_RE,
  authFails,
  createAdminDb,
  createUserDb,
  decodeSub,
  getClientIp,
  hashPassword,
  isJwtError,
  verifyPassword,
  type CredentialRow,
  type UserRow,
} from "@/lib/pg";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const auth = request.headers.get("Authorization");
    const uid = decodeSub(auth);
    if (!auth || !uid) {
      return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    }

    const db = createUserDb(auth);
    if (!db) {
      return NextResponse.json({ error: "database not bound" }, { status: 500 });
    }

    const { data, error } = await db
      .from("users")
      .select("id, email, display_name, created_at")
      .eq("id", uid)
      .maybeSingle();

    if (error) {
      const authErr = isJwtError(error);
      return NextResponse.json(
        { error: authErr ? "unauthorized" : error.message, code: error.code },
        { status: authErr ? 401 : 400 },
      );
    }
    if (!data) {
      return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ user: data });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : String(e) },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const db = createAdminDb();
    if (!db) {
      return NextResponse.json({ error: "database not bound" }, { status: 500 });
    }

    let body: { email?: unknown; password?: unknown };
    try {
      body = (await request.json()) as { email?: unknown; password?: unknown };
    } catch {
      return NextResponse.json({ error: "invalid json" }, { status: 400 });
    }

    const email = String(body?.email ?? "").trim().toLowerCase();
    const password = String(body?.password ?? "");
    if (!EMAIL_RE.test(email) || password.length < 6) {
      return NextResponse.json({ error: "invalid input" }, { status: 400 });
    }

    const key = `${getClientIp(request)}:${email}`;
    const attempts = authFails.get(key) ?? 0;
    if (attempts >= 5) {
      return NextResponse.json({ error: "try later" }, { status: 429 });
    }

    const loginExisting = async (user: UserRow) => {
      const { data: cred, error: credError } = await db
        .from("credentials")
        .select("password_hash")
        .eq("user_id", user.id)
        .maybeSingle();
      if (credError) {
        return NextResponse.json(
          { error: credError.message, code: credError.code },
          { status: 500 },
        );
      }
      const credRow = cred as CredentialRow | null;
      if (!credRow || !(await verifyPassword(password, String(credRow.password_hash ?? "")))) {
        authFails.set(key, attempts + 1);
        return NextResponse.json({ error: "invalid credentials" }, { status: 401 });
      }

      authFails.delete(key);
      const { access_token, error: tokenError } = await db.accessToken({
        sub: user.id,
        role: "authenticated",
        expires_in: 3600,
      });
      if (tokenError) {
        return NextResponse.json({ error: tokenError.message }, { status: 502 });
      }
      return NextResponse.json({ action: "login", access_token, user });
    };

    const { data: existing, error: lookupError } = await db
      .from("users")
      .select("id, email, display_name, created_at")
      .eq("email", email)
      .maybeSingle();
    if (lookupError) {
      return NextResponse.json(
        { error: lookupError.message, code: lookupError.code },
        { status: 500 },
      );
    }

    if (existing) {
      return loginExisting(existing as UserRow);
    }

    const { data: created, error: insertError } = await db
      .from("users")
      .insert({ email, display_name: email.split("@")[0] })
      .select("id, email, display_name, created_at")
      .single();

    if (insertError?.code === "23505") {
      const { data: raced, error: raceError } = await db
        .from("users")
        .select("id, email, display_name, created_at")
        .eq("email", email)
        .maybeSingle();
      if (raceError) {
        return NextResponse.json(
          { error: raceError.message, code: raceError.code },
          { status: 500 },
        );
      }
      if (raced) return loginExisting(raced as UserRow);
      return NextResponse.json({ error: "email taken" }, { status: 409 });
    }
    if (insertError || !created) {
      return NextResponse.json(
        { error: insertError?.message ?? "insert failed", code: insertError?.code },
        { status: 500 },
      );
    }

    const createdUser = created as UserRow;
    const { error: credError } = await db.from("credentials").insert({
      user_id: createdUser.id,
      password_hash: await hashPassword(password),
    });
    if (credError) {
      await db.from("users").delete().eq("id", createdUser.id);
      return NextResponse.json(
        { error: credError.message, code: credError.code },
        { status: 500 },
      );
    }

    authFails.delete(key);
    const { access_token, error: tokenError } = await db.accessToken({
      sub: createdUser.id,
      role: "authenticated",
      expires_in: 3600,
    });
    if (tokenError) {
      return NextResponse.json({ error: tokenError.message }, { status: 502 });
    }
    return NextResponse.json(
      { action: "register", access_token, user: createdUser },
      { status: 201 },
    );
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : String(e) },
      { status: 500 },
    );
  }
}
