import { NextResponse } from "next/server";

import { remasDb, STATE_KEY, UPDATES_KEY, type RemasUpdate } from "@/lib/remas-db";

/* Saved state for /remas, kept in one Redis hash. */
const HASH = STATE_KEY;

/* Allowed keys and the largest JSON size each may hold. */
const LIMITS: Record<string, number> = {
  stock: 2_000,
  coupons: 1_000,
  love: 50,
  lanterns: 6_000,
  pearls: 200,
  capsule: 4_000,
  volume: 20,
  reasons: 200,
  stars: 200,
  saidYes: 10,
  scratched: 10,
  words: 200,
  notes: 40_000,
  answers: 40_000,
  plans: 10_000,
  favs: 6_000,
  seenUpdates: 6_000,
  games: 200,
  songs: 6_000,
  bday: 2_000,
};

export const dynamic = "force-dynamic";

export async function GET() {
  const db = remasDb();
  if (!db) return NextResponse.json({ ok: false, error: "no-db" }, { status: 503 });
  const [state, updates] = await Promise.all([
    db.hgetall<Record<string, unknown>>(HASH),
    db.lrange<RemasUpdate>(UPDATES_KEY, 0, 49),
  ]);
  return NextResponse.json({ ok: true, state: state ?? {}, updates, now: Date.now() }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  const db = remasDb();
  if (!db) return NextResponse.json({ ok: false, error: "no-db" }, { status: 503 });

  let body: { key?: unknown; value?: unknown };
  try { body = await req.json(); } catch { return NextResponse.json({ ok: false }, { status: 400 }); }

  const key = typeof body.key === "string" ? body.key : "";
  const limit = LIMITS[key];
  if (!limit) return NextResponse.json({ ok: false, error: "bad-key" }, { status: 400 });

  const json = JSON.stringify(body.value ?? null);
  if (json.length > limit) return NextResponse.json({ ok: false, error: "too-large" }, { status: 413 });

  await db.hset(HASH, { [key]: json });
  return NextResponse.json({ ok: true });
}
