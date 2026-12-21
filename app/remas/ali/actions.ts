"use server";

import { revalidatePath } from "next/cache";

import { remasDb, UPDATES_KEY, type RemasUpdate } from "@/lib/remas-db";

function allowed(form: FormData) {
  const secret = process.env.REMAS_ADMIN_KEY;
  return !!secret && form.get("key") === secret;
}

/* Post an update to the bell on her page. */
export async function postUpdate(form: FormData) {
  const db = remasDb();
  if (!db || !allowed(form)) return;
  const title = String(form.get("title") ?? "").trim().slice(0, 80);
  const text = String(form.get("text") ?? "").trim().slice(0, 500);
  if (!title) return;
  const t = Date.now();
  const u: RemasUpdate = { id: `ali-${t}`, t, title, text };
  await db.lpush(UPDATES_KEY, JSON.stringify(u));
  await db.ltrim(UPDATES_KEY, 0, 49);
  revalidatePath("/remas/ali");
}

export async function deleteUpdate(form: FormData) {
  const db = remasDb();
  if (!db || !allowed(form)) return;
  const id = String(form.get("id") ?? "");
  const all = await db.lrange<RemasUpdate>(UPDATES_KEY, 0, 49);
  const i = all.findIndex(u => u.id === id);
  if (i < 0) return;
  await db.lset(UPDATES_KEY, i, "deleted");
  await db.lrem(UPDATES_KEY, 1, "deleted");
  revalidatePath("/remas/ali");
}
