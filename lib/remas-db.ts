import { Redis } from "@upstash/redis";

export const STATE_KEY = "remas:state";
export const EVENTS_KEY = "remas:events";

export interface RemasEvent { t: number; type: string; detail?: string }

export function remasDb() {
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  return new Redis({ url, token });
}
