import { NextResponse } from "next/server";
import { EMAIL_RE, createAdminDb, hashPassword, type UserRow } from "@/lib/pg";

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
    if (!EMAIL_RE.test(email) || password.length < 6) {
      return NextResponse.json({ error: "invalid input" }, { status: 400 });
    }

    const { data, error } = await db
      .from("users")
      .insert({ email, display_name: email.split("@")[0] })
      .select("id, email, display_name")
      .single();

    if (error?.code === "23505") {
      return NextResponse.json({ error: "email taken" }, { status: 409 });
    }
    const user = data as UserRow | null;
    if (error || !user) {
      return NextResponse.json(
        { error: error?.message ?? "insert failed", code: error?.code },
        { status: 500 },
      );
    }

    const { error: credError } = await db.from("credentials").insert({
      user_id: user.id,
      password_hash: await hashPassword(password),
    });
    if (credError) {
      await db.from("users").delete().eq("id", user.id);
      return NextResponse.json({ error: credError.message }, { status: 500 });
    }

    const { access_token, error: tokenError } = await db.accessToken({
      sub: user.id,
      role: "authenticated",
      expires_in: 3600,
    });
    if (tokenError) {
      return NextResponse.json({ error: tokenError.message }, { status: 502 });
    }
    return NextResponse.json({ access_token, user }, { status: 201 });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : String(e) },
      { status: 500 },
    );
  }
}
