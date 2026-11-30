import { featuredConfig, steamConfig } from "@/config/site";
import { fetchDealsBySteamAppIds } from "@/lib/cheapshark/client";
import type { Deal } from "@/lib/cheapshark/types";

/**
 * ดึง "เกมฮิตที่กำลังลดราคา" จากหน้าร้าน Steam ไทย — ใช้ฝั่งเซิร์ฟเวอร์เท่านั้น
 * (endpoint ไม่เปิด CORS และเป็น endpoint ของหน้าร้านที่ Steam ไม่มีเอกสารทางการ
 *  จึงออกแบบให้ล้มเงียบ: ดึงไม่ได้ = คืน [] แล้วผู้เรียกถอยไปใช้ CheapShark)
 */

interface SteamFeaturedItem {
  id: number;
  /** 0 = เกม/แอป, 1 = แพ็กเกจ (sub), 2 = บันเดิล */
  type: number;
  name: string;
  discounted: boolean;
  discount_percent: number;
  /** หน่วยเป็นสตางค์ */
  original_price: number | null;
  final_price: number;
  currency: string;
  header_image?: string;
  large_capsule_image?: string;
}

type SteamFeaturedResponse = Record<
  string,
  { items?: SteamFeaturedItem[] } | unknown
>;

const STORE_PATH: Record<number, string> = { 0: "app", 1: "sub", 2: "bundle" };

function toDeal(item: SteamFeaturedItem): Deal {
  const normal = (item.original_price ?? item.final_price) / 100;
  const sale = item.final_price / 100;
  const isApp = item.type === 0;
  const cover = item.header_image || item.large_capsule_image || "";

  return {
    id: `steam-${item.type}-${item.id}`,
    gameId: String(item.id),
    steamAppId: isApp ? String(item.id) : null,
    title: item.name,
    thumb: cover,
    cover,
    // ราคา USD ไม่มีจาก Steam ไทย ใส่ค่าประมาณไว้ให้ตัวเทียบราคาทำงานได้ (ไม่เคยโชว์ เพราะมีราคาบาทจริงเสมอ)
    normalPrice: normal / steamConfig.approxThbPerUsd,
    salePrice: sale / steamConfig.approxThbPerUsd,
    savings: item.discount_percent,
    steamRatingPercent: null,
    steamRatingText: null,
    steamRatingCount: 0,
    metacriticScore: null,
    source: "steam",
    regional: {
      currency: item.currency,
      normal,
      sale,
      discountPercent: item.discount_percent,
    },
    storeUrl: `https://store.steampowered.com/${STORE_PATH[item.type] ?? "app"}/${item.id}/`,
  };
}

/** เติมคะแนนรีวิว/Metacritic จาก CheapShark (Steam Featured ไม่ให้คะแนนมา) — เติมไม่ได้ก็ปล่อยว่าง */
async function withRatings(deals: Deal[], init: RequestInit): Promise<Deal[]> {
  const appIds = deals
    .map((deal) => deal.steamAppId)
    .filter((id): id is string => Boolean(id));

  try {
    const known = await fetchDealsBySteamAppIds(appIds, init);
    const byAppId = new Map(known.map((deal) => [deal.steamAppId, deal]));
    return deals.map((deal) => {
      const match = deal.steamAppId ? byAppId.get(deal.steamAppId) : undefined;
      if (!match) return deal;
      return {
        ...deal,
        steamRatingPercent: match.steamRatingPercent,
        steamRatingText: match.steamRatingText,
        steamRatingCount: match.steamRatingCount,
        metacriticScore: match.metacriticScore,
      };
    });
  } catch {
    return deals;
  }
}

export async function fetchFeaturedDeals(init: RequestInit = {}): Promise<Deal[]> {
  const params = new URLSearchParams({
    cc: steamConfig.countryCode,
    l: featuredConfig.language,
  });

  try {
    const response = await fetch(
      `https://store.steampowered.com/api/featuredcategories?${params.toString()}`,
      init,
    );
    if (!response.ok) return [];
    const body = (await response.json()) as SteamFeaturedResponse | null;
    if (!body || typeof body !== "object") return [];

    // รวมหมวดตามลำดับใน config ตัดรายการซ้ำ และเก็บเฉพาะที่ลดราคาจริง
    const seen = new Set<string>();
    const deals: Deal[] = [];
    for (const section of featuredConfig.sections) {
      const block = body[section] as { items?: SteamFeaturedItem[] } | undefined;
      for (const item of block?.items ?? []) {
        if (!item.discounted || item.discount_percent <= 0) continue;
        if (!item.final_price || item.final_price <= 0) continue;
        const deal = toDeal(item);
        if (seen.has(deal.id)) continue;
        seen.add(deal.id);
        deals.push(deal);
      }
    }

    return await withRatings(deals, init);
  } catch {
    return [];
  }
}
