import { Redis } from "@upstash/redis";

/* REMAS_PREFIX lets local testing use its own keys instead of her real data. */
export const PREFIX = process.env.REMAS_PREFIX ?? "remas";
export const STATE_KEY = `${PREFIX}:state`;
export const EVENTS_KEY = `${PREFIX}:events`;
/* what she wrote to Ali: kept forever, unlike the capped activity log */
export const MESSAGES_KEY = `${PREFIX}:messages`;
/* saved sand drawings: hash of id -> image data URL */
export const SANDS_KEY = `${PREFIX}:sands`;
/* updates Ali posts from the dashboard, shown behind her bell */
export const UPDATES_KEY = `${PREFIX}:updates`;

/* live messages from Ali: hash of id -> RemasPing */
export const PINGS_KEY = `${PREFIX}:pings`;

export interface RemasPing { id: string; t: number; text: string; seen?: number }
export interface RemasEvent { t: number; type: string; detail?: string }
export interface RemasUpdate { id: string; t: number; title: string; text: string }

export function remasDb() {
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  return new Redis({ url, token });
}
