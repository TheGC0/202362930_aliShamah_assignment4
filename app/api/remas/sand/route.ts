import { NextResponse } from "next/server";

import { remasDb, SANDS_KEY } from "@/lib/remas-db";

/* Saved sand drawings. */
export const dynamic = "force-dynamic";

const MAX_IMAGE = 150_000;
const MAX_COUNT = 30;
const IMAGE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/;

export async function GET() {
  const db = remasDb();
  if (!db) return NextResponse.json({ ok: false }, { status: 503 });
  const all = (await db.hgetall<Record<string, string>>(SANDS_KEY)) ?? {};
  const sands = Object.entries(all).map(([id, image]) => ({ id: Number(id), image })).sort((a, b) => b.id - a.id);
  return NextResponse.json({ ok: true, sands }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  const db = remasDb();
  if (!db) return NextResponse.json({ ok: false }, { status: 503 });
  let body: { image?: unknown };
  try { body = await req.json(); } catch { return NextResponse.json({ ok: false }, { status: 400 }); }
  const image = typeof body.image === "string" ? body.image : "";
  if (image.length > MAX_IMAGE) return NextResponse.json({ ok: false, error: "too-large" }, { status: 413 });
  if (!IMAGE.test(image)) return NextResponse.json({ ok: false, error: "bad-image" }, { status: 400 });
  if ((await db.hlen(SANDS_KEY)) >= MAX_COUNT) return NextResponse.json({ ok: false, error: "full" }, { status: 409 });
  const id = Date.now();
  await db.hset(SANDS_KEY, { [id]: image });
  return NextResponse.json({ ok: true, id });
}

export async function DELETE(req: Request) {
  const db = remasDb();
  if (!db) return NextResponse.json({ ok: false }, { status: 503 });
  const id = new URL(req.url).searchParams.get("id") ?? "";
  if (!/^\d{10,16}$/.test(id)) return NextResponse.json({ ok: false }, { status: 400 });
  await db.hdel(SANDS_KEY, id);
  return NextResponse.json({ ok: true });
}
