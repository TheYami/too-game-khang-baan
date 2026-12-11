import { dealsConfig, featuredConfig } from "@/config/site";
import { fetchDeals } from "@/lib/cheapshark/client";
import type { Deal, DealsQuery } from "@/lib/cheapshark/types";
import { attachPriceLows } from "@/lib/priceHistory/attach";
import { fetchStoreDeals, searchStoreDeals } from "@/lib/steam/storeDeals";

export interface DealsParams {
  /** คำค้นชื่อเกม — มีแล้วจะค้นทั้งร้าน ไม่ใช่เฉพาะเกมลดราคา */
  q?: string;
  /** ส่วนลดขั้นต่ำ (%) */
  minDiscount?: number;
  /** หน้าที่ขอ เริ่มที่ 0 */
  page?: number;
}

export interface DealsResult {
  deals: Deal[];
  hasMore: boolean;
}

/** ทางถอย: คลังดีลของ CheapShark (ราคา USD — หน้าจอจะดึงราคาบาทตามมาเอง) */
async function fromCheapShark({ q, minDiscount = 0, page = 0 }: DealsParams): Promise<DealsResult> {
  const query: DealsQuery = { sortBy: "Metacritic", pageNumber: page };
  if (q) query.title = q;
  else query.steamRating = dealsConfig.minSteamRating;

  try {
    const deals = (
      await fetchDeals(query, { next: { revalidate: dealsConfig.revalidateSeconds } })
    ).filter((deal) => deal.savings >= minDiscount);
    return { deals, hasMore: !q && deals.length > 0 };
  } catch {
    return { deals: [], hasMore: false };
  }
}

/**
 * รายการเกมลดราคา (ฝั่งเซิร์ฟเวอร์): จากร้าน Steam ไทยเรียงตามยอดขาย พร้อมราคาบาทและรีวิว
 * ถ้า Steam ตอบไม่ได้ จะถอยไปใช้ CheapShark แทน หน้าจะได้ไม่ว่าง
 */
export async function getDeals(params: DealsParams = {}): Promise<DealsResult> {
  const result = await getStoreOrFallback(params);
  return { ...result, deals: await attachPriceLows(result.deals) };
}

async function getStoreOrFallback(params: DealsParams): Promise<DealsResult> {
  const init = { next: { revalidate: featuredConfig.revalidateSeconds } };
  const q = params.q?.trim();

  if (q) {
    const found = await searchStoreDeals(q, init);
    if (found) return { deals: found, hasMore: false };
    return fromCheapShark({ ...params, q });
  }

  const page = await fetchStoreDeals(
    { page: params.page ?? 0, minDiscount: params.minDiscount ?? 1 },
    init,
  );
  return page ?? fromCheapShark(params);
}
