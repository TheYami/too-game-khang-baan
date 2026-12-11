import { freeGamesConfig } from "@/config/site";
import { formatRegionalAmount } from "@/lib/deals/pricing";
import { queryDiscounted } from "@/lib/steam/storeDeals";
import type { FreeGame } from "./types";

/**
 * เกมที่ Steam ลด 100% (กดรับเก็บถาวรได้) — Steam ไม่มีตัวกรองนี้ให้
 * เลยไล่ดูจากเกมลดราคาขายดี N อันดับแรกเอง (ดึงไม่ได้ = รายการว่าง)
 */
export async function fetchSteamFreeGames(init: RequestInit): Promise<FreeGame[]> {
  const pages = await Promise.all(
    Array.from({ length: Math.ceil(freeGamesConfig.steamScanTop / 100) }, (_, index) =>
      queryDiscounted(index * 100, 100, 1, init).catch(() => null),
    ),
  );

  const seen = new Set<string>();
  const games: FreeGame[] = [];
  for (const deal of pages.flatMap((page) => page?.deals ?? [])) {
    const regional = deal.regional;
    if (!deal.steamAppId || !regional || regional.discountPercent < 100 || regional.sale > 0) continue;
    if (seen.has(deal.steamAppId)) continue;
    seen.add(deal.steamAppId);
    games.push({
      id: `steam:${deal.steamAppId}`,
      store: "steam",
      title: deal.title,
      cover: deal.thumb || null,
      poster: null,
      appId: deal.steamAppId,
      storeUrl: `https://store.steampowered.com/app/${deal.steamAppId}/`,
      status: "now",
      startsAt: null,
      endsAt: deal.discountEndsAt ?? null,
      normalPrice: regional.normal > 0 ? formatRegionalAmount(regional.normal) : null,
      mystery: false,
      description: null,
    });
  }
  return games;
}
