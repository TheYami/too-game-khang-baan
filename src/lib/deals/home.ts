import { dealsConfig, featuredConfig } from "@/config/site";
import { fetchDeals } from "@/lib/cheapshark/client";
import type { Deal } from "@/lib/cheapshark/types";
import { toDealsQuery } from "@/lib/deals/filters";
import { fetchFeaturedDeals } from "@/lib/steam/featured";

/**
 * รายการหน้าแรก (ฝั่งเซิร์ฟเวอร์): เกมฮิตลดราคาจาก Steam ไทย
 * ถ้า Steam ตอบไม่ได้หรือไม่มีของลดเลย จะถอยไปใช้เกมคะแนนสูงจาก CheapShark แทน หน้าจะได้ไม่ว่าง
 */
export async function getHomeDeals(): Promise<Deal[]> {
  const featured = await fetchFeaturedDeals({
    next: { revalidate: featuredConfig.revalidateSeconds },
  });
  if (featured.length > 0) return featured;

  try {
    return await fetchDeals(toDealsQuery("", new Set()), {
      next: { revalidate: dealsConfig.revalidateSeconds },
    });
  } catch {
    return [];
  }
}
