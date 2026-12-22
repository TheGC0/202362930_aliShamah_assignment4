import { after, NextResponse } from "next/server";

import { EVENTS_KEY, PINGS_KEY, remasDb, type RemasEvent, type RemasPing } from "@/lib/remas-db";
import { notifyAli } from "@/lib/remas-notify";

/* Ali's live messages: her page asks for unseen ones and marks each as seen when she closes it. */
export const dynamic = "force-dynamic";

export async function GET() {
  const db = remasDb();
  if (!db) return NextResponse.json({ ok: false }, { status: 503 });
  const all = (await db.hgetall<Record<string, RemasPing>>(PINGS_KEY)) ?? {};
  const pings = Object.values(all).filter(p => !p.seen).sort((a, b) => a.t - b.t).map(({ id, t, text }) => ({ id, t, text }));
  return NextResponse.json({ ok: true, pings }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  const db = remasDb();
  if (!db) return NextResponse.json({ ok: false }, { status: 503 });
  let body: { id?: unknown };
  try { body = await req.json(); } catch { return NextResponse.json({ ok: false }, { status: 400 }); }
  const id = typeof body.id === "string" && /^\d{10,16}$/.test(body.id) ? body.id : "";
  const p = id ? await db.hget<RemasPing>(PINGS_KEY, id) : null;
  if (!p) return NextResponse.json({ ok: false }, { status: 404 });
  if (!p.seen) {
    const seen: RemasPing = { ...p, seen: Date.now() };
    await db.hset(PINGS_KEY, { [id]: JSON.stringify(seen) });
    const ev: RemasEvent = { t: seen.seen!, type: "ping-seen", detail: p.text.slice(0, 120) };
    await db.lpush(EVENTS_KEY, JSON.stringify(ev));
    after(() => notifyAli(db, ev));
  }
  return NextResponse.json({ ok: true });
}
