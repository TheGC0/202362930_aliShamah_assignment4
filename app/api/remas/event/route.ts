import { after, NextResponse } from "next/server";

import { EVENTS_KEY, MESSAGES_KEY, remasDb, type RemasEvent } from "@/lib/remas-db";
import { notifyAli } from "@/lib/remas-notify";

/* Activity log for /remas: newest first, capped at 3000 entries. */
const TYPES = new Set([
  "open", "mood", "coupon", "command", "yes", "lantern", "boat", "candles", "door", "scratch",
  "pearl", "capsule", "heartbeat", "meter", "secret", "letter", "bottle", "openwhen", "stars",
  "music-off", "music-on", "moon", "sand", "note", "answer", "plan", "plan-done", "fav", "reason", "sound", "updates", "visit", "words", "game", "reply", "bday-tab", "song",
  "bday-gift", "bday-cake", "bday-wish", "bday-sky", "bday-balloons", "bday-moon", "bday-stars", "bday-quiz", "bday-night", "bday-card", "bday-letter",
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
  await db.ltrim(EVENTS_KEY, 0, 2999);
  if (["boat", "reply", "bday-wish", "bday-night"].includes(type)) await db.lpush(MESSAGES_KEY, JSON.stringify(ev));
  after(() => notifyAli(db, ev));
  return NextResponse.json({ ok: true });
}
