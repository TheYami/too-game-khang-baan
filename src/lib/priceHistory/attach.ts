import type { Deal } from "@/lib/cheapshark/types";
import { readPriceLows } from "./store";

/** แนบราคาต่ำสุดที่เคยเห็นให้ดีลเกม Steam ไทย (ไม่มีข้อมูล = คืนดีลเดิม) */
export async function attachPriceLows(deals: Deal[]): Promise<Deal[]> {
  const ids = deals.flatMap((deal) => (deal.regional && deal.steamAppId ? [deal.steamAppId] : []));
  if (ids.length === 0) return deals;
  const lows = await readPriceLows(ids);
  if (lows.size === 0) return deals;
  return deals.map((deal) => {
    const low = deal.steamAppId ? lows.get(deal.steamAppId) : undefined;
    return low ? { ...deal, priceLow: low } : deal;
  });
}
