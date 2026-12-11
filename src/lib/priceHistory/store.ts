import { priceHistoryConfig } from "@/config/site";
import type { PriceLow } from "./types";

/**
 * ที่เก็บราคาต่ำสุดของแต่ละเกม: Upstash Redis ผ่าน REST (ไม่ต้องลงแพ็กเกจ)
 * hash เดียว — field = appId, value = JSON ของ PriceLow
 * ไม่ได้ตั้งค่า env = ปิดฟีเจอร์เงียบ ๆ (อ่านได้ค่าว่าง เขียนไม่ทำอะไร)
 * ใช้ฝั่งเซิร์ฟเวอร์เท่านั้น
 */

function connection(): { url: string; token: string } | null {
  // ชื่อตัวแปรที่ Vercel ตั้งให้เมื่อเชื่อม Upstash จาก Marketplace (มีสองชุดแล้วแต่รุ่น)
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url: url.replace(/\/$/, ""), token } : null;
}

export function isPriceHistoryEnabled(): boolean {
  return connection() !== null;
}

function parse(raw: unknown): PriceLow | null {
  if (typeof raw !== "string") return null;
  try {
    const value = JSON.parse(raw) as Partial<PriceLow>;
    return typeof value.sale === "number" && typeof value.since === "number"
      ? {
          sale: value.sale,
          discountPercent: value.discountPercent ?? 0,
          at: value.at ?? value.since,
          since: value.since,
        }
      : null;
  } catch {
    return null;
  }
}

const BATCH = 100;

/** ราคาต่ำสุดของหลายเกม — อ่านแบบ GET ให้ Next cache ได้ (fresh = ไม่ใช้ cache สำหรับงานเก็บราคา) */
export async function readPriceLows(
  appIds: string[],
  { fresh = false }: { fresh?: boolean } = {},
): Promise<Map<string, PriceLow>> {
  const result = new Map<string, PriceLow>();
  const conn = connection();
  const ids = [...new Set(appIds.filter((id) => /^\d+$/.test(id)))];
  if (!conn || ids.length === 0) return result;

  for (let i = 0; i < ids.length; i += BATCH) {
    // เรียง id ให้ URL เดิมทุกครั้ง cache จะได้ใช้ซ้ำได้
    const chunk = ids.slice(i, i + BATCH).sort();
    try {
      const response = await fetch(
        `${conn.url}/hmget/${encodeURIComponent(priceHistoryConfig.redisKey)}/${chunk.join("/")}`,
        {
          headers: { Authorization: `Bearer ${conn.token}` },
          ...(fresh
            ? { cache: "no-store" as const }
            : { next: { revalidate: priceHistoryConfig.readRevalidateSeconds } }),
        },
      );
      if (!response.ok) continue;
      const body = (await response.json()) as { result?: unknown[] };
      (body.result ?? []).forEach((raw, index) => {
        const low = parse(raw);
        if (low) result.set(chunk[index], low);
      });
    } catch {
      // อ่านไม่ได้ = ไม่มีป้าย ไม่ทำให้หน้าพัง
    }
  }
  return result;
}

/** เขียนหลายเกมทีเดียว (HSET key field value field value …) */
export async function writePriceLows(entries: Map<string, PriceLow>): Promise<boolean> {
  const conn = connection();
  if (!conn) return false;
  if (entries.size === 0) return true;

  const args: string[] = [];
  for (const [appId, low] of entries) args.push(appId, JSON.stringify(low));

  const response = await fetch(conn.url, {
    method: "POST",
    headers: { Authorization: `Bearer ${conn.token}`, "Content-Type": "application/json" },
    body: JSON.stringify(["HSET", priceHistoryConfig.redisKey, ...args]),
    cache: "no-store",
  });
  return response.ok;
}
