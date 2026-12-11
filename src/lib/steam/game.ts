import { cache } from "react";
import { dealsConfig, featuredConfig, steamConfig } from "@/config/site";
import type { Deal } from "@/lib/cheapshark/types";
import {
  STORE_ASSET_BASE,
  assetUrl,
  callApi,
  context,
  hasExcludedContent,
  toDeal,
  type StoreItem,
} from "./storeDeals";
import { attachPriceLows } from "@/lib/priceHistory/attach";

/** ข้อมูลหน้าเกมหนึ่งเกม (ใช้ฝั่งเซิร์ฟเวอร์) */
export interface SteamGame {
  appId: string;
  title: string;
  description: string;
  developers: string[];
  publishers: string[];
  genres: string[];
  /** ภาพแนวนอน 460×215 */
  header: string;
  /** ภาพกว้างสำหรับหัวหน้า (ไม่มี = ใช้ header) */
  hero: string;
  screenshots: string[];
  releasedAt: number | null;
  isFree: boolean;
  /** ราคา/ส่วนลด/รีวิว รูปเดียวกับการ์ดดีล — null = ยังไม่มีราคาให้ซื้อ */
  deal: Deal | null;
  storeUrl: string;
}

interface GenreDetails {
  is_free?: boolean;
  genres?: { description: string }[];
}

/** แนวเกมภาษาไทยมีแค่ใน appdetails (GetItems ให้แค่รหัสแท็ก) */
async function fetchGenres(appId: string, init: RequestInit): Promise<GenreDetails | null> {
  const params = new URLSearchParams({
    appids: appId,
    cc: steamConfig.countryCode,
    l: featuredConfig.language,
    filters: "basic,genres",
  });
  try {
    const response = await fetch(`https://store.steampowered.com/api/appdetails?${params}`, init);
    if (!response.ok) return null;
    const body = (await response.json()) as Record<string, { success: boolean; data?: GenreDetails }>;
    return body?.[appId]?.success ? (body[appId].data ?? null) : null;
  } catch {
    return null;
  }
}

/**
 * เกมตาม appId — ไม่เจอ / ไม่ใช่ตัวเกม / เนื้อหาผู้ใหญ่ = null (หน้าเกมตอบ 404)
 * ห่อด้วย cache() ให้ generateMetadata กับตัวหน้าเรียกซ้ำได้โดยยิง Steam ครั้งเดียว
 */
export const fetchSteamGame = cache(async (appId: string): Promise<SteamGame | null> => {
  if (!/^\d{1,10}$/.test(appId)) return null;
  const init: RequestInit = { next: { revalidate: dealsConfig.revalidateSeconds } };

  const [body, details] = await Promise.all([
    callApi<{ response?: { store_items?: StoreItem[] } }>(
      "IStoreBrowseService/GetItems/v1/",
      {
        ids: [{ appid: Number(appId) }],
        context: context(),
        data_request: {
          include_assets: true,
          include_reviews: true,
          include_basic_info: true,
          include_release: true,
          include_screenshots: true,
        },
      },
      init,
    ),
    fetchGenres(appId, init),
  ]);

  const item = body?.response?.store_items?.[0];
  if (!item?.name || item.type !== 0 || item.visible === false || hasExcludedContent(item)) {
    return null;
  }

  const header = assetUrl(item, item.assets?.header);
  const baseDeal = toDeal(item, false);
  const deal = baseDeal ? ((await attachPriceLows([baseDeal]))[0] ?? baseDeal) : null;
  const names = (list?: { name?: string }[]) =>
    (list ?? []).map((entry) => entry.name?.trim() ?? "").filter(Boolean);

  return {
    appId,
    title: item.name,
    description: (item.basic_info?.short_description ?? "").trim(),
    developers: names(item.basic_info?.developers),
    publishers: names(item.basic_info?.publishers),
    genres: (details?.genres ?? []).map((genre) => genre.description),
    header,
    hero: assetUrl(item, item.assets?.library_hero) || header,
    screenshots: (item.screenshots?.all_ages_screenshots ?? [])
      .map((shot) => (shot.filename ? STORE_ASSET_BASE + shot.filename : ""))
      .filter(Boolean)
      .slice(0, 6),
    releasedAt: item.release?.steam_release_date ?? null,
    isFree: details?.is_free ?? false,
    deal,
    storeUrl: `https://store.steampowered.com/app/${appId}/`,
  };
});
