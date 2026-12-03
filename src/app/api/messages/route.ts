// Guestbook messages API (GET / POST / PATCH / DELETE /api/messages).
// Uses the publishable key (pk_) with the caller's JWT so all operations are enforced by RLS in db/migrations/0001_init.sql.
import { NextResponse } from "next/server";
import {
  createUserDb,
  decodeSub,
  isJwtError,
  type MessageRow,
  type PgErrorLike,
} from "@/lib/pg";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PAGE_SIZE = 100;

function fail(error: PgErrorLike | null | undefined, status: number) {
  const resolved = isJwtError(error) ? 401 : status;
  return NextResponse.json(
    { error: error?.message ?? String(error), code: error?.code },
    { status: resolved },
  );
}

function getAuthedContext(request: Request) {
  const auth = request.headers.get("Authorization");
  const uid = decodeSub(auth);
  if (!auth || !uid) {
    return { error: NextResponse.json({ error: "unauthorized" }, { status: 401 }) };
  }
  const db = createUserDb(auth);
  if (!db) {
    return { error: NextResponse.json({ error: "database not bound" }, { status: 500 }) };
  }
  return { db, uid };
}

export async function GET(request: Request) {
  try {
    const ctx = getAuthedContext(request);
    if ("error" in ctx) return ctx.error;

    const { data, error } = await ctx.db
      .from("messages")
      .select("id, author_id, body, created_at, users(id, display_name)")
      .order("created_at", { ascending: false })
      .limit(PAGE_SIZE);
    if (error) return fail(error, 400);

    const rows = (Array.isArray(data) ? data : []) as MessageRow[];
    const messages = rows.map((row) => ({
      id: row.id,
      author_id: row.author_id,
      body: row.body,
      created_at: row.created_at,
      author: row.users ?? null,
    }));
    return NextResponse.json({ messages });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : String(e) },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const ctx = getAuthedContext(request);
    if ("error" in ctx) return ctx.error;

    const body = (await request.json()) as { body?: unknown };
    const text = String(body?.body ?? "").trim();
    if (!text) return NextResponse.json({ error: "body required" }, { status: 400 });

    const { data, error } = await ctx.db
      .from("messages")
      .insert({ body: text, author_id: ctx.uid })
      .select("id, author_id, body, created_at")
      .single();
    if (error) return fail(error, 400);
    return NextResponse.json({ message: data }, { status: 201 });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : String(e) },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const ctx = getAuthedContext(request);
    if ("error" in ctx) return ctx.error;

    const url = new URL(request.url);
    const idParam = url.searchParams.get("id");
    const body = (await request.json()) as { id?: unknown; body?: unknown };
    const messageId = String(body?.id ?? idParam ?? "").trim();
    const text = String(body?.body ?? "").trim();
    if (!messageId || !text) {
      return NextResponse.json({ error: "id and body required" }, { status: 400 });
    }

    const { data, error } = await ctx.db
      .from("messages")
      .update({ body: text })
      .eq("id", messageId)
      .select("id, author_id, body, created_at")
      .maybeSingle();
    if (error) return fail(error, 400);
    if (!data) return NextResponse.json({ error: "not found" }, { status: 404 });
    return NextResponse.json({ message: data });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : String(e) },
      { status: 500 },
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const ctx = getAuthedContext(request);
    if ("error" in ctx) return ctx.error;

    const id = new URL(request.url).searchParams.get("id");
    if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });

    const { data, error } = await ctx.db.from("messages").delete().eq("id", id).select("id");
    if (error) return fail(error, 400);
    if (!Array.isArray(data) || !data.length) {
      return NextResponse.json({ error: "not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : String(e) },
      { status: 500 },
    );
  }
}
