import { NextResponse } from "next/server";

import { EVENTS_KEY, remasDb, type RemasEvent } from "@/lib/remas-db";

/* Activity log for /remas: newest first, capped at 1000 entries. */
const TYPES = new Set([
  "open", "mood", "coupon", "command", "yes", "lantern", "boat", "candles", "door", "scratch",
  "pearl", "capsule", "heartbeat", "meter", "secret", "letter", "bottle", "openwhen", "stars",
  "music-off", "music-on", "moon", "sand",
]);

export async function POST(req: Request) {
  const db = remasDb();
  if (!db) return NextResponse.json({ ok: false }, { status: 503 });
  let body: { type?: unknown; detail?: unknown };
  try { body = await req.json(); } catch { return NextResponse.json({ ok: false }, { status: 400 }); }
  const type = typeof body.type === "string" ? body.type : "";
  if (!TYPES.has(type)) return NextResponse.json({ ok: false }, { status: 400 });
  const detail = typeof body.detail === "string" ? body.detail.slice(0, 600) : undefined;
  const ev: RemasEvent = { t: Date.now(), type, ...(detail ? { detail } : {}) };
  await db.lpush(EVENTS_KEY, JSON.stringify(ev));
  await db.ltrim(EVENTS_KEY, 0, 999);
  return NextResponse.json({ ok: true });
}
