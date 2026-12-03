import { NextResponse } from "next/server";
import {
  authFails,
  createAdminDb,
  getClientIp,
  verifyPassword,
  type CredentialRow,
  type UserRow,
} from "@/lib/pg";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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
    const key = `${getClientIp(request)}:${email}`;
    const attempts = authFails.get(key) ?? 0;
    if (attempts >= 5) {
      return NextResponse.json({ error: "try later" }, { status: 429 });
    }

    const { data, error: userError } = await db
      .from("users")
      .select("id, email, display_name")
      .eq("email", email)
      .maybeSingle();
    if (userError) {
      return NextResponse.json(
        { error: userError.message, code: userError.code },
        { status: 500 },
      );
    }

    const user = data as UserRow | null;
    const credResult = user
      ? await db.from("credentials").select("password_hash").eq("user_id", user.id).maybeSingle()
      : { data: null };
    const cred = credResult.data as CredentialRow | null;

    if (!user || !cred || !(await verifyPassword(password, String(cred.password_hash ?? "")))) {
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
    return NextResponse.json({ access_token, user });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : String(e) },
      { status: 500 },
    );
  }
}
