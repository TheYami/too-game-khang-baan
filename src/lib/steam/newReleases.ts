import { featuredConfig, newReleasesConfig, steamConfig } from "@/config/site";
import type { RegionalPrice } from "./types";

/**
 * เกมออกใหม่จากหน้าร้าน Steam ไทย — ใช้ฝั่งเซิร์ฟเวอร์เท่านั้น (endpoint ไม่เปิด CORS)
 * รายการมาจากหมวด new_releases ของ featuredcategories แล้วเติมวันวางขาย/แนวเกม/ผู้พัฒนา
 * จาก appdetails ทีละเกม ดึงไม่ได้ = คืน [] หรือการ์ดที่ไม่มีรายละเอียดเสริม
 */

export interface NewRelease {
  id: string;
  appId: string;
  title: string;
  cover: string;
  storeUrl: string;
  /** เวลาวางขายจริง (unix วินาที) — null = Steam ไม่ให้มา ใช้ releaseDate แทน */
  releasedAt: number | null;
  /** YYYY-MM-DD ตามวันที่หน้าเว็บ Steam (เวลาสหรัฐฯ) — ใช้เฉพาะตอนไม่มี releasedAt */
  releaseDate: string | null;
  /** วันหมดโปรลดราคา (unix วินาที) — null = ไม่ได้ลด หรือ Steam ไม่ให้มา */
  discountEndsAt: number | null;
  isFree: boolean;
  /** null = ไม่มีราคา (เกมฟรี หรือ Steam ไม่ให้ราคามา) */
  price: RegionalPrice | null;
  genres: string[];
  developers: string[];
  description: string;
}

interface SteamFeaturedItem {
  id: number;
  type: number;
  name: string;
  discount_percent: number;
  original_price: number | null;
  final_price: number;
  currency: string;
  header_image?: string;
  large_capsule_image?: string;
}

interface SteamAppDetails {
  name?: string;
  is_free?: boolean;
  short_description?: string;
  header_image?: string;
  release_date?: { coming_soon: boolean; date: string };
  genres?: { id: string; description: string }[];
  developers?: string[];
}

const MONTHS: Record<string, number> = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6,
  jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12,
  "ม.ค.": 1, "ก.พ.": 2, "มี.ค.": 3, "เม.ย.": 4, "พ.ค.": 5, "มิ.ย.": 6,
  "ก.ค.": 7, "ส.ค.": 8, "ก.ย.": 9, "ต.ค.": 10, "พ.ย.": 11, "ธ.ค.": 12,
};

/** วันที่จาก Steam มาเป็นข้อความตามภาษา เช่น "1 Dec, 2026" หรือ "1 ธ.ค. 2026" */
export function parseSteamDate(text: string): string | null {
  const match = text.trim().match(/^(\d{1,2})\s+(\S+?),?\s+(\d{4})$/);
  if (!match) return null;
  const month = MONTHS[match[2].toLowerCase().slice(0, 3)] ?? MONTHS[match[2]];
  if (!month) return null;
  let year = Number(match[3]);
  if (year > 2400) year -= 543; // เผื่อ Steam ส่งปี พ.ศ. มา
  return `${year}-${String(month).padStart(2, "0")}-${match[1].padStart(2, "0")}`;
}

function toPlainText(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

async function fetchAppDetails(appId: string): Promise<SteamAppDetails | null> {
  const params = new URLSearchParams({
    appids: appId,
    cc: steamConfig.countryCode,
    l: featuredConfig.language,
    filters: "basic,release_date,genres,developers",
  });
  try {
    const response = await fetch(
      `https://store.steampowered.com/api/appdetails?${params.toString()}`,
      { next: { revalidate: newReleasesConfig.detailsRevalidateSeconds } },
    );
    if (!response.ok) return null;
    const body = (await response.json()) as Record<
      string,
      { success: boolean; data?: SteamAppDetails }
    > | null;
    const entry = body?.[appId];
    return entry?.success && entry.data ? entry.data : null;
  } catch {
    return null;
  }
}

interface ReleaseInfo {
  releasedAt: number | null;
  discountEndsAt: number | null;
}

interface StoreBrowseItem {
  appid?: number;
  release?: { steam_release_date?: number };
  best_purchase_option?: {
    active_discounts?: { discount_end_date?: number }[];
  };
}

/**
 * เวลาวางขายจริงและวันหมดโปร จาก IStoreBrowseService (ไม่ต้องใช้ API key, ขอทีเดียวได้ทุกเกม)
 * ดึงไม่ได้ = คืนแผนที่ว่าง แล้วการ์ดถอยไปใช้วันที่แบบข้อความจาก appdetails
 */
async function fetchReleaseInfo(
  appIds: string[],
  init: RequestInit,
): Promise<Map<string, ReleaseInfo>> {
  const result = new Map<string, ReleaseInfo>();
  if (appIds.length === 0) return result;

  const input = {
    ids: appIds.map((appid) => ({ appid: Number(appid) })),
    context: {
      language: featuredConfig.language,
      country_code: steamConfig.countryCode.toUpperCase(),
    },
    data_request: { include_release: true },
  };
  const params = new URLSearchParams({ input_json: JSON.stringify(input) });

  try {
    const response = await fetch(
      `https://api.steampowered.com/IStoreBrowseService/GetItems/v1/?${params.toString()}`,
      init,
    );
    if (!response.ok) return result;
    const body = (await response.json()) as {
      response?: { store_items?: StoreBrowseItem[] };
    } | null;

    for (const item of body?.response?.store_items ?? []) {
      if (!item.appid) continue;
      const discountEnds = (item.best_purchase_option?.active_discounts ?? [])
        .map((discount) => discount.discount_end_date ?? 0)
        .filter((time) => time > 0);
      result.set(String(item.appid), {
        releasedAt: item.release?.steam_release_date || null,
        discountEndsAt: discountEnds.length > 0 ? Math.min(...discountEnds) : null,
      });
    }
  } catch {
    // ปล่อยว่าง
  }
  return result;
}

function toNewRelease(
  item: SteamFeaturedItem,
  details: SteamAppDetails | null,
  release: ReleaseInfo | undefined,
): NewRelease {
  const appId = String(item.id);
  const hasPrice = item.final_price > 0;
  const cover =
    item.header_image || details?.header_image || item.large_capsule_image || "";

  return {
    id: `new-${appId}`,
    appId,
    title: item.name || details?.name || "",
    cover,
    storeUrl: `https://store.steampowered.com/app/${appId}/`,
    releasedAt: release?.releasedAt ?? null,
    releaseDate: details?.release_date?.date
      ? parseSteamDate(details.release_date.date)
      : null,
    discountEndsAt:
      hasPrice && item.discount_percent > 0 ? (release?.discountEndsAt ?? null) : null,
    isFree: !hasPrice && (details?.is_free ?? false),
    price: hasPrice
      ? {
          currency: item.currency,
          normal: (item.original_price ?? item.final_price) / 100,
          sale: item.final_price / 100,
          discountPercent: item.discount_percent,
        }
      : null,
    genres: details?.genres?.map((genre) => genre.description) ?? [],
    developers: details?.developers ?? [],
    description: toPlainText(details?.short_description ?? ""),
  };
}

export async function fetchNewReleases(init: RequestInit = {}): Promise<NewRelease[]> {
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
    const body = (await response.json()) as {
      new_releases?: { items?: SteamFeaturedItem[] };
    } | null;

    // เฉพาะตัวเกม (type 0) ตัดรายการซ้ำ และคงลำดับตามหน้าร้าน Steam
    const seen = new Set<number>();
    const items = (body?.new_releases?.items ?? []).filter((item) => {
      if (item.type !== 0 || seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    });

    const [details, releases] = await Promise.all([
      Promise.all(items.map((item) => fetchAppDetails(String(item.id)))),
      fetchReleaseInfo(
        items.map((item) => String(item.id)),
        init,
      ),
    ]);
    return items.map((item, index) =>
      toNewRelease(item, details[index], releases.get(String(item.id))),
    );
  } catch {
    return [];
  }
}
