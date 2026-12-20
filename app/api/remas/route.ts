import { Redis } from "@upstash/redis";
import { NextResponse } from "next/server";

/* Saved state for /remas, kept in one Redis hash. */
const HASH = "remas:state";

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
};

function redis() {
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  return new Redis({ url, token });
}

export const dynamic = "force-dynamic";

export async function GET() {
  const db = redis();
  if (!db) return NextResponse.json({ ok: false, error: "no-db" }, { status: 503 });
  const state = (await db.hgetall<Record<string, unknown>>(HASH)) ?? {};
  return NextResponse.json({ ok: true, state }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  const db = redis();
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
