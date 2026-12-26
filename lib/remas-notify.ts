import type { Redis } from "@upstash/redis";

import { PREFIX, type RemasEvent } from "./remas-db";
import { LABELS } from "./remas-labels";

/* Tells Ali when something happens on /remas. Each channel stays off until its env vars exist:
   email    RESEND_API_KEY + REMAS_NOTIFY_EMAIL
   whatsapp CALLMEBOT_PHONE + CALLMEBOT_APIKEY
   Production only, so local testing stays quiet (REMAS_NOTIFY_TEST=1 overrides). */

// What she writes or answers: always sent. Anything else: once per 10 minutes per type.
const IMPORTANT = new Set(["boat", "lantern", "yes", "coupon", "capsule", "note", "answer", "plan", "sand", "reply", "ping-seen", "song", "bday-wish", "bday-night"]);
// On the dashboard only.
const SILENT = new Set(["visit", "reason", "sound", "updates"]);
const QUIET_SECONDS = 600;
// Resend's free plan allows 100 a day; the last ones are kept for the important events.
const DAILY_MAX = 90;
const DAILY_MAX_MINOR = 60;

async function sendEmail(title: string, ev: RemasEvent, when: string) {
  const key = process.env.RESEND_API_KEY;
  const to = process.env.REMAS_NOTIFY_EMAIL;
  if (!key || !to) return;
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.REMAS_NOTIFY_FROM ?? "Remas <onboarding@resend.dev>",
      to: [to],
      subject: title,
      text: [title, ev.detail, when].filter(Boolean).join("\n\n"),
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`email ${res.status}`);
}

/* CallMeBot is a third party and takes the text in the URL, so her own words are never sent there. */
async function sendWhatsapp(title: string, when: string) {
  const phone = process.env.CALLMEBOT_PHONE;
  const apikey = process.env.CALLMEBOT_APIKEY;
  if (!phone || !apikey) return;
  const q = new URLSearchParams({ phone, apikey, text: `${title}\n${when}` });
  const res = await fetch(`https://api.callmebot.com/whatsapp.php?${q}`, { signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`whatsapp ${res.status}`);
}

export async function notifyAli(db: Redis, ev: RemasEvent) {
  if (process.env.VERCEL_ENV !== "production" && process.env.REMAS_NOTIFY_TEST !== "1") return;
  if (!process.env.RESEND_API_KEY && !process.env.CALLMEBOT_APIKEY) return;
  if (SILENT.has(ev.type)) return;
  try {
    const important = IMPORTANT.has(ev.type);
    if (!important) {
      const first = await db.set(`${PREFIX}:notified:${ev.type}`, 1, { nx: true, ex: QUIET_SECONDS });
      if (first === null) return;
    }
    const dayKey = `${PREFIX}:notify-count:${new Date(ev.t).toISOString().slice(0, 10)}`;
    const count = await db.incr(dayKey);
    if (count === 1) await db.expire(dayKey, 172_800);
    if (count > (important ? DAILY_MAX : DAILY_MAX_MINOR)) return;

    const label = LABELS[ev.type] ?? { icon: "🌊", text: ev.type };
    const title = `${label.icon} ريماس ${label.text}`;
    const when = new Date(ev.t).toLocaleString("ar-SA-u-nu-latn-ca-gregory", {
      timeZone: "Asia/Riyadh", weekday: "long", hour: "numeric", minute: "2-digit",
    });
    const results = await Promise.allSettled([sendEmail(title, ev, when), sendWhatsapp(title, when)]);
    for (const r of results) if (r.status === "rejected") console.error("remas notify:", (r.reason as Error).message);
  } catch (e) {
    console.error("remas notify:", (e as Error).message);
  }
}
