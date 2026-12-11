import { priceHistoryConfig } from "@/config/site";
import type { Deal } from "@/lib/cheapshark/types";
import { queryDiscounted } from "@/lib/steam/storeDeals";
import { readPriceLows, writePriceLows } from "./store";
import type { PriceLow } from "./types";

export interface RecordResult {
  seen: number;
  added: number;
  lowered: number;
  saved: boolean;
}

/**
 * เก็บราคาประจำวัน: ไล่เกมขายดีที่ลดราคาอยู่บน Steam ไทย แล้วจดราคาต่ำสุดของแต่ละเกม
 * - เกมใหม่ → เริ่มเก็บวันนี้
 * - ถูกกว่าเดิม → เปลี่ยนเป็นราคาใหม่
 * - เท่าเดิม → เลื่อนวันที่เห็นล่าสุด (ป้ายจะบอกวันที่ล่าสุดที่ราคานี้มา)
 */
export async function recordDailyPrices(nowSeconds = Math.floor(Date.now() / 1000)): Promise<RecordResult> {
  const pages = await Promise.all(
    Array.from({ length: Math.ceil(priceHistoryConfig.trackTopGames / 100) }, (_, index) =>
      queryDiscounted(index * 100, 100, 1, { cache: "no-store" }),
    ),
  );

  const current = new Map<string, Deal>();
  for (const deal of pages.flatMap((page) => page?.deals ?? [])) {
    if (deal.steamAppId && deal.regional && deal.regional.sale > 0) current.set(deal.steamAppId, deal);
  }

  const existing = await readPriceLows([...current.keys()], { fresh: true });
  const updates = new Map<string, PriceLow>();
  let added = 0;
  let lowered = 0;

  for (const [appId, deal] of current) {
    const sale = deal.regional!.sale;
    const discountPercent = deal.regional!.discountPercent;
    const old = existing.get(appId);
    if (!old) {
      updates.set(appId, { sale, discountPercent, at: nowSeconds, since: nowSeconds });
      added += 1;
    } else if (sale < old.sale - 0.005) {
      updates.set(appId, { sale, discountPercent, at: nowSeconds, since: old.since });
      lowered += 1;
    } else if (sale <= old.sale + 0.005) {
      updates.set(appId, { ...old, at: nowSeconds });
    }
  }

  const saved = await writePriceLows(updates);
  return { seen: current.size, added, lowered, saved };
}
